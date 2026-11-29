import { describe, expect, it } from "vitest";
import { isChoice, type ChoiceQuestion, type FieldsQuestion, type Localized, type SetQuestion } from "../model/types";
import { evaluate } from "@/shared/lib/expression";
import { createRng } from "./random";
import { nidanMathTasks } from "./nidanMath";
import { conditionCases, shodanMathTasks, type Relation } from "./shodanMath";
import { checkGenerated, SEEDS } from "./tsoomo/testkit";

const generator = (id: string) => [...shodanMathTasks, ...nidanMathTasks].find((t) => t.id === id)!.generate!;

/** Every Localized text in a question, found by walking its fields. */
const texts = (value: unknown): Localized[] => {
    if (Array.isArray(value)) return value.flatMap(texts);
    if (value && typeof value === "object") {
        if ("ru" in value && typeof value.ru === "string") return [value as Localized];
        return Object.values(value).flatMap(texts);
    }
    return [];
};

const relation = (a: number, b: number): Relation => (Math.abs(a - b) < 1e-9 ? "В" : a > b ? "А" : "Б");
const numbers = (s: string) => [...s.matchAll(/\d+(?:,\d+)?/g)].map((m) => Number(m[0].replace(",", ".")));

describe.each([...shodanMathTasks, ...nidanMathTasks].map((t) => [t.id, t] as const))("%s", (_, type) => {
    it("generates deterministic, bilingual, renderable tasks", () => checkGenerated(type.generate!));

    it("has a Kyrgyz version of every text with the same numbers", () => {
        const digits = (s: string) => (s.match(/\d+/g) ?? []).sort().join(" ");
        for (const seed of SEEDS) {
            for (const text of [type.title, ...texts(type.generate!(seed))]) {
                if (!/[А-Яа-яЁё]/.test(text.ru)) continue;
                expect(text.ky, `seed ${seed}: ${text.ru}`).toBeTruthy();
                expect(digits(text.ky!), `seed ${seed}: ${text.ru}`).toBe(digits(text.ru));
            }
        }
    });

    it("addresses the student formally", () => {
        const informal = /\b(Приведи|раздели|сравни|Сравни|Подставь|вычисли|Составь|упрости|определи|Проверь|Умножь|сложи|Перемножь|подставляй)\b/;
        for (const seed of SEEDS.slice(0, 20)) {
            for (const text of texts(type.generate!(seed))) expect(text.ru).not.toMatch(informal);
        }
    });

    it("has one correct option and explains every wrong one", () => {
        for (const seed of SEEDS) {
            const q = type.generate!(seed);
            if (!isChoice(q)) continue;
            expect(q.options.filter((o) => o.id === q.correctOptionId)).toHaveLength(1);
            expect(new Set(q.options.map((o) => o.text.ru)).size).toBe(q.options.length);
            for (const o of q.options) if (o.id !== q.correctOptionId) expect(o.explanation, `seed ${seed} option ${o.id}`).toBeTruthy();
        }
    });
});

