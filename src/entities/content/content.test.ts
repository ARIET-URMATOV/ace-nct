import { describe, expect, it } from "vitest";
import { mathQuestions, mathSkills } from "./data/math";
import { getQuestion, getQuestionsForSkill, questionExists } from "./index";

const skills = mathSkills;
const questions = mathQuestions;
const skillIds = new Set(skills.map((s) => s.id));

describe("content integrity", () => {
    it("has unique question ids", () => {
        expect(new Set(questions.map((q) => q.id)).size).toBe(questions.length);
    });

    it("links every question to an existing skill and a real correct option", () => {
        for (const q of questions) {
            expect(skillIds, q.id).toContain(q.skillId);
            expect(q.options.map((o) => o.id), q.id).toContain(q.correctOptionId);
        }
    });

    it("explains every wrong option", () => {
        for (const q of questions) {
            for (const o of q.options) {
                if (o.id !== q.correctOptionId) expect(o.explanation, `${q.id}/${o.id}`).toBeDefined();
            }
        }
    });

    it("gives every question at least one hint", () => {
        for (const q of questions) expect(q.hints.length, q.id).toBeGreaterThan(0);
    });

    it("has a prerequisite graph without unknown skills or cycles", () => {
        const byId = new Map(skills.map((s) => [s.id, s]));
        const visit = (id: string, path: string[]) => {
            expect(path, `cycle: ${[...path, id].join(" → ")}`).not.toContain(id);
            const skill = byId.get(id);
            expect(skill, `unknown skill ${id}`).toBeDefined();
            for (const p of skill!.prerequisites) visit(p, [...path, id]);
        };
        for (const s of skills) visit(s.id, []);
    });

    it("has questions for every skill", () => {
        for (const s of skills) expect(questions.some((q) => q.skillId === s.id), s.id).toBe(true);
    });
});

describe("questionExists", () => {
    it("agrees with getQuestion without generating anything", () => {
        const staticId = getQuestionsForSkill("fractions")[0].id;
        for (const id of [staticId, "bank:tsoomo-2025-d1-01", "gen:oge21-river:42", "gen:ort-mean-table:0"]) {
            expect(questionExists(id)).toBe(true);
            expect(getQuestion(id)).toBeDefined();
        }
        for (const id of ["nope", "bank:nope", "gen:nope:1", "gen:oge21-river:-1", "gen:oge21-river:1.5", "gen:oge21-river:01", "gen:oge21-river:99999999999", "gen:oge21-river:1:2", "gen:oge21-river:"]) {
            expect(questionExists(id)).toBe(false);
        }
    });
});
