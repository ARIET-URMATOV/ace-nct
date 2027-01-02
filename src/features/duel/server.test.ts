import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { LIMITS } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import type { Submission } from "@/entities/content/lib/check";
import { buildExam, type ExamAnswers } from "@/features/exam/model";
import * as schema from "@/shared/db/schema";
import { duelWinner, getDuelFormat } from "./model";
import { createDuel, DUEL_DAYS, finishDuel, getDuel, joinDuel, startDuel } from "./server";

let db: BankDb;
beforeEach(async () => {
    const pg = drizzle(new PGlite(), { schema });
    await migrate(pg, { migrationsFolder: "drizzle" });
    db = pg as unknown as BankDb;
}, 60_000);

const t0 = new Date("2027-01-10T10:00:00Z");
const at = (ms: number) => new Date(t0.getTime() + ms);

/** Right answers to the first `n` questions of an ОРТ duel with this seed. */
const rightAnswers = (seed: number, n: number): ExamAnswers => {
    const questions = buildExam(getDuelFormat("ort")!.spec, seed);
    return Object.fromEntries(questions.slice(0, n).map(({ question: q }) => {
        if (q.kind !== undefined && q.kind !== "choice") throw new Error("ОРТ duels are choice questions");
        return [q.id, { kind: "choice", optionId: q.correctOptionId } satisfies Submission];
    }));
};

const setUp = async () => {
    const a = await createDuel(db, { format: "ort", name: "Айбек" }, "1.1.1.1", t0);
    if ("error" in a) throw new Error(a.error);
    const b = await joinDuel(db, a.id, { name: "Нурай" }, "2.2.2.2", t0);
    if ("error" in b) throw new Error(b.error);
    return { id: a.id, a: a.token, b: b.token };
};

