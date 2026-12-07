import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeAll, describe, expect, it } from "vitest";
import { getTaskTypes } from "@/entities/content";
import * as schema from "@/shared/db/schema";
import { bankStats, getTask, getTaskType, listTasks, listTaskTypes, type BankDb } from "./queries";

/** The queries against a real Postgres (PGlite in memory) with the real migrations. */
describe("bank queries", () => {
    let db: BankDb;

    beforeAll(async () => {
        const client = new PGlite();
        const pg = drizzle(client, { schema });
        await migrate(pg, { migrationsFolder: "drizzle" });
        db = pg as unknown as BankDb;
        const now = new Date();
        const types = getTaskTypes("math", "nidan").slice(0, 3);
        await pg.insert(schema.taskTypes).values(types.map((t, i) => ({
            id: t.id, subjectId: "math", gradeId: "nidan", category: t.category, title: t.title,
            exam: t.exam!.id, examNumber: t.exam!.number, position: i, updatedAt: now,
        })));
        await pg.insert(schema.tasks).values(types.flatMap((t) => [3, 1, 2].map((seed) => {
            const q = t.generate!(seed);
            return { id: q.id, taskTypeId: t.id, origin: "variant", seed, question: q, problem: q.problem, verifiedBy: "sympy", verifiedAt: now };
        })));
        await pg.insert(schema.sourceTasks).values({
            id: "fipi-oge-TEST01", exam: "oge", examNumber: types[0].exam!.number, bankNumber: "TEST01", topics: ["3.3"],
            text: "…", images: [], taskTypeId: types[0].id, fetchedAt: now,
        });
    }, 60_000);

    it("lists task types with counts of tasks and references", async () => {
        const list = await listTaskTypes(db, { gradeId: "nidan" });
        expect(list).toHaveLength(3);
        expect(list[0]).toMatchObject({ tasks: 3, sources: 1, exam: "oge" });
        expect(list[1].sources).toBe(0);
        expect(await listTaskTypes(db, { exam: "ege" })).toEqual([]);
    });

    it("pages through a type's tasks in seed order", async () => {
        const id = (await listTaskTypes(db))[0].id;
        const page = await listTasks(db, id, 2, 0);
        expect(page.map((t) => t.id)).toEqual([`gen:${id}:1`, `gen:${id}:2`]);
        expect((await listTasks(db, id, 2, 2)).map((t) => t.id)).toEqual([`gen:${id}:3`]);
    });

    it("returns one task exactly as stored, and nothing for unknown ids", async () => {
        const id = (await listTaskTypes(db))[0].id;
        const task = await getTask(db, `gen:${id}:2`);
        expect(task?.question).toMatchObject({ id: `gen:${id}:2`, skillId: id });
        expect(await getTask(db, "gen:nope:1")).toBeUndefined();
        expect(await getTaskType(db, "nope")).toBeUndefined();
    });

    it("counts the bank", async () => {
        expect(await bankStats(db)).toEqual({ taskTypes: 3, tasks: 9, sourceTasks: 1 });
    });
});
