/**
 * Fills the database with the task bank:
 *
 *   bun scripts/build-bank.ts [--variants 30]
 *
 * 1. Applies migrations.
 * 2. Writes every task type of every rank (Shodan, Nidan) as defined in the code.
 * 3. Writes the bank task of each type and generated variants. A Nidan variant is stored only if
 *    scripts/verify/verify.py, solving the statement anew with sympy, gets the generator's answer;
 *    a variant that fails is dropped and another seed is tried. Shodan generators carry no statement
 *    data and are checked by their own tests (independent recomputation in vitest).
 * 4. Writes the ФИПИ part 2 tasks from data/fipi/part2.json (see scripts/fipi) as references.
 *
 * Uses DATABASE_URL (Neon) or PGLITE_DIR (local), see scripts/db.ts.
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { inArray, sql } from "drizzle-orm";
import { getGrades, getTaskTypes, type Question, type TaskType } from "@/entities/content";
import { bankStats } from "@/entities/bank/queries";
import { sourceTasks, taskTypes, tasks } from "@/shared/db/schema";
import { openDb } from "./db";
import { verifierInput } from "./export-variants";

const arg = (name: string) => {
    const i = process.argv.indexOf(name);
    return i === -1 ? undefined : process.argv[i + 1];
};
const PER_TYPE = Number(arg("--variants") ?? 30);
const root = new URL("..", import.meta.url).pathname;
const python = process.env.PYTHON ?? (existsSync(join(root, ".venv/bin/python")) ? join(root, ".venv/bin/python") : "python3");

const chunks = <T,>(items: T[], size: number) => Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size));

/** Runs the sympy verifier on questions; returns the ids it confirmed. */
const verify = (questions: Question[]) => {
    const file = join(mkdtempSync(join(tmpdir(), "bank-")), "tasks.jsonl");
    writeFileSync(file, questions.map((q) => JSON.stringify(verifierInput(q))).join("\n"));
    let out = "";
    try {
        out = execFileSync(python, [join(root, "scripts/verify/verify.py"), file], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], maxBuffer: 1 << 28 });
    } catch (error) {
        out = (error as { stdout: string }).stdout ?? "";
    }
    const verdicts = out.split("\n").filter(Boolean).map((l) => JSON.parse(l) as { id: string; ok: boolean; error?: string; expected?: unknown; got?: unknown });
    for (const v of verdicts.filter((x) => !x.ok)) console.warn(`  dropped ${v.id}: ${v.error ?? `expected ${JSON.stringify(v.expected)}, generator gave ${JSON.stringify(v.got)}`}`);
    return new Set(verdicts.filter((v) => v.ok).map((v) => v.id));
};

const seedAt = (i: number) => (i * 2654435761 + 97) % 2 ** 31;

/** PER_TYPE verified variants of each Nidan type: verify, drop failures, try more seeds. */
const verifiedVariants = (types: TaskType[]) => {
    const kept = new Map<string, Question[]>(types.map((t) => [t.id, []]));
    const next = new Map<string, number>(types.map((t) => [t.id, 0]));
    for (let round = 0; round < 4; round++) {
        const batch: Question[] = [];
        for (const t of types) {
            const missing = PER_TYPE - kept.get(t.id)!.length;
            for (let k = 0; k < missing; k++) {
                const i = next.get(t.id)!;
                next.set(t.id, i + 1);
                batch.push(t.generate!(seedAt(i)));
            }
        }
        if (batch.length === 0) break;
        console.log(`verifying ${batch.length} variants with sympy (round ${round + 1})…`);
        const ok = verify(batch);
        for (const q of batch) if (ok.has(q.id)) kept.get(q.skillId)!.push(q);
    }
    for (const t of types) if (kept.get(t.id)!.length < PER_TYPE) throw new Error(`${t.id}: only ${kept.get(t.id)!.length} variants passed verification`);
    return kept;
};

