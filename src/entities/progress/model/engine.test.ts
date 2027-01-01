import { describe, expect, it } from "vitest";
import {
    dayKey,
    getDueReviews,
    getPracticeDays,
    getSolvedByDifficulty,
    getStreaks,
    getSkillMastery,
    getWeakPrerequisites,
    orderQuestions,
    recordAttempt,
} from "./engine";
import { emptyProgress, type Attempt } from "./types";

const DAY = 24 * 60 * 60 * 1000;

const attempt = (over: Partial<Attempt> = {}): Attempt => ({
    questionId: "q1",
    skillId: "s1",
    correct: true,
    confident: true,
    hintsUsed: 0,
    at: 0,
    ...over,
});

describe("getSkillMastery", () => {
    it("is not started without attempts", () => {
        expect(getSkillMastery([], "s1").level).toBe("not-started");
    });

    it("needs several confident answers to be mastered", () => {
        const four = Array.from({ length: 4 }, (_, i) => attempt({ at: i }));
        expect(getSkillMastery(four, "s1").level).toBe("solid");
        expect(getSkillMastery([...four, attempt({ at: 5 })], "s1").level).toBe("mastered");
    });

    it("does not count guesses or hinted answers as mastery", () => {
        const guesses = Array.from({ length: 6 }, (_, i) =>
            attempt({ at: i, confident: i % 2 === 0, hintsUsed: i % 2 === 0 ? 1 : 0 }),
        );
        expect(getSkillMastery(guesses, "s1")).toMatchObject({ level: "learning", score: 0.5 });
    });

    it("judges only recent attempts, so fixed mistakes stop counting", () => {
        const wrongThenRight = [
            ...Array.from({ length: 4 }, (_, i) => attempt({ at: i, correct: false })),
            ...Array.from({ length: 6 }, (_, i) => attempt({ at: 10 + i })),
        ];
        expect(getSkillMastery(wrongThenRight, "s1").level).toBe("mastered");
    });
});

describe("getWeakPrerequisites", () => {
    const skill = { id: "s1", prerequisites: ["base-ok", "base-weak", "base-new"] };
    const base = [
        ...Array.from({ length: 3 }, (_, i) => attempt({ skillId: "base-ok", at: i })),
        attempt({ skillId: "base-weak", correct: false }),
    ];

    it("points to unsolid prerequisites when the student keeps failing", () => {
        const failing = Array.from({ length: 3 }, (_, i) => attempt({ at: i, correct: false }));
        expect(getWeakPrerequisites([...base, ...failing], skill)).toEqual(["base-weak", "base-new"]);
    });

    it("stays quiet before there is enough evidence", () => {
        const failing = Array.from({ length: 2 }, (_, i) => attempt({ at: i, correct: false }));
        expect(getWeakPrerequisites([...base, ...failing], skill)).toEqual([]);
    });
});

describe("reviews", () => {
    it("schedules a wrong answer for tomorrow", () => {
        const state = recordAttempt(emptyProgress(), attempt({ correct: false }));
        expect(state.reviews.q1).toEqual({ questionId: "q1", step: 0, dueAt: DAY });
        expect(getDueReviews(state, DAY - 1)).toEqual([]);
        expect(getDueReviews(state, DAY)).toHaveLength(1);
    });

    it("also schedules a correct guess", () => {
        const state = recordAttempt(emptyProgress(), attempt({ confident: false }));
        expect(state.reviews.q1?.step).toBe(0);
    });

    it("moves through 1, 3, 7 days and then leaves the notebook", () => {
        let state = recordAttempt(emptyProgress(), attempt({ correct: false }));
        state = recordAttempt(state, attempt({ at: DAY }));
        expect(state.reviews.q1).toEqual({ questionId: "q1", step: 1, dueAt: DAY + 3 * DAY });
        state = recordAttempt(state, attempt({ at: 4 * DAY }));
        expect(state.reviews.q1).toEqual({ questionId: "q1", step: 2, dueAt: 11 * DAY });
        state = recordAttempt(state, attempt({ at: 11 * DAY }));
        expect(state.reviews.q1).toBeUndefined();
    });

    it("does not advance when answered before it is due", () => {
        let state = recordAttempt(emptyProgress(), attempt({ correct: false }));
        state = recordAttempt(state, attempt({ at: DAY / 2 }));
        expect(state.reviews.q1?.step).toBe(0);
    });

    it("starts over after a mistake during review", () => {
        let state = recordAttempt(emptyProgress(), attempt({ correct: false }));
        state = recordAttempt(state, attempt({ at: DAY }));
        state = recordAttempt(state, attempt({ at: 4 * DAY, correct: false }));
        expect(state.reviews.q1).toEqual({ questionId: "q1", step: 0, dueAt: 5 * DAY });
    });
});

