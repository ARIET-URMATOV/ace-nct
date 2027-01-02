import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { saveProgress } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import { getSkillsForSubject, getQuestionsForSkill } from "@/entities/content";
import type { Attempt, ProgressState } from "@/entities/progress";
import * as schema from "@/shared/db/schema";
import { getLeague, joinLeague, leaveLeague, updateLeague } from "./server";

let db: BankDb;
beforeEach(async () => {
    const pg = drizzle(new PGlite(), { schema });
    await migrate(pg, { migrationsFolder: "drizzle" });
    db = pg as unknown as BankDb;
}, 60_000);

const now = new Date(Date.UTC(2027, 0, 6, 9));
const student = async (id: string, name: string) => {
    await db.insert(schema.users).values({ id, email: `${id}@test.kg`, name, passwordHash: "x", createdAt: now });
    return id;
};
const questionIds = getSkillsForSubject("math").flatMap((s) => getQuestionsForSkill(s.id)).map((q) => q.id);
const solved = (n: number, at = now.getTime() - 1000, ids = questionIds): ProgressState => ({
    version: 1,
    reviews: {},
    attempts: Array.from({ length: n }, (_, i): Attempt => ({ questionId: ids[i], skillId: "s", correct: true, confident: true, hintsUsed: 0, at })),
});

describe("league", () => {
    it("ranks members by this week's points, equal points sharing a place", async () => {
        const a = await student("a", "Айбек");
        const b = await student("b", "Нурай");
        const c = await student("c", "Эрлан");
        for (const id of [a, b, c]) await joinLeague(db, id, now);
        await updateLeague(db, a, solved(3), now);
        await updateLeague(db, b, solved(5), now);
        await updateLeague(db, c, solved(3), now);
        const league = await getLeague(db, a, now);
        expect(league.week).toBe("2027-01-04");
        expect(league.member).toBe(true);
        expect(league.entries).toEqual([
            { place: 1, name: "Нурай", points: 50, you: false },
            { place: 2, name: "Айбек", points: 30, you: true },
            { place: 2, name: "Эрлан", points: 30, you: false },
        ]);
    });

    it("counts only members, and joining counts the week's progress already saved", async () => {
        const a = await student("a", "Айбек");
        await saveProgress(db, a, solved(4), now);
        await updateLeague(db, a, solved(4), now);
        expect((await getLeague(db, a, now)).entries).toEqual([]);
        await joinLeague(db, a, now);
        expect((await getLeague(db, a, now)).entries).toEqual([{ place: 1, name: "Айбек", points: 40, you: true }]);
    });

    it("forgets a student who leaves, in every week", async () => {
        const a = await student("a", "Айбек");
        await joinLeague(db, a, now);
        await updateLeague(db, a, solved(2), now);
        await leaveLeague(db, a);
        const league = await getLeague(db, a, now);
        expect(league.member).toBe(false);
        expect(league.entries).toEqual([]);
    });

    it("ignores questions that do not exist", async () => {
        const a = await student("a", "Айбек");
        await joinLeague(db, a, now);
        await updateLeague(db, a, solved(3, now.getTime() - 1000, ["made-up-1", "made-up-2", questionIds[0]]), now);
        expect((await getLeague(db, a, now)).entries[0].points).toBe(10);
    });

    it("never shows a row of a student who is not a member, even if one was written", async () => {
        const a = await student("a", "Айбек");
        await db.insert(schema.leaguePoints).values({ week: "2027-01-04", userId: a, points: 99, updatedAt: now });
        expect((await getLeague(db, a, now)).entries).toEqual([]);
    });

    it("keeps last week's top three", async () => {
        const lastWeek = new Date(now.getTime() - 7 * 86_400_000);
        const ids = await Promise.all(["a", "b", "c", "d"].map((id, i) => student(id, `Ученик ${i}`)));
        for (const [i, id] of ids.entries()) {
            await joinLeague(db, id, lastWeek);
            await updateLeague(db, id, solved(i + 1, lastWeek.getTime() - 1000), lastWeek);
        }
        const league = await getLeague(db, undefined, now);
        expect(league.entries).toEqual([]);
        expect(league.lastWeek.map((e) => [e.place, e.points])).toEqual([[1, 40], [2, 30], [3, 20]]);
    });
});
