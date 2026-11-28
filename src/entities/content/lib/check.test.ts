import { describe, expect, it } from "vitest";
import type { Question } from "../model/types";
import { checkAnswer } from "./check";

const base = { id: "q", skillId: "s", difficulty: 2 as const, prompt: { ru: "" }, hints: [], solution: { ru: "" } };

describe("checkAnswer", () => {
    it("checks labelled fields by value and recognises a known mistake", () => {
        const q: Question = {
            ...base, kind: "fields",
            fields: [{ value: 3 }, { value: 4 }],
            mistakes: [{ values: [4, 3], explanation: { ru: "перепутаны" } }],
        };
        expect(checkAnswer(q, { kind: "fields", inputs: ["3", "4"] })).toEqual({ status: "correct" });
        expect(checkAnswer(q, { kind: "fields", inputs: ["4", "3"] })).toEqual({ status: "wrong", explanation: { ru: "перепутаны" } });
        expect(checkAnswer(q, { kind: "fields", inputs: ["3", "x"] })).toEqual({ status: "unreadable" });
    });

    it("accepts exact equivalent forms and respects tolerance", () => {
        const exact: Question = { ...base, kind: "fields", fields: [{ value: Math.sqrt(208) }], mistakes: [] };
        expect(checkAnswer(exact, { kind: "fields", inputs: ["4√13"] }).status).toBe("correct");
        expect(checkAnswer(exact, { kind: "fields", inputs: ["14,42"] }).status).toBe("wrong");
        const approx: Question = { ...base, kind: "fields", fields: [{ value: 100 / 3, tolerance: 0.05 }], mistakes: [] };
        expect(checkAnswer(approx, { kind: "fields", inputs: ["33,3"] }).status).toBe("correct");
        expect(checkAnswer(approx, { kind: "fields", inputs: ["33 1/3"] }).status).toBe("correct");
    });

    it("checks sets in any order, including the empty set", () => {
        const q: Question = { ...base, kind: "set", values: [-2, 2], answerFormat: { ru: "" }, mistakes: [{ values: [2], explanation: { ru: "потерян корень" } }] };
        expect(checkAnswer(q, { kind: "set", input: "2; −2" }).status).toBe("correct");
        expect(checkAnswer(q, { kind: "set", input: "2" })).toEqual({ status: "wrong", explanation: { ru: "потерян корень" } });
        const none: Question = { ...q, values: [] };
        expect(checkAnswer(none, { kind: "set", input: "" }).status).toBe("correct");
    });

    it("trusts the student's own verdict on a proof", () => {
        const q: Question = { ...base, kind: "proof" };
        expect(checkAnswer(q, { kind: "proof", solved: true }).status).toBe("correct");
        expect(checkAnswer(q, { kind: "proof", solved: false }).status).toBe("wrong");
    });
});
