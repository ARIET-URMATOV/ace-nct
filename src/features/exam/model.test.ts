import { describe, expect, it } from "vitest";
import { buildExam, deadline, formatClock, ortMathExam, scoreExam, type ExamAnswers } from "./model";

describe("buildExam", () => {
    const questions = buildExam(ortMathExam, 42);

    it("has as many questions as the spec asks for, part I first", () => {
        expect(questions).toHaveLength(20);
        expect(questions.slice(0, 12).every((q) => q.part === 0)).toBe(true);
        expect(questions.slice(12).every((q) => q.part === 1)).toBe(true);
    });

    it("is the same for the same seed, so a sitting survives a reload", () => {
        expect(buildExam(ortMathExam, 42).map((q) => q.question.id)).toEqual(questions.map((q) => q.question.id));
    });

    it("differs for another seed and never repeats a variant", () => {
        const ids = questions.map((q) => q.question.id);
        expect(new Set(ids).size).toBe(ids.length);
        expect(buildExam(ortMathExam, 43).map((q) => q.question.id)).not.toEqual(ids);
    });

    it("interleaves task types instead of grouping them", () => {
        expect(questions.slice(0, 4).map((q) => q.taskTypeId)).toEqual([
            "ort-compare-fractions", "ort-compare-logarithms", "ort-compare-operation", "ort-compare-condition",
        ]);
    });

    it("regenerates each question from its id", async () => {
        const { getQuestion } = await import("@/entities/content");
        for (const q of questions) expect(getQuestion(q.question.id)).toEqual(q.question);
    });
});

describe("scoreExam", () => {
    const questions = buildExam(ortMathExam, 7);
    const all = Object.fromEntries(questions.map((q) => [q.question.id, q.question.correctOptionId]));

    it("counts all correct", () => {
        const score = scoreExam(ortMathExam, questions, all);
        expect(score).toMatchObject({ correct: 20, total: 20, unanswered: 0 });
        expect(score.byPart).toEqual([{ correct: 12, total: 12 }, { correct: 8, total: 8 }]);
    });

    it("counts wrong and unanswered questions per part and type", () => {
        const answers: ExamAnswers = { ...all };
        const [first, second] = questions;
        answers[first.question.id] = first.question.options.find((o) => o.id !== first.question.correctOptionId)!.id;
        delete answers[second.question.id];
        const score = scoreExam(ortMathExam, questions, answers);
        expect(score).toMatchObject({ correct: 18, total: 20, unanswered: 1 });
        expect(score.byPart[0]).toEqual({ correct: 10, total: 12 });
        expect(score.byType.find((t) => t.taskTypeId === first.taskTypeId)).toEqual({ taskTypeId: first.taskTypeId, correct: 2, total: 3 });
        expect(score.byType.reduce((n, t) => n + t.total, 0)).toBe(20);
    });
});

describe("timer", () => {
    it("ends the given number of minutes after the start", () => {
        expect(deadline(ortMathExam, { examId: "ort-math", seed: 1, startedAt: 1000, answers: {}, flagged: [] })).toBe(1000 + 30 * 60_000);
    });

    it("formats the countdown as mm:ss, rounding up and never below zero", () => {
        expect(formatClock(30 * 60_000)).toBe("30:00");
        expect(formatClock(61_001)).toBe("01:02");
        expect(formatClock(400)).toBe("00:01");
        expect(formatClock(-5000)).toBe("00:00");
    });
});