const main = async () => {
    const { db, migrate, close, where } = await openDb();
    console.log(`database: ${where}`);
    await migrate();

    const all = getGrades().flatMap((g) => getTaskTypes("math", g.id));
    const now = new Date();

    await db.insert(taskTypes).values(all.map((t, position) => ({
        id: t.id,
        subjectId: t.subjectId,
        gradeId: t.gradeId,
        category: t.category,
        title: t.title,
        exam: t.exam?.id ?? (t.gradeId === "shodan" ? (t.id.startsWith("ort") ? "ort" : "olympiad") : t.gradeId === "sandan" ? "olympiad" : null),
        examNumber: t.exam?.number ?? null,
        position,
        updatedAt: now,
    }))).onConflictDoUpdate({
        target: taskTypes.id,
        set: { subjectId: sql`excluded.subject_id`, gradeId: sql`excluded.grade_id`, category: sql`excluded.category`, title: sql`excluded.title`, exam: sql`excluded.exam`, examNumber: sql`excluded.exam_number`, position: sql`excluded.position`, updatedAt: sql`excluded.updated_at` },
    });
    console.log(`task types: ${all.length}`);

    const withProblem = all.filter((t) => t.generate && t.generate(1).problem);
    const verified = verifiedVariants(withProblem);
    const rows: (typeof tasks.$inferInsert)[] = [];
    for (const t of all) {
        if (t.original) rows.push({ id: t.original.id, taskTypeId: t.id, origin: "bank", seed: null, question: t.original, problem: null, verifiedBy: "answer key", verifiedAt: now });
        if (!t.generate) continue;
        const variants = verified.get(t.id) ?? Array.from({ length: PER_TYPE }, (_, i) => t.generate!(seedAt(i)));
        const by = verified.has(t.id) ? "sympy (scripts/verify)" : "vitest (independent recomputation)";
        for (const q of variants) rows.push({ id: q.id, taskTypeId: t.id, origin: "variant", seed: Number(q.id.split(":")[2]), question: q, problem: q.problem ?? null, verifiedBy: by, verifiedAt: now });
    }
    await db.delete(tasks).where(inArray(tasks.taskTypeId, all.map((t) => t.id)));
    for (const part of chunks(rows, 200)) await db.insert(tasks).values(part);
    console.log(`tasks: ${rows.length}`);

    const fipiPath = join(root, "data/fipi/part2.json");
    if (existsSync(fipiPath)) {
        const known = new Set(all.map((t) => t.id));
        const fetchedAt = statSync(fipiPath).mtime;
        const fipi = JSON.parse(readFileSync(fipiPath, "utf8")) as { exam: string; id: string; topics: string[]; text: string; images: string[]; exam_number: number; task_type_id: string | null }[];
        const sources = fipi.map((f) => ({
            id: `fipi-${f.exam}-${f.id}`,
            exam: f.exam,
            examNumber: f.exam_number,
            bankNumber: f.id,
            topics: f.topics,
            text: f.text,
            images: f.images,
            taskTypeId: f.task_type_id && known.has(f.task_type_id) ? f.task_type_id : null,
            fetchedAt,
        }));
        for (const part of chunks(sources, 200)) {
            await db.insert(sourceTasks).values(part).onConflictDoUpdate({
                target: sourceTasks.id,
                set: { examNumber: sql`excluded.exam_number`, topics: sql`excluded.topics`, text: sql`excluded.text`, images: sql`excluded.images`, taskTypeId: sql`excluded.task_type_id`, fetchedAt: sql`excluded.fetched_at` },
            });
        }
        console.log(`ФИПИ source tasks: ${sources.length} (${sources.filter((s) => s.taskTypeId).length} linked to a task type)`);
    } else {
        console.log("ФИПИ source tasks: skipped, run scripts/fipi first (see scripts/fipi/README.md)");
    }

    console.log("bank:", await bankStats(db));
    await close();
};

main().catch((error) => {
    console.error(error);
    process.exit(1);
});
