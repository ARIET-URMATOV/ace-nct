import katex from "katex";
import { expect } from "vitest";
import { isChoice, type Localized, type Question } from "../../model/types";

export const SEEDS = Array.from({ length: 300 }, (_, i) => i * 7919 + 13);

const texts = (q: Question): [string, Localized][] => {
    const list: [string, Localized][] = [["prompt", q.prompt], ["solution", q.solution]];
    if (q.intuition) list.push(["essence", q.intuition.essence], ["focus", q.intuition.focus], ["attention", q.intuition.attention]);
    if (isChoice(q)) q.options.forEach((o, i) => { list.push([`option ${i}`, o.text]); if (o.explanation) list.push([`explanation ${i}`, o.explanation]); });
    return list;
};

/** Every generated task: deterministic, bilingual, no broken values, every formula renders. */
export const checkGenerated = (generate: (seed: number) => Question) => {
    for (const seed of SEEDS) {
        const q = generate(seed);
        expect(JSON.stringify(generate(seed)), `seed ${seed} deterministic`).toBe(JSON.stringify(q));
        for (const [name, text] of texts(q)) {
            for (const lang of ["ru", "ky"] as const) {
                const value = text[lang];
                expect(value, `seed ${seed} ${name}.${lang} present`).toBeTruthy();
                expect(value, `seed ${seed} ${name}.${lang}`).not.toMatch(/undefined|NaN|Infinity|\[object/);
                const formulas = value!.match(/\$[^$]+\$/g) ?? [];
                expect((value!.match(/\$/g) ?? []).length % 2, `seed ${seed} ${name}.${lang} balanced $`).toBe(0);
                for (const f of formulas) {
                    expect(() => katex.renderToString(f.slice(1, -1), { throwOnError: true, strict: "ignore" }), `seed ${seed} ${name}.${lang}: ${f}`).not.toThrow();
                }
            }
        }
        if (q.kind === "fields") q.fields.forEach((f) => expect(Number.isFinite(f.value), `seed ${seed} field`).toBe(true));
        if (isChoice(q)) expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
    }
};

/** All numbers in a text, in order (handles "−", decimal comma and LaTeX {,}). */
export const numbers = (text: string) =>
    (text.replace(/\{,\}/g, ",").match(/[−-]?\d+(?:[.,]\d+)?/g) ?? []).map((s) => Number(s.replace("−", "-").replace(",", ".")));

export const fieldValues = (q: Question) => (q.kind === "fields" ? q.fields.map((f) => f.value) : []);