describe("orderQuestions", () => {
    it("puts unseen first, then mistakes, then the rest by least recently seen", () => {
        const qs = [
            { id: "known-old", difficulty: 1 },
            { id: "known-new", difficulty: 1 },
            { id: "wrong", difficulty: 1 },
            { id: "unseen-hard", difficulty: 3 },
            { id: "unseen-easy", difficulty: 1 },
        ];
        const attempts = [
            attempt({ questionId: "known-old", at: 1 }),
            attempt({ questionId: "wrong", at: 2, correct: false }),
            attempt({ questionId: "known-new", at: 3 }),
        ];
        expect(orderQuestions(qs, attempts).map((q) => q.id)).toEqual([
            "unseen-easy",
            "unseen-hard",
            "wrong",
            "known-old",
            "known-new",
        ]);
    });
});

describe("getSolvedByDifficulty", () => {
    it("counts each question once, by its difficulty", () => {
        const questions = [
            { id: "e1", difficulty: 1 },
            { id: "e2", difficulty: 1 },
            { id: "h1", difficulty: 3 },
        ];
        const attempts = [
            attempt({ questionId: "e1" }),
            attempt({ questionId: "e1", at: 1 }),
            attempt({ questionId: "h1", correct: false }),
        ];
        expect(getSolvedByDifficulty(attempts, questions)).toEqual({
            1: { solved: 1, total: 2 },
            3: { solved: 0, total: 1 },
        });
    });
});

describe("streaks", () => {
    const at = (day: number, hour = 12) => new Date(2026, 10, day, hour).getTime();
    const days = (...ds: number[]) => getPracticeDays(ds.map((d) => attempt({ at: at(d) })));

    it("uses local calendar days", () => {
        expect(dayKey(new Date(2026, 10, 28, 23, 59))).toBe("2026-11-28");
        expect(dayKey(new Date(2026, 10, 29, 0, 1))).toBe("2026-11-29");
    });

    it("counts the current streak up to today", () => {
        expect(getStreaks(days(25, 26, 27, 28), at(28))).toMatchObject({ current: 4, best: 4 });
    });

    it("keeps the streak alive until the end of today", () => {
        expect(getStreaks(days(26, 27), at(28)).current).toBe(2);
    });

    it("breaks the streak after a missed day, but remembers the best", () => {
        expect(getStreaks(days(20, 21, 22, 25), at(28))).toMatchObject({ current: 0, best: 3 });
    });

    const range = (from: number, to: number) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

    it("earns a freeze for every 7 days in a row, at most 2 in reserve", () => {
        expect(getStreaks(days(...range(1, 6)), at(6)).freezes).toBe(0);
        expect(getStreaks(days(...range(1, 7)), at(7)).freezes).toBe(1);
        expect(getStreaks(days(...range(1, 14)), at(14)).freezes).toBe(2);
        expect(getStreaks(days(...range(1, 21)), at(21)).freezes).toBe(2);
    });

    it("spends a freeze on a missed day instead of breaking the streak; the frozen day adds nothing", () => {
        const s = getStreaks(days(...range(1, 7), 9, 10), at(10));
        expect(s).toMatchObject({ current: 9, best: 9, freezes: 0 });
        expect([...s.frozen]).toEqual(["2026-11-08"]);
    });

    it("breaks the streak and loses the reserve when the freezes run out", () => {
        // 14 days earn 2 freezes; days 15–17 are missed: two are frozen, the third breaks the streak.
        const s = getStreaks(days(...range(1, 14), 18, 19), at(19));
        expect(s).toMatchObject({ current: 2, best: 14, freezes: 0 });
        expect([...s.frozen]).toEqual(["2026-11-15", "2026-11-16"]);
    });

    it("does not spend a freeze on today before the student has practised", () => {
        const s = getStreaks(days(...range(1, 7)), at(8, 9));
        expect(s).toMatchObject({ current: 7, freezes: 1 });
        expect(s.frozen.size).toBe(0);
    });

    it("spends a freeze on yesterday when it was missed, keeping the streak alive today", () => {
        const s = getStreaks(days(...range(1, 7)), at(9, 9));
        expect(s).toMatchObject({ current: 7, freezes: 0 });
        expect([...s.frozen]).toEqual(["2026-11-08"]);
    });

    it("is empty without practice", () => {
        expect(getStreaks(new Set(), at(1))).toMatchObject({ current: 0, best: 0, freezes: 0 });
    });

    it("crosses month boundaries", () => {
        const d = getPracticeDays([new Date(2026, 9, 31, 12).getTime(), new Date(2026, 10, 1, 12).getTime()].map((t) => attempt({ at: t })));
        expect(getStreaks(d, new Date(2026, 10, 1, 18).getTime())).toMatchObject({ current: 2, best: 2 });
    });
});
