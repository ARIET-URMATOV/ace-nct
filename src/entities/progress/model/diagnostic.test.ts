import { describe, expect, it } from "vitest";
import { buildDiagnostic, getDiagnosticResults, getNextDiagnosticQuestion, recommendStart } from "./diagnostic";
import { recordAttempt } from "./engine";
import { emptyProgress } from "./types";

// base → middle → top, plus an independent base skill "other"
const skills = [
    { id: "top", prerequisites: ["middle"], depth: 2 },
    { id: "base", prerequisites: [], depth: 0 },
    { id: "middle", prerequisites: ["base"], depth: 1 },
    { id: "other", prerequisites: [], depth: 0 },
];
const q = (skill: string, ...difficulties: number[]) => difficulties.map((d, i) => ({ id: `${skill}-${i}-d${d}`, difficulty: d }));
const plan = buildDiagnostic(skills, {
    base: q("base", 3, 1, 2),
    middle: q("middle", 1, 1),
    top: q("top", 2, 1),
    other: q("other", 1, 2),
});

describe("buildDiagnostic", () => {
    it("orders prerequisites first and picks the two easiest questions", () => {
        expect(plan.steps.map((s) => s.skillId)).toEqual(["base", "other", "middle", "top"]);
        expect(plan.steps[0].questionIds).toEqual(["base-1-d1", "base-2-d2"]);
    });
});

describe("diagnostic flow", () => {
    it("asks questions in order", () => {
        expect(getNextDiagnosticQuestion(plan, skills, {})).toEqual({ skillId: "base", questionId: "base-1-d1" });
        expect(getNextDiagnosticQuestion(plan, skills, { "base-1-d1": true })?.questionId).toBe("base-2-d2");
    });

    it("skips skills that rest on a gap and finishes early", () => {
        const answers = { "base-1-d1": false, "base-2-d2": false, "other-0-d1": true, "other-1-d2": true };
        expect(getNextDiagnosticQuestion(plan, skills, answers)).toBeNull();
        expect(getDiagnosticResults(plan, skills, answers)).toEqual({ base: "gap", other: "known", middle: "skipped", top: "skipped" });
    });

    it("keeps testing dependants of a partially known skill", () => {
        const answers = { "base-1-d1": true, "base-2-d2": false, "other-0-d1": true, "other-1-d2": true };
        expect(getNextDiagnosticQuestion(plan, skills, answers)?.skillId).toBe("middle");
    });
});

describe("recommendStart", () => {
    it("starts from the gap in the base", () => {
        expect(recommendStart(plan, skills, { base: "gap", other: "known", middle: "skipped", top: "skipped" })).toBe("base");
    });

    it("starts from the first unknown skill whose base is in place", () => {
        expect(recommendStart(plan, skills, { base: "known", other: "known", middle: "partial", top: "gap" })).toBe("middle");
    });

    it("returns null when everything is known", () => {
        expect(recommendStart(plan, skills, { base: "known", other: "known", middle: "known", top: "known" })).toBeNull();
    });
});

describe("diagnostic attempts", () => {
    it("count toward progress but never enter the mistakes notebook", () => {
        const state = recordAttempt(emptyProgress(), {
            questionId: "x", skillId: "s", correct: false, confident: false, hintsUsed: 0, at: 0, source: "diagnostic",
        });
        expect(state.attempts).toHaveLength(1);
        expect(state.reviews).toEqual({});
    });
});
