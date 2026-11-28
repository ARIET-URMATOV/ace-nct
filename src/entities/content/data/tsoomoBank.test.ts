import { describe, expect, it } from "vitest";
import { evaluate } from "@/shared/lib/expression";
import { isChoice } from "../model/types";
import { bankProblems, parseIntuition, tsoomoTaskTypes } from "./tsoomoBank";

/** Turns a bank answer like "$x = \dfrac{22}{15}$" or "105 км" into something the evaluator reads. */
const toExpression = (answer: string) =>
    answer
        .replace(/\$/g, "")
        .replace(/\\[dt]?frac\{([^}]*)\}\{([^}]*)\}/g, "($1)/($2)")
        .replace(/\\sqrt\{([^}]*)\}/g, "√($1)")
        .replace(/\\pi/g, "π")
        .replace(/\\cdot/g, "*")
        .replace(/\^\{([^}]*)\}/g, "^($1)")
        .replace(/\\%|%|°|\^\\circ/g, "")
        .replace(/^[a-zA-Z]\s*=\s*/, "")
        .replace(/\s*(км|кг|г|м|см|ч|часа|минут|мин|шагов)$/, "")
        .trim();

describe("ЦООМО bank", () => {
    it("has 72 tasks, each with a task type", () => {
        expect(bankProblems).toHaveLength(72);
        expect(tsoomoTaskTypes).toHaveLength(72);
        expect(new Set(tsoomoTaskTypes.map((t) => t.id)).size).toBe(72);
    });

    it("splits every intuition into its four parts", () => {
        for (const p of bankProblems) {
            const parts = parseIntuition(p.intuition);
            for (const [name, text] of Object.entries(parts)) expect(text, `${p.id} ${name}`).not.toBe("");
        }
    });

    it("has answer keys that agree with the bank's own answers", () => {
        const checked: string[] = [];
        tsoomoTaskTypes.forEach((type, i) => {
            const p = bankProblems[i];
            const q = type.original!;
            if (q.kind !== "fields" || q.fields.length !== 1) return;
            const value = evaluate(toExpression(p.answer));
            if (value === null) return; // free-text answers are checked by hand
            checked.push(p.id);
            expect(Math.abs(value - q.fields[0].value), `${p.id}: "${p.answer}"`).toBeLessThanOrEqual(q.fields[0].tolerance ?? 1e-6 * Math.max(1, Math.abs(value)));
        });
        // Most single-number answers must be cross-checked automatically.
        expect(checked.length).toBeGreaterThan(50);
    });

    it("has a valid correct option for every choice task", () => {
        for (const type of tsoomoTaskTypes) {
            const q = type.original!;
            if (isChoice(q)) expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
        }
    });
});

describe("ЦООМО bank in Kyrgyz", () => {
    /** Numbers, variables and LaTeX commands inside all formulas: word order may split formulas differently. */
    const formulas = (text: string) =>
        (text.match(/\$[^$]+\$/g) ?? []).join(" ").match(/\\[a-zA-Z]+|\d+(?:\{,\}\d+)?|[a-zA-Z]/g)?.sort() ?? [];

    it("has a Kyrgyz statement and all four intuition parts for every task", () => {
        for (const type of tsoomoTaskTypes) {
            const q = type.original!;
            expect(q.prompt.ky, `${type.id} statement`).toBeTruthy();
            expect(q.solution.ky, `${type.id} solution`).toBeTruthy();
            for (const part of ["essence", "focus", "attention"] as const) expect(q.intuition![part].ky, `${type.id} ${part}`).toBeTruthy();
            expect(type.title.ky, `${type.id} topic`).toBeTruthy();
        }
    });

    it("keeps the math of the statement and the solution unchanged", () => {
        for (const type of tsoomoTaskTypes) {
            const q = type.original!;
            expect(formulas(q.prompt.ky!), `${type.id} statement formulas`).toEqual(formulas(q.prompt.ru));
            expect(formulas(q.solution.ky!), `${type.id} solution formulas`).toEqual(formulas(q.solution.ru));
        }
    });
});
