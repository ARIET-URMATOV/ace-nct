import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { LIMITS } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import { getTaskTypes } from "@/entities/content";
import * as schema from "@/shared/db/schema";
import { getTaskStats, MAX_BATCH, MAX_PER_TYPE, parseReports, recordAnswers } from "./server";

/** `n` answers spread over many task types, at most MAX_PER_TYPE each. */
const spread = (n: number) => {
    const ids = getTaskTypes("math").map((t) => t.id);
    return Array.from({ length: n }, (_, i) => ({ taskTypeId: ids[i % ids.length], correct: true }));
};
const same = (n: number, taskTypeId = "oge21-river") => Array.from({ length: n }, () => ({ taskTypeId, correct: true }));

let db: BankDb;
beforeEach(async () => {
    const pg = drizzle(new PGlite(), { schema });
    await migrate(pg, { migrationsFolder: "drizzle" });
    db = pg as unknown as BankDb;
}, 60_000);

describe("parseReports", () => {
    it("accepts a batch of known task types", () => {
        expect(parseReports([{ taskTypeId: "oge21-river", correct: true }, { taskTypeId: "ort-mean-table", correct: false }]))
            .toEqual([{ taskTypeId: "oge21-river", correct: true }, { taskTypeId: "ort-mean-table", correct: false }]);
    });

    it.each([
        ["not a list", { taskTypeId: "oge21-river", correct: true }],
        ["an empty list", []],
        ["an unknown task type", [{ taskTypeId: "no-such-type", correct: true }]],
        ["a non-boolean result", [{ taskTypeId: "oge21-river", correct: "yes" }]],
        ["a null item", [null]],
        ["too many answers", spread(MAX_BATCH + 1)],
        ["too many answers for one task type", same(MAX_PER_TYPE + 1)],
    ])("rejects %s", (_, body) => {
        expect(parseReports(body)).toBeNull();
    });
});

describe("recordAnswers", () => {
    it("starts at zero and adds up answers across batches", async () => {
        expect(await getTaskStats(db, "oge21-river")).toEqual({ attempts: 0, correct: 0 });
        await recordAnswers(db, [
            { taskTypeId: "oge21-river", correct: true },
            { taskTypeId: "oge21-river", correct: false },
            { taskTypeId: "ort-mean-table", correct: true },
        ], "1.2.3.4");
        await recordAnswers(db, [{ taskTypeId: "oge21-river", correct: true }], "1.2.3.4");
        expect(await getTaskStats(db, "oge21-river")).toEqual({ attempts: 3, correct: 2 });
        expect(await getTaskStats(db, "ort-mean-table")).toEqual({ attempts: 1, correct: 1 });
    });

    it("counts parallel batches without losing any", async () => {
        await Promise.all(Array.from({ length: 10 }, () => recordAnswers(db, [{ taskTypeId: "oge21-river", correct: true }], "1.2.3.4")));
        expect(await getTaskStats(db, "oge21-river")).toEqual({ attempts: 10, correct: 10 });
    });

    it("limits answers per IP, not requests, without affecting other IPs, until the window passes", async () => {
        const now = new Date("2027-01-01T10:00:00Z");
        for (let i = 0; i < LIMITS.answers.hits / MAX_BATCH; i++) expect(await recordAnswers(db, spread(MAX_BATCH), "1.2.3.4", now)).toEqual({ ok: true });
        expect(await recordAnswers(db, spread(1), "1.2.3.4", now)).toMatchObject({ error: "locked" });
        expect(await recordAnswers(db, spread(1), "5.6.7.8", now)).toEqual({ ok: true });
        const later = new Date(now.getTime() + LIMITS.answers.minutes * 60_000 + 1000);
        expect(await recordAnswers(db, spread(1), "1.2.3.4", later)).toEqual({ ok: true });
    });

    it("caps how many answers one IP adds to a single task type, and keeps the rest of the batch", async () => {
        const now = new Date("2027-01-01T10:00:00Z");
        for (let i = 0; i < LIMITS.answersPerType.hits / MAX_PER_TYPE; i++) await recordAnswers(db, same(MAX_PER_TYPE), "1.2.3.4", now);
        expect((await getTaskStats(db, "oge21-river")).attempts).toBe(LIMITS.answersPerType.hits);

        await recordAnswers(db, [...same(MAX_PER_TYPE), ...same(1, "ort-mean-table")], "1.2.3.4", now);
        expect((await getTaskStats(db, "oge21-river")).attempts).toBe(LIMITS.answersPerType.hits);
        expect((await getTaskStats(db, "ort-mean-table")).attempts).toBe(1);

        await recordAnswers(db, same(1), "5.6.7.8", now);
        expect((await getTaskStats(db, "oge21-river")).attempts).toBe(LIMITS.answersPerType.hits + 1);
    });

    it("keeps no IP in the clear", async () => {
        await recordAnswers(db, [{ taskTypeId: "oge21-river", correct: true }], "1.2.3.4");
        const keys = (await db.select().from(schema.rateLimits)).map((r) => r.key);
        expect(keys).toHaveLength(2);
        for (const key of keys) expect(key).not.toContain("1.2.3.4");
    });
});
