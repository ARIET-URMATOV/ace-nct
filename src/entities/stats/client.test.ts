import { describe, expect, it } from "vitest";
import { getQuestion, getTaskTypes } from "@/entities/content";
import type { Attempt } from "@/entities/progress/model/types";
import { toReport } from "./client";

const attempt = (questionId: string, patch: Partial<Attempt> = {}): Attempt =>
    ({ questionId, skillId: "s", correct: true, confident: true, hintsUsed: 0, at: 1, ...patch });

describe("toReport", () => {
    it("reports a first unaided try at a generated or bank task under its task type", () => {
        expect(toReport(attempt("gen:oge21-river:5"), [], getQuestion)).toEqual({ taskTypeId: "oge21-river", correct: true });
        expect(toReport(attempt("gen:ort-mean-table:9", { correct: false, source: "exam" }), [], getQuestion))
            .toEqual({ taskTypeId: "ort-mean-table", correct: false });
        const withBank = getTaskTypes("math").find((t) => t.original && t.original.kind !== "proof")!;
        expect(toReport(attempt(withBank.original!.id), [], getQuestion)).toEqual({ taskTypeId: withBank.id, correct: true });
    });

    it("skips retries of the same variant, answers with hints and entrance-test answers", () => {
        const first = attempt("gen:oge21-river:5", { correct: false });
        expect(toReport(attempt("gen:oge21-river:5"), [first], getQuestion)).toBeNull();
        expect(toReport(attempt("gen:oge21-river:6"), [first], getQuestion)).not.toBeNull();
        expect(toReport(attempt("gen:oge21-river:5", { hintsUsed: 1 }), [], getQuestion)).toBeNull();
        expect(toReport(attempt("gen:oge21-river:5", { source: "diagnostic" }), [], getQuestion)).toBeNull();
    });

    it("skips questions left unanswered in a mock exam", () => {
        expect(toReport(attempt("gen:ort-mean-table:9", { source: "exam", correct: false, confident: false }), [], getQuestion)).toBeNull();
    });

    it("skips course questions, unknown ids and self-checked proofs", () => {
        expect(toReport(attempt("fractions-1"), [], getQuestion)).toBeNull();
        expect(toReport(attempt("gen:no-such-type:1"), [], getQuestion)).toBeNull();
        expect(getQuestion("gen:oge24-equal-angles:3")?.kind).toBe("proof");
        expect(toReport(attempt("gen:oge24-equal-angles:3"), [], getQuestion)).toBeNull();
    });
});
