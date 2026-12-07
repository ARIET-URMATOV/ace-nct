/**
 * Writes generated variants of task types as JSON lines for scripts/verify/verify.py:
 *
 *   bun scripts/export-variants.ts out.jsonl [gradeId] [variantsPerType] [taskTypePrefix]
 *
 * Each line holds the statement data (`problem`) and the generator's answer, nothing else:
 * the verifier re-solves the statement on its own.
 */
import { writeFileSync } from "node:fs";
import { getTaskTypes, isChoice, type GradeId, type Question } from "@/entities/content";

export const answerOf = (q: Question) => {
    if (q.kind === "fields") return { kind: "fields", values: q.fields.map((f) => f.value) };
    if (q.kind === "set") return { kind: "set", values: q.values };
    if (q.kind === "proof") return { kind: "proof" };
    if (isChoice(q)) return { kind: "choice", correct: q.options.findIndex((o) => o.id === q.correctOptionId) };
    throw new Error("unknown question kind");
};

/** What the verifier gets: the statement and options as students see them, the data, the answer. */
export const verifierInput = (q: Question) => ({
    id: q.id,
    prompt: q.prompt.ru,
    options: isChoice(q) ? q.options.map((o) => o.text.ru) : [],
    problem: q.problem,
    answer: answerOf(q),
});

/** Seeds spread over the whole range, the same every run. */
export const exportSeeds = (count: number) => Array.from({ length: count }, (_, i) => (i * 2654435761) % 2 ** 31);

export const exportVariants = (gradeId: GradeId, perType: number, prefix = "") => {
    const lines: string[] = [];
    for (const type of getTaskTypes("math", gradeId)) {
        if (!type.generate || !type.id.startsWith(prefix)) continue;
        for (const seed of exportSeeds(perType)) {
            const q = type.generate(seed);
            if (!q.problem) throw new Error(`${q.id}: the generator writes no problem data for the verifier`);
            lines.push(JSON.stringify(verifierInput(q)));
        }
    }
    return lines;
};

if ((import.meta as { main?: boolean }).main) {
    const [out = "variants.jsonl", grade = "nidan", perType = "50", prefix = ""] = process.argv.slice(2);
    const lines = exportVariants(grade as GradeId, Number(perType), prefix);
    writeFileSync(out, lines.join("\n") + "\n");
    console.error(`wrote ${lines.length} variants to ${out}`);
}
