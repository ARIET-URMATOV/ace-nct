import { describe, expect, it } from "vitest";
import type { Attempt } from "@/entities/progress/model/types";
import { DAILY_CAP, weekEnd, weekKey, weekPoints, weekStart } from "./model";

// Wednesday 2027-01-06, 15:00 in Bishkek (09:00 UTC).
const now = Date.UTC(2027, 0, 6, 9);
const attempt = (questionId: string, at: number, patch: Partial<Attempt> = {}): Attempt =>
    ({ questionId, skillId: "s", correct: true, confident: true, hintsUsed: 0, at, ...patch });

describe("league weeks", () => {
    it("start on Monday midnight in Bishkek", () => {
        expect(new Date(weekStart(now)).toISOString()).toBe("2027-01-03T18:00:00.000Z");
        expect(weekKey(now)).toBe("2027-01-04");
        expect(weekEnd(now) - weekStart(now)).toBe(7 * 86_400_000);
    });

    it("switch at Bishkek midnight, not UTC midnight", () => {
        const sundayNight = Date.UTC(2027, 0, 10, 17, 59); // 23:59 Sunday in Bishkek
        const mondayMorning = Date.UTC(2027, 0, 10, 18, 1); // 00:01 Monday in Bishkek
        expect(weekKey(sundayNight)).toBe("2027-01-04");
        expect(weekKey(mondayMorning)).toBe("2027-01-11");
    });
});

describe("weekPoints", () => {
    it("gives 10 for a confident unaided answer, 5 otherwise, once per question", () => {
        const points = weekPoints([
            attempt("a", now - 1000),
            attempt("a", now - 500),
            attempt("b", now - 1000, { confident: false }),
            attempt("c", now - 1000, { hintsUsed: 1 }),
            attempt("d", now - 1000, { correct: false }),
        ], now);
        expect(points).toBe(20);
    });

    it("counts only this week, and not the future", () => {
        expect(weekPoints([attempt("old", weekStart(now) - 1), attempt("future", now + 60 * 60_000)], now)).toBe(0);
        expect(weekPoints([attempt("soon", now + 60_000)], now)).toBe(10);
    });

    it("caps each day", () => {
        const many = Array.from({ length: 100 }, (_, i) => attempt(`q${i}`, now - i));
        expect(weekPoints(many, now)).toBe(DAILY_CAP);
        const tuesday = Array.from({ length: 100 }, (_, i) => attempt(`t${i}`, now - 86_400_000 - i));
        expect(weekPoints([...many, ...tuesday], now)).toBe(2 * DAILY_CAP);
    });
});

describe("weekPoints and made-up questions", () => {
    it("asks about a question only when it could score, and skips unknown ones", () => {
        const asked: string[] = [];
        const exists = (id: string) => { asked.push(id); return id !== "fake"; };
        const points = weekPoints([
            attempt("fake", now - 3000),
            attempt("real", now - 2000),
            attempt("real", now - 1000),
            attempt("old", weekStart(now) - 1),
            attempt("wrong", now - 1000, { correct: false }),
        ], now, exists);
        expect(points).toBe(10);
        expect(asked).toEqual(["fake", "real"]);
    });
});