describe("duels", () => {
    it("checks both players on the server and decides the winner", async () => {
        const { id, a, b } = await setUp();
        const sa = await startDuel(db, id, a, at(1000));
        const sb = await startDuel(db, id, b, at(5000));
        if ("error" in sa || "error" in sb) throw new Error("start failed");
        expect(sa.seed).toBe(sb.seed);

        expect(await finishDuel(db, id, a, rightAnswers(sa.seed, 6), at(61_000))).toMatchObject({ correct: 6, total: 8 });
        // The first result is hidden from the other player until they finish too.
        const midway = await getDuel(db, id, b, at(62_000));
        expect(midway?.players[0]).toEqual({ name: "Айбек", started: true, finished: true });

        expect(await finishDuel(db, id, b, rightAnswers(sb.seed, 6), at(45_000 + 5000))).toMatchObject({ correct: 6 });
        const view = await getDuel(db, id, undefined, at(70_000));
        expect(view?.players.map((p) => [p.correct, p.ms])).toEqual([[6, 60_000], [6, 45_000]]);
        expect(duelWinner(view!.players)).toBe(1);
    });

    it("does not reveal the seed before a player starts, nor answers to anyone else", async () => {
        const { id, a, b } = await setUp();
        expect((await getDuel(db, id, a, t0))?.seed).toBeUndefined();
        const s = await startDuel(db, id, a, t0);
        if ("error" in s) throw new Error(s.error);
        await finishDuel(db, id, a, rightAnswers(s.seed, 2), at(1000));
        expect((await getDuel(db, id, a, at(2000)))?.answers).toBeDefined();
        expect((await getDuel(db, id, b, at(2000)))?.answers).toBeUndefined();
        expect((await getDuel(db, id, "wrong-token", at(2000)))?.you).toBeUndefined();
    });

    it("keeps the first start time and the first result", async () => {
        const { id, a } = await setUp();
        const first = await startDuel(db, id, a, at(0));
        const again = await startDuel(db, id, a, at(30_000));
        if ("error" in first || "error" in again) throw new Error("start failed");
        expect(again.startedAt).toBe(first.startedAt);
        await finishDuel(db, id, a, {}, at(40_000));
        expect(await finishDuel(db, id, a, rightAnswers(first.seed, 8), at(41_000))).toEqual({ error: "bad-request" });
    });

    it("counts answers sent right at the limit, but not an hour later", async () => {
        const { id, a, b } = await setUp();
        const sa = await startDuel(db, id, a, t0);
        const sb = await startDuel(db, id, b, t0);
        if ("error" in sa || "error" in sb) throw new Error("start failed");
        expect(await finishDuel(db, id, a, rightAnswers(sa.seed, 8), at(10 * 60_000 + 5000))).toMatchObject({ correct: 8, late: false });
        expect(await finishDuel(db, id, b, rightAnswers(sb.seed, 8), at(60 * 60_000))).toMatchObject({ correct: 0, late: true });
        expect((await getDuel(db, id, a, at(60 * 60_000)))?.players.map((p) => [p.correct, p.ms])).toEqual([[8, 10 * 60_000], [0, 10 * 60_000]]);
    });

    it("rejects answers to questions outside the duel and malformed ones", async () => {
        const { id, a } = await setUp();
        await startDuel(db, id, a, t0);
        expect(await finishDuel(db, id, a, { "gen:ort-mean-table:1": { kind: "choice", optionId: "a" } }, at(1000))).toEqual({ error: "bad-request" });
        expect(await finishDuel(db, id, a, [1, 2], at(1000))).toEqual({ error: "bad-request" });
        expect(await finishDuel(db, id, "nope", {}, at(1000))).toEqual({ error: "forbidden" });
    });

    it("lets only one second player in, even when two accept at once", async () => {
        const a = await createDuel(db, { format: "ort", name: "Айбек" }, "1.1.1.1", t0);
        if ("error" in a) throw new Error(a.error);
        const results = await Promise.all([1, 2, 3].map((i) => joinDuel(db, a.id, { name: `Игрок ${i}` }, `9.9.9.${i}`, t0)));
        expect(results.filter((r) => !("error" in r))).toHaveLength(1);
        expect(results.filter((r) => "error" in r && r.error === "full")).toHaveLength(2);
    });

    it("refuses bad input, expired duels and too many duels from one IP", async () => {
        expect(await createDuel(db, { format: "chess", name: "А" }, "1.1.1.1", t0)).toEqual({ error: "bad-request" });
        expect(await createDuel(db, { format: "ort", name: "   " }, "1.1.1.1", t0)).toEqual({ error: "bad-request" });
        const a = await createDuel(db, { format: "ort", name: "А" }, "3.3.3.3", t0);
        if ("error" in a) throw new Error(a.error);
        expect(await joinDuel(db, a.id, { name: "Б" }, "4.4.4.4", at((DUEL_DAYS + 1) * 86_400_000))).toEqual({ error: "expired" });
        expect(await joinDuel(db, "no-such", { name: "Б" }, "4.4.4.4", t0)).toEqual({ error: "not-found" });
        for (let i = 1; i < LIMITS.duels.hits; i++) await createDuel(db, { format: "ort", name: "А" }, "3.3.3.3", t0);
        expect(await createDuel(db, { format: "ort", name: "А" }, "3.3.3.3", t0)).toEqual({ error: "locked" });
    });

    it("reveals the result when the opponent never started before the duel expired", async () => {
        const { id, a } = await setUp();
        const s = await startDuel(db, id, a, t0);
        if ("error" in s) throw new Error(s.error);
        await finishDuel(db, id, a, rightAnswers(s.seed, 3), at(60_000));
        const view = await getDuel(db, id, undefined, at((DUEL_DAYS + 1) * 86_400_000));
        expect(view?.players.map((p) => p.correct)).toEqual([3, 0]);
        expect(duelWinner(view!.players)).toBe(0);
    });
});

describe("duel formats", () => {
    it.each(["ort", "olympiad"])("%s has only questions the server can check", (format) => {
        for (const seed of [1, 2, 3, 99, 12345]) {
            const questions = buildExam(getDuelFormat(format)!.spec, seed);
            expect(questions.every((q) => q.question.kind !== "proof")).toBe(true);
            expect(new Set(questions.map((q) => q.question.id)).size).toBe(questions.length);
        }
    });
});
