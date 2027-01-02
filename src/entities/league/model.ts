import type { Attempt } from "@/entities/progress/model/types";
import { BISHKEK_OFFSET_MS, bishkekDay, DAY_MS } from "@/shared/lib/bishkek";

/**
 * Weekly league points, computed from a student's progress.
 *
 * Weeks run Monday to Sunday in Bishkek time (UTC+6 all year, no daylight saving). A question earns
 * points once a week, for its first correct answer: 10 when answered with confidence and no hints,
 * 5 otherwise.
 *
 * Progress comes from the browser, so points cannot be proven the way duel results are: a student
 * could edit their own progress. What limits it: only questions that exist count, each once a week,
 * and a day is capped. The league is a nudge to practise daily, not an exam; duels are the fair contest.
 */

export const FULL_POINTS = 10;
export const HALF_POINTS = 5;
export const DAILY_CAP = 300;
/** Answers stamped slightly ahead of the server clock still count; a browser clock can be a little fast. */
const CLOCK_SLACK_MS = 5 * 60 * 1000;

/** Start of the league week containing `now`: Monday 00:00 in Bishkek. */
export const weekStart = (now: number) => {
    const day = bishkekDay(now);
    // Day 0 (1970-01-01) was a Thursday; Monday is 3 days later in the cycle.
    const monday = day - ((day + 3) % 7);
    return monday * DAY_MS - BISHKEK_OFFSET_MS;
};

export const weekEnd = (now: number) => weekStart(now) + 7 * DAY_MS;

/** "2027-01-04": the Monday the week starts on, in Bishkek. */
export const weekKey = (now: number) => new Date(weekStart(now) + BISHKEK_OFFSET_MS).toISOString().slice(0, 10);

/** `exists` tells real question ids from made-up ones; it is asked only about answers that could score. */
export const weekPoints = (attempts: readonly Attempt[], now: number, exists: (questionId: string) => boolean = () => true) => {
    const from = weekStart(now);
    const seen = new Set<string>();
    const perDay = new Map<number, number>();
    for (const a of [...attempts].sort((x, y) => x.at - y.at)) {
        if (a.at < from || a.at > now + CLOCK_SLACK_MS || !a.correct || seen.has(a.questionId) || !exists(a.questionId)) continue;
        seen.add(a.questionId);
        const day = bishkekDay(a.at);
        const earned = a.confident && a.hintsUsed === 0 ? FULL_POINTS : HALF_POINTS;
        perDay.set(day, Math.min(DAILY_CAP, (perDay.get(day) ?? 0) + earned));
    }
    return [...perDay.values()].reduce((sum, p) => sum + p, 0);
};

/** One row of a week's table. */
export interface LeagueEntry {
    place: number;
    name: string;
    points: number;
    you: boolean;
}
