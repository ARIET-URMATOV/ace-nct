import { describe, expect, it } from "vitest";
import type { Question } from "../../model/types";
import { checkGenerated, fieldValues, numbers, SEEDS } from "./testkit";
import { y2023a } from "./y2023a";

const gen = (id: string) => y2023a[id](id);
const ru = (q: Question) => q.prompt.ru;
const each = (n: string, check: (q: Question) => void, seeds = SEEDS) => {
    const generate = gen(`tsoomo-2023-d1-${n}`);
    for (const seed of seeds) check(generate(seed));
};

describe("ЦООМО 2023–2024, №1–12: generators", () => {
    for (const id of Object.keys(y2023a)) it(`${id} is deterministic, bilingual and renders`, () => checkGenerated(gen(id)));
});

describe("ЦООМО 2023–2024, №1–12: answers, checked independently from the task text", () => {
    it("№1 hidden integrality: try every box size", () => {
        each("01", (q) => {
            const [limit, p] = numbers(ru(q));
            const t = /столько же/.test(ru(q)) ? 1 : /вдвое/.test(ru(q)) ? 2 : /втрое/.test(ru(q)) ? 3 : 4;
            const sizes = [];
            for (let N = 1; N < limit; N++) if (N % (t + 1) === 0 && Number.isInteger((N * p) / 100)) sizes.push(N);
            expect(sizes).toHaveLength(1);
            expect(fieldValues(q)[0]).toBe(sizes[0] - (sizes[0] * p) / 100);
        });
    });

    it("№2 Vieta: solve the equation and halve the product of the roots", () => {
        each("02", (q) => {
            const [, s, p] = numbers(ru(q)); // x^2 − s·x + p
            const D = Math.sqrt(s * s - 4 * p);
            const [x1, x2] = [(s - D) / 2, (s + D) / 2];
            expect(x1).toBeGreaterThan(0);
            expect(fieldValues(q)[0]).toBeCloseTo((x1 * x2) / 2, 9);
        });
    });

    it("№3 biquadratic inequality: test every integer", () => {
        each("03", (q) => {
            const [, B, , C] = numbers(ru(q)); // x^4 − B·x^2 + C
            let product = 1;
            for (let x = -20; x <= 20; x++) if (x ** 4 - B * x * x + C <= 0) product *= x;
            expect(fieldValues(q)[0]).toBe(product);
        });
    });

    it("№4 weights: try every lightest weight", () => {
        each("04", (q) => {
            const [n, d, p] = numbers(ru(q));
            const found = [];
            for (let a = 1; a <= 2000; a++) {
                const total = n * a + (n * (n - 1) * d) / 2;
                if (Math.abs(a + (n - 1) * d - (p / 100) * total) < 1e-9) found.push(a);
            }
            expect(found).toEqual([fieldValues(q)[0]]);
        });
    });

    it("№5 circular track: simulate the runners", () => {
        each("05", (q) => {
            const C = numbers(ru(q))[0];
            const times = [...ru(q).matchAll(/(\d{1,2}):(\d{2})/g)].map((m) => Number(m[1]) * 60 + Number(m[2]));
            const [t1, t2, t3] = times;
            const relative = C / (t2 - t1); // metres per minute gained
            const gap = (relative * (t3 - t1)) % C;
            expect(fieldValues(q)[0]).toBeCloseTo(Math.min(gap, C - gap), 9);
        });
    });

    it("№6 n^n between powers: compare n·ln n for every n", () => {
        each("06", (q) => {
            const [, low, c, high] = ru(q).match(/2\^\{(\d+)\} < n\^n < (\d+)\^\{(\d+)\}/)!.map(Number);
            const ok = [];
            for (let n = 1; n <= 200; n++) { const v = n * Math.log(n); if (v > low * Math.log(2) && v < high * Math.log(c)) ok.push(n); }
            expect(fieldValues(q)).toEqual([Math.min(...ok), Math.max(...ok)]);
        });
    });

    it("№7 circle: distance from P to the axis point", () => {
        each("07", (q) => {
            const [px, py] = ru(q).match(/P\((-?\d+); (-?\d+)\)/)!.slice(1).map(Number);
            const r = Math.hypot(px, py);
            const kx = /положительную/.test(ru(q)) ? r : -r;
            expect(fieldValues(q)[0]).toBeCloseTo(Math.hypot(kx - px, py), 9);
        });
    });

    it("№8 cards: greedy best split", () => {
        each("08", (q) => {
            const [M, , , e, f] = numbers(ru(q)); // M cards, from 1 to M, first cards e and f
            const rest = Array.from({ length: M }, (_, i) => i + 1).filter((x) => x !== e && x !== f).sort((a, b) => b - a);
            const first = [e, ...rest.slice(0, M / 2 - 1)];
            const second = [f, ...rest.slice(M / 2 - 1)];
            const sum = (xs: number[]) => xs.reduce((s, x) => s + x, 0);
            expect(fieldValues(q)[0]).toBe(sum(first) - sum(second));
        });
    });

    it("№9 function argument: solve for x and evaluate", () => {
        each("09", (q) => {
            const lin = (t: string) => { const m = t.match(/^(-?\d*)x ([+-]) (\d+)$/)!; return [m[1] === "" ? 1 : m[1] === "-" ? -1 : Number(m[1]), (m[2] === "+" ? 1 : -1) * Number(m[3])]; };
            const [, inner, outer, k] = ru(q).match(/f\(([^)]+)\) = ([^$]+)\$, найдите \$f\((-?\d+)\)/)!;
            const [a, b] = lin(inner), [c, d] = lin(outer.trim());
            const x = (Number(k) - b) / a;
            expect(fieldValues(q)[0]).toBeCloseTo(c * x + d, 9);
        });
    });

    it("№10 parallel lines: equal slopes, different intercepts only for the answer", () => {
        each("10", (q) => {
            const [, m, p, q2] = ru(q).match(/\(a\^2 - (\d+)\)x(?: ([+-] \d+))?\$ и \$y = x \+ a(?: ([+-] \d+))?\$/)!;
            const P = p ? Number(p.replace(" ", "")) : 0, Q = q2 ? Number(q2.replace(" ", "")) : 0;
            const answers = [];
            for (let a = -10; a <= 10; a++) if (a * a - Number(m) === 1 && P !== a + Q) answers.push(a);
            expect(answers).toEqual([fieldValues(q)[0]]);
        });
    });

    it("№11 parallelogram: recover the sides from area and diagonal", () => {
        each("11", (q) => {
            const [S, d, sin] = numbers(ru(q)).filter((x) => x !== 2);
            const cos = Math.sqrt(1 - sin * sin);
            const ab = S / sin;
            const sum = Math.sqrt(d * d + 2 * ab * cos + 2 * ab);
            expect(fieldValues(q)[0]).toBeCloseTo(2 * sum, 9);
        });
    });

    it("№12 logarithms: evaluate numerically", () => {
        each("12", (q) => {
            const base = Number(ru(q).match(/\\log_(\d)/)![1]);
            const [, k, den] = ru(q).match(/\\dfrac\{(\d*)\\pi\}\{(\d+)\}/)!;
            const x = ((k === "" ? 1 : Number(k)) * Math.PI) / Number(den);
            expect(fieldValues(q)[0]).toBeCloseTo(Math.log(Math.sin(x) * Math.cos(x)) / Math.log(base), 9);
        });
    });
});