describe("answers checked independently", () => {
    it("fraction vs decimal: compares the evaluated columns", () => {
        for (const seed of SEEDS) {
            const q = generator("ort-compare-fractions")(seed) as ChoiceQuestion;
            const [a, b] = [evaluate(q.columns!.a.ru)!, evaluate(q.columns!.b.ru)!];
            expect(q.correctOptionId, `seed ${seed}: ${q.columns!.a.ru} vs ${q.columns!.b.ru}`).toBe(relation(a, b));
        }
    });

    it("logarithms: compares log values computed from the columns", () => {
        const subscripts = "₀₁₂₃₄₅₆₇₈₉";
        const value = (s: string) => {
            const m = s.match(/^log([₀-₉]+) (\d+)$/)!;
            const base = Number([...m[1]].map((c) => subscripts.indexOf(c)).join(""));
            return Math.log(Number(m[2])) / Math.log(base);
        };
        for (const seed of SEEDS) {
            const q = generator("ort-compare-logarithms")(seed) as ChoiceQuestion;
            expect(q.correctOptionId, `seed ${seed}`).toBe(relation(value(q.columns!.a.ru), value(q.columns!.b.ru)));
        }
    });

    it("conditional comparisons: the answer matches random admissible values", () => {
        const rng = createRng(7);
        for (let k = 1; k <= 5; k++) {
            for (const c of conditionCases(k)) {
                const seen = new Set<Relation>();
                for (let i = 0; i < 400; i++) {
                    const v = c.sample(rng);
                    seen.add(relation(c.valueA(v), c.valueB(v)));
                }
                if (c.answer === "Г") expect(seen.size, `k=${k} ${c.a} vs ${c.b}`).toBeGreaterThan(1);
                else expect([...seen], `k=${k} ${c.a} vs ${c.b} (${c.condition.ru})`).toEqual([c.answer]);
            }
        }
    });

    it("mean from a table: the correct option is the closest to the weighted mean", () => {
        for (const seed of SEEDS) {
            const q = generator("ort-mean-table")(seed) as ChoiceQuestion;
            const rows = q.table!.rows.map(([score, count]) => [Number(score), Number(count)]);
            const mean = rows.reduce((s, [x, n]) => s + x * n, 0) / rows.reduce((s, [, n]) => s + n, 0);
            const distance = (o: ChoiceQuestion["options"][number]) => Math.abs(evaluate(o.text.ru)! - mean);
            const best = [...q.options].sort((x, y) => distance(x) - distance(y))[0];
            expect(q.correctOptionId, `seed ${seed}`).toBe(best.id);
        }
    });

    it("two percent changes: the correct option is (100 + p)(100 − q)/100", () => {
        for (const seed of SEEDS) {
            const q = generator("ort-percent-two-step")(seed) as ChoiceQuestion;
            const [p, minus] = numbers(q.prompt.ru);
            const right = q.options.find((o) => o.id === q.correctOptionId)!;
            expect(evaluate(right.text.ru.replace("%", "")), `seed ${seed}`).toBeCloseTo(((100 + p) * (100 - minus)) / 100);
        }
    });

    it("biquadratic equation: every root satisfies the equation, and there are no others", () => {
        const supers = "⁰¹²³⁴⁵⁶⁷⁸⁹";
        for (const seed of SEEDS) {
            const q = generator("oge20-biquadratic")(seed) as SetQuestion;
            // "x⁴ − 13x² + 36 = 0" → coefficients by power.
            const left = q.prompt.ru.replace(/^Решите уравнение /, "").replace(/ = 0\.$/, "").replace(/ /g, "").replace(/−/g, "-");
            const terms = left.match(/[+-]?[^+-]+/g)!;
            const coefficient = (power: number) =>
                terms.reduce((sum, term) => {
                    const m = term.match(/^([+-]?\d*)(x([⁰¹²³⁴⁵⁶⁷⁸⁹]*))?$/)!;
                    const p = m[2] ? (m[3] ? Number([...m[3]].map((c) => supers.indexOf(c)).join("")) : 1) : 0;
                    if (p !== power) return sum;
                    return sum + (m[1] === "" || m[1] === "+" ? 1 : m[1] === "-" ? -1 : Number(m[1]));
                }, 0);
            const f = (x: number) => [0, 1, 2, 3, 4].reduce((s, p) => s + coefficient(p) * x ** p, 0);
            for (const x of q.values) expect(f(x), `seed ${seed}: ${left} at ${x}`).toBeCloseTo(0);
            // Real roots of t² + bt + c with t = x² ≥ 0: count them independently.
            const [b, c] = [coefficient(2), coefficient(0)];
            const d = b * b - 4 * c;
            const ts = d < 0 ? [] : [(-b - Math.sqrt(d)) / 2, (-b + Math.sqrt(d)) / 2].filter((t) => t > 0);
            expect(q.values.length, `seed ${seed}`).toBe(2 * new Set(ts).size);
        }
    });

    it("river boat: the speed gives the stated time difference", () => {
        for (const seed of SEEDS) {
            const q = generator("oge21-river")(seed) as FieldsQuestion;
            const [s, dt, c] = numbers(q.prompt.ru);
            const v = q.fields[0].value;
            expect(s / (v - c) - s / (v + c), `seed ${seed}`).toBeCloseTo(dt);
        }
    });
});

describe("formatting", () => {
    it("never writes a coefficient of 1 before x", () => {
        for (let k = 1; k <= 5; k++) {
            for (const c of conditionCases(k)) {
                for (const text of [c.a, c.b, c.condition.ru, c.why.ru, c.why.ky!]) expect(text).not.toMatch(/(^|[^\d,])1x/);
            }
        }
    });
});

describe("explanations of wrong comparison answers", () => {
    it("never call the comparison reversed when the quantities are equal", () => {
        for (const type of shodanMathTasks.filter((t) => t.category === "comparison")) {
            for (const seed of SEEDS) {
                const q = type.generate!(seed) as ChoiceQuestion;
                if (q.correctOptionId !== "В") continue;
                for (const o of q.options) expect(o.explanation?.ru ?? "", `${type.id} seed ${seed} option ${o.id}`).not.toMatch(/обратную сторону/);
            }
        }
    });
});
