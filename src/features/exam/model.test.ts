import { describe, expect, it } from "vitest";
import { getTaskType, isChoice, type ChoiceQuestion, type Question } from "@/entities/content";
import { buildExam, deadline, egeMathExam, formatClock, hasAnswer, ogeMathExam, ortMathExam, scoreExam, type ExamAnswers, type ExamQuestion } from "./model";

const choice = (q: Question): ChoiceQuestion => {
    if (!isChoice(q)) throw new Error(`${q.id} is not a choice question`);
    return q;
};

/** The right answer to any question kind, as the student would enter it. */
const rightAnswer = (q: ExamQuestion): ExamAnswers[string] => {
    const question = q.question;
    switch (question.kind) {
        case "fields": return { kind: "fields", inputs: question.fields.map((f) => String(f.value)) };
        case "set": return { kind: "set", input: question.values.join("; ") };
        case "proof": return { kind: "proof", solved: true };
        default: return { kind: "choice", optionId: question.correctOptionId };
    }
};

const IDS = ["gen:ort-compare-fractions:1290860477","gen:ort-compare-logarithms:1438242902","gen:ort-compare-operation:586752650","gen:ort-compare-condition:1014293152","gen:ort-compare-fractions:962696645","gen:ort-compare-logarithms:375409989","gen:ort-compare-operation:1341628928","gen:ort-compare-condition:536707133","gen:ort-compare-fractions:1830656351","gen:ort-compare-logarithms:1130848873","gen:ort-compare-operation:1858592654","gen:ort-compare-condition:1894206920","gen:ort-mean-table:1601459226","gen:ort-percent-two-step:1474488080","gen:ort-mean-table:659280730","gen:ort-percent-two-step:1311298394","gen:ort-mean-table:423599392","gen:ort-percent-two-step:8252677","gen:ort-mean-table:1075308386","gen:ort-percent-two-step:1010996483"];

describe("buildExam", () => {
    const questions = buildExam(ortMathExam, 42);

    it("has as many questions as the spec asks for, part I first", () => {
        expect(questions).toHaveLength(20);
        expect(questions.slice(0, 12).every((q) => q.part === 0)).toBe(true);
        expect(questions.slice(12).every((q) => q.part === 1)).toBe(true);
    });

    it("keeps the variants ОРТ sittings had before exams could mix task types", () => {
        expect(questions.map((q) => q.question.id)).toEqual(IDS);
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
    const all: ExamAnswers = Object.fromEntries(questions.map((q) => [q.question.id, rightAnswer(q)]));

    it("counts all correct", () => {
        const score = scoreExam(ortMathExam, questions, all);
        expect(score).toMatchObject({ correct: 20, total: 20, unanswered: 0 });
        expect(score.byPart).toEqual([{ correct: 12, total: 12 }, { correct: 8, total: 8 }]);
    });

    it("counts wrong and unanswered questions per part and type", () => {
        const answers: ExamAnswers = { ...all };
        const [first, second] = questions;
        const wrong = choice(first.question).options.find((o) => o.id !== choice(first.question).correctOptionId)!.id;
        answers[first.question.id] = { kind: "choice", optionId: wrong };
        delete answers[second.question.id];
        const score = scoreExam(ortMathExam, questions, answers);
        expect(score).toMatchObject({ correct: 18, total: 20, unanswered: 1 });
        expect(score.byPart[0]).toEqual({ correct: 10, total: 12 });
        expect(score.byType.find((t) => t.taskTypeId === first.taskTypeId)).toEqual({ taskTypeId: first.taskTypeId, correct: 2, total: 3 });
        expect(score.byType.reduce((n, t) => n + t.total, 0)).toBe(20);
    });
});

describe("ОГЭ part 2", () => {
    const questions = buildExam(ogeMathExam, 42);

    it("has one task for each number 20–25, drawn from the ОГЭ types of that number", () => {
        expect(questions.map((q) => getTaskType(q.taskTypeId)?.exam)).toEqual(
            [20, 21, 22, 23, 24, 25].map((number) => ({ id: "oge", number })),
        );
    });

    it("draws different task types for different seeds", () => {
        const types = new Set(Array.from({ length: 20 }, (_, seed) => buildExam(ogeMathExam, seed)[1].taskTypeId));
        expect(types.size).toBeGreaterThan(3);
    });

    it("regenerates each question from its id", async () => {
        const { getQuestion } = await import("@/entities/content");
        for (const q of questions) expect(getQuestion(q.question.id)).toEqual(q.question);
    });

    it("checks free answers by value and leaves the proof to the student", () => {
        const proof = questions.find((q) => q.question.kind === "proof")!;
        const answers: ExamAnswers = Object.fromEntries(questions.filter((q) => q !== proof).map((q) => [q.question.id, rightAnswer(q)]));
        expect(scoreExam(ogeMathExam, questions, answers)).toMatchObject({ correct: 5, total: 6, unanswered: 0, pending: 1 });

        const marked = scoreExam(ogeMathExam, questions, { ...answers, [proof.question.id]: { kind: "proof", solved: true } });
        expect(marked).toMatchObject({ correct: 6, pending: 0 });
    });

    it("counts an unreadable or wrong free answer as wrong", () => {
        const free = questions.find((q) => q.question.kind === "fields")!;
        for (const inputs of [["abc"], ["123456789"]]) {
            const score = scoreExam(ogeMathExam, [free], { [free.question.id]: { kind: "fields", inputs } });
            expect(score).toMatchObject({ correct: 0, unanswered: 0 });
        }
    });

    it("treats blank boxes as no answer, but an empty root list as the answer \"no roots\"", () => {
        const free = questions.find((q) => q.question.kind === "fields")!;
        expect(hasAnswer(free, { [free.question.id]: { kind: "fields", inputs: [" "] } })).toBe(false);
        const set: ExamQuestion = { part: 0, taskTypeId: "x", question: { ...free.question, kind: "set", values: [], answerFormat: { ru: "" }, mistakes: [] } };
        expect(hasAnswer(set, { [set.question.id]: { kind: "set", input: "" } })).toBe(true);
        expect(scoreExam(ogeMathExam, [set], { [set.question.id]: { kind: "set", input: "" } }).correct).toBe(1);
    });
});

describe("ЕГЭ part 2", () => {
    const questions = buildExam(egeMathExam, 42);

    it("has one task for each number 13–19, drawn from the ЕГЭ types of that number", () => {
        expect(questions.map((q) => getTaskType(q.taskTypeId)?.exam)).toEqual(
            [13, 14, 15, 16, 17, 18, 19].map((number) => ({ id: "ege", number })),
        );
    });

    it("is checked entirely by value: no proof waits for self-checking", () => {
        const all: ExamAnswers = Object.fromEntries(questions.map((q) => [q.question.id, rightAnswer(q)]));
        expect(scoreExam(egeMathExam, questions, all)).toMatchObject({ correct: 7, total: 7, unanswered: 0, pending: 0 });
    });

    it("regenerates each question from its id", async () => {
        const { getQuestion } = await import("@/entities/content");
        for (const q of questions) expect(getQuestion(q.question.id)).toEqual(q.question);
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
