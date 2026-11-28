import { describe, expect, it } from "vitest";
import { getDailyPlan, getExamPace, getNextSkill } from "./plan";
import { emptyProgress, type Attempt, type ProgressState } from "./types";

const skills = [
    { id: "base", prerequisites: [] },
    { id: "next", prerequisites: ["base"] },
    { id: "other", prerequisites: [] },
];
const now = new Date(2026, 10, 28, 15).getTime();
const right = (skillId: string, n: number, at = 0): Attempt[] =>
    Array.from({ length: n }, (_, i) => ({ questionId: `${skillId}-${i}`, skillId, correct: true, confident: true, hintsUsed: 0, at: at + i }));
const state = (attempts: Attempt[], extra: Partial<ProgressState> = {}): ProgressState => ({ ...emptyProgress(), attempts, ...extra });

describe("getNextSkill", () => {
    it("starts with the first topic", () => {
        expect(getNextSkill(state([]), skills)).toBe("base");
    });

    it("moves on once the base is solid, without waiting for full mastery", () => {
        expect(getNextSkill(state(right("base", 5)), skills)).toBe("next");
        expect(getNextSkill(state(right("base", 3)), skills)).toBe("base");
    });

    it("skips topics whose base is not ready", () => {
        const mastered = [...right("base", 5), ...right("next", 5)];
        expect(getNextSkill(state(mastered), skills)).toBe("other");
        expect(getNextSkill(state([...mastered, ...right("other", 5)]), skills)).toBeNull();
    });
});

describe("getDailyPlan", () => {
    it("ticks off the topic once practised today, ignoring the entrance test", () => {
        const diagnostic = right("base", 1, now).map((a) => ({ ...a, source: "diagnostic" as const }));
        expect(getDailyPlan(state(diagnostic), skills, now).practisedToday).toBe(false);
        expect(getDailyPlan(state(right("base", 1, now)), skills, now)).toEqual({
            reviewsDue: 0, nextSkillId: "base", practisedToday: true,
        });
    });
});

describe("getExamPace", () => {
    it("is null without an exam date", () => {
        expect(getExamPace(state([]), ["base"], now)).toBeNull();
    });

    it("counts calendar days and the topics per week still needed", () => {
        expect(getExamPace(state([], { examDate: "2026-12-12" }), ["base", "next", "other"], now)).toEqual({
            daysLeft: 14, remaining: 3, perWeek: 2,
        });
    });
});
