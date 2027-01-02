import { desc, eq } from "drizzle-orm";
import { loadProgress } from "@/entities/account/server";
import { getQuestion } from "@/entities/content";
import type { BankDb } from "@/entities/bank/queries";
import type { ProgressState } from "@/entities/progress/model/types";
import { leagueMembers, leaguePoints, users } from "@/shared/db/schema";
import { weekEnd, weekKey, weekPoints, type LeagueEntry } from "./model";

/** How many places the table shows; the student's own place is added when lower. */
export const TOP = 50;

const isMember = async (db: BankDb, userId: string) =>
    (await db.select({ userId: leagueMembers.userId }).from(leagueMembers).where(eq(leagueMembers.userId, userId))).length > 0;

/** Recomputes the student's points for this week from their progress; nothing for non-members. */
export const updateLeague = async (db: BankDb, userId: string, progress: ProgressState, now = new Date()) => {
    if (!(await isMember(db, userId))) return;
    const points = weekPoints(progress.attempts.filter((a) => getQuestion(a.questionId)), now.getTime());
    await db.insert(leaguePoints).values({ week: weekKey(now.getTime()), userId, points, updatedAt: now })
        .onConflictDoUpdate({ target: [leaguePoints.week, leaguePoints.userId], set: { points, updatedAt: now } });
};

export const joinLeague = async (db: BankDb, userId: string, now = new Date()) => {
    await db.insert(leagueMembers).values({ userId, joinedAt: now }).onConflictDoNothing();
    await updateLeague(db, userId, await loadProgress(db, userId), now);
};

/** Leaving removes the student from every week's table, not just this one. Membership goes first, so nothing shows in between. */
export const leaveLeague = async (db: BankDb, userId: string) => {
    await db.delete(leagueMembers).where(eq(leagueMembers.userId, userId));
    await db.delete(leaguePoints).where(eq(leaguePoints.userId, userId));
};

/** A week's table, best first; equal points share a place. */
const table = async (db: BankDb, week: string, userId: string | undefined): Promise<LeagueEntry[]> => {
    const rows = await db.select({ userId: leaguePoints.userId, name: users.name, points: leaguePoints.points })
        .from(leaguePoints).innerJoin(users, eq(users.id, leaguePoints.userId))
        // Membership is checked on every read: a sync racing with "leave" can write a row, never show it.
        .innerJoin(leagueMembers, eq(leagueMembers.userId, leaguePoints.userId))
        .where(eq(leaguePoints.week, week)).orderBy(desc(leaguePoints.points), users.name);
    const entries: LeagueEntry[] = [];
    rows.forEach((r, i) => {
        const place = i > 0 && rows[i - 1].points === r.points ? entries[i - 1].place : i + 1;
        entries.push({ place, name: r.name, points: r.points, you: r.userId === userId });
    });
    return entries.filter((e, i) => i < TOP || e.you);
};

/** This week's table and last week's top three. */
export const getLeague = async (db: BankDb, userId: string | undefined, now = new Date()) => {
    const time = now.getTime();
    const [entries, previous, member] = await Promise.all([
        table(db, weekKey(time), userId),
        table(db, weekKey(time - 7 * 86_400_000), userId),
        userId ? isMember(db, userId) : Promise.resolve(false),
    ]);
    return { week: weekKey(time), endsAt: weekEnd(time), member, entries, lastWeek: previous.filter((e) => e.place <= 3) };
};

