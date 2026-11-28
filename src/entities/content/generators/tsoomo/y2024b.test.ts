import { describe, expect, it } from "vitest";
import type { Question } from "../../model/types";
import { checkGenerated, fieldValues, numbers, SEEDS } from "./testkit";
import { y2024b } from "./y2024b";

const gen = (id: string) => y2024b[id](id);
const ru = (q: Question) => q.prompt.ru;
const each = (id: string, check: (q: Question) => void, seeds = SEEDS) => {
    const generate = gen(id);
    for (const seed of seeds) check(generate(seed));
};
const deg = Math.PI / 180;

describe("ЦООМО 2024–2025, №13–24: generators", () => {
    for (const id of Object.keys(y2024b)) it(`${id} is deterministic, bilingual and renders`, () => checkGenerated(gen(id)));
});

describe("ЦООМО 2024–2025, №13–24: answers, checked independently from the task text", () => {
    it("№13 prism: search n, then count what is asked", () => {
        each("tsoomo-2024-d1-13", (q) => {
            const m = /равно числу/.test(ru(q)) ? 1 : numbers(ru(q))[0];
            const n = [...Array(40).keys()].find((k) => k > 3 && (k * (k - 3)) / 2 === m * k)!;
            const expected = /вершин/.test(ru(q)) ? 2 * n : /рёбер/.test(ru(q)) ? 3 * n : n + 2;
            expect(fieldValues(q)[0]).toBe(expected);
        });
    });

    it("№14 time zones: sum the flights from the text; the zone difference cancels", () => {
        each("tsoomo-2024-d1-14", (q) => {
            const times = [...ru(q).matchAll(/(\d{1,2}):(\d{2})/g)].map((m) => Number(m[1]) * 60 + Number(m[2]));
            const [t1, arr1, dep2, arr2, arr3raw] = times;
            const [, wh, wm = 0] = ru(q).match(/Через (\d+) ч(?: (\d+) мин)?/)!.map((x) => (x === undefined ? 0 : Number(x)));
            const arr3 = arr3raw + (/4 марта/.test(ru(q)) ? 1440 : 0);
            const dep3 = arr2 + wh * 60 + wm;
            // with any zone difference d: (arr1 + d − t1) + (arr2 − dep2) + (arr3 − (dep3 + d))
            const total = arr1 - t1 + (arr2 - dep2) + (arr3 - dep3);
            expect(fieldValues(q)).toEqual([Math.floor(total / 60), total % 60]);
        });
    });

    it("№15 trig domain: every root of the numerator breaks the denominator", () => {
        each("tsoomo-2024-d1-15", (q) => {
            const [a, b] = [...ru(q).matchAll(/(-?\d+)\\pi/g)].map((m) => Number(m[1]));
            const numFn = /\\sin x - 1/.test(ru(q)) ? (x: number) => Math.sin(x) - 1 : /\\sin x \+ 1/.test(ru(q)) ? (x: number) => Math.sin(x) + 1 : /\\cos x - 1/.test(ru(q)) ? (x: number) => Math.cos(x) - 1 : (x: number) => Math.cos(x) + 1;
            const tg = /\\operatorname\{tg\}/.test(ru(q));
            // sin x ± 1 and cos x ± 1 vanish only at multiples of π/2: test those exact points.
            let roots = 0;
            for (let k = 2 * a; k <= 2 * b; k++) {
                const x = (k * Math.PI) / 2;
                if (Math.abs(numFn(x)) > 1e-12) continue;
                const [s, c] = [Math.round(Math.sin(x)), Math.round(Math.cos(x))];
                const defined = tg ? c !== 0 : s !== 0;
                const nonzero = tg ? s !== 0 : c !== 0;
                if (defined && nonzero) roots++;
            }
            expect(roots).toBe(fieldValues(q)[0]);
        });
    });

    it("№16 area ↔ perimeter: both conditions hold for the answer", () => {
        each("tsoomo-2024-d1-16", (q) => {
            const hex = /шестиугольника/.test(ru(q));
            const [perim, area] = hex ? [6, (3 * Math.sqrt(3)) / 2] : [3, Math.sqrt(3) / 4];
            const a = fieldValues(q)[0];
            const b = (a * a) / perim;
            expect(area * b * b).toBeCloseTo(4 * a, 6);
        });
    });

    it("№17 cos · root: find the roots numerically and add them", () => {
        each("tsoomo-2024-d1-17", (q) => {
            const [, A, B] = ru(q).match(/\\sqrt\{(\d+)(?: ([+-] \d*)x)? - x\^2\}/)!;
            const b = B === undefined ? 0 : Number(B.replace(" ", "").replace(/^([+-])$/, "$11"));
            const disc = Math.sqrt(b * b + 4 * Number(A));
            const [r1, r2] = [(b - disc) / 2, (b + disc) / 2];
            let sum = r1 + r2;
            for (let k = -10; k <= 10; k++) { const x = Math.PI / 2 + Math.PI * k; if (x > r1 && x < r2) sum += x; }
            expect(fieldValues(q)[0]).toBeCloseTo(sum, 9);
        });
    });

    it("№18 a sin x + b cos x + c: scan for the extreme value", () => {
        each("tsoomo-2024-d1-18", (q) => {
            const [, a, sign, b, c] = ru(q).match(/= (-?\d+)\\sin x ([+-]) (\d+)\\cos x(?: ([+-] \d+))?\$/)!;
            const f = (x: number) => Number(a) * Math.sin(x) + (sign === "+" ? 1 : -1) * Number(b) * Math.cos(x) + (c ? Number(c.replace(" ", "")) : 0);
            let best = /наибольшее/.test(ru(q)) ? -Infinity : Infinity;
            for (let i = 0; i < 100000; i++) { const v = f((2 * Math.PI * i) / 100000); best = /наибольшее/.test(ru(q)) ? Math.max(best, v) : Math.min(best, v); }
            expect(fieldValues(q)[0]).toBeCloseTo(best, 5);
        });
    });

    it("№19 telescoping: add the terms one by one", () => {
        each("tsoomo-2024-d1-19", (q) => {
            const dens = [...ru(q).matchAll(/\{(\d+)\\cdot(\d+)\}/g)].map((m) => [Number(m[1]), Number(m[2])]);
            const kText = ru(q).match(/\\dfrac\{([^}]+)\}/)![1];
            const k = kText.includes("^") ? Number(kText.split("^")[0]) ** 2 : Number(kText);
            const [s, d] = [dens[0][0], dens[0][1] - dens[0][0]];
            const last = dens[dens.length - 1][1];
            let sum = 0;
            for (let a = s; a + d <= last; a += d) sum += k / (a * (a + d));
            expect(fieldValues(q)[0]).toBeCloseTo(sum, 12);
        });
    });

    it("№20 quadrilateral: the fourth angle from the angle sum", () => {
        each("tsoomo-2024-d1-20", (q) => {
            const [alpha, beta] = [...ru(q).matchAll(/= (\d+)\^\\circ/g)].map((m) => Number(m[1]));
            const cosText = ru(q).match(/\\cos\\angle [A-Z]{3} = ([^$]+)\$/)![1];
            const cosM = cosText.includes("dfrac") ? Number(cosText.match(/\{(\d+)\}\{(\d+)\}/)![1]) / Number(cosText.match(/\{(\d+)\}\{(\d+)\}/)![2]) : Number(cosText.replace("{,}", "."));
            const M = Math.acos(cosM) / deg;
            const N = 360 - alpha - beta - M;
            expect(N).toBeGreaterThan(0);
            expect(N).toBeLessThan(180);
            expect(fieldValues(q)[0]).toBeCloseTo(Math.cos(N * deg), 9);
        });
    });

    it("№21 coordinates: shoelace formula", () => {
        each("tsoomo-2024-d1-21", (q) => {
            const point = (name: string) => {
                const [, x, y] = ru(q).match(new RegExp(`${name}\\(([^;]+); ([^)]+)\\)`))!;
                const val = (t: string) => t.trim().split(/ \+ /).reduce((s, part) => s + (part.includes("\\sqrt3") ? Number(part.replace("\\sqrt3", "") || 1) * Math.sqrt(3) : Number(part)), 0);
                return [val(x), val(y)];
            };
            const [A, B, C] = ["A", "B", "C"].map(point);
            const area = Math.abs((B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1])) / 2;
            expect(fieldValues(q)[0]).toBeCloseTo(area, 9);
        });
    });

    it("№22 divisibility sequence: generate and add every term", () => {
        each("tsoomo-2024-d2-01", (q) => {
            const [N, a, b, c] = numbers(ru(q)).filter((x, i) => i !== 1 || true);
            let sum = 0;
            for (let n = 1; n <= N; n++) {
                if (n % b === 0 && n % c === 0) sum += a;
                else if (n % a === 0 && n % c === 0) sum += b;
                else if (n % a === 0 && n % b === 0) sum += c;
            }
            expect(fieldValues(q)[0]).toBe(sum);
        });
    });

    it("№23 equal chords: measure XY : YP on a unit circle", () => {
        const intersect = (p1: number[], p2: number[], p3: number[], p4: number[]) => {
            const d = (p1[0] - p2[0]) * (p3[1] - p4[1]) - (p1[1] - p2[1]) * (p3[0] - p4[0]);
            const t = ((p1[0] - p3[0]) * (p3[1] - p4[1]) - (p1[1] - p3[1]) * (p3[0] - p4[0])) / d;
            return [p1[0] + t * (p2[0] - p1[0]), p1[1] + t * (p2[1] - p1[1])];
        };
        for (const alpha of [20, 30, 40, 50]) {
            const at = (a: number) => [Math.cos(a * deg), Math.sin(a * deg)];
            const [K, S, Lp, M, P] = [at(180), at(0), at(180 + alpha), at(180 - alpha), at(180 - 2 * alpha)];
            const X = intersect(Lp, P, K, S), Y = intersect(Lp, P, M, S);
            expect(Math.hypot(X[0] - Y[0], X[1] - Y[1]) / Math.hypot(Y[0] - P[0], Y[1] - P[1])).toBeCloseTo(1, 9);
        }
        each("tsoomo-2024-d2-02", (q) => expect(fieldValues(q)[0]).toBe(1));
    });

    it("№24 reciprocal roots: the roots of the two equations are reciprocal", () => {
        each("tsoomo-2024-d2-03", (q) => {
            const n = Number(ru(q).match(/x\^(\d) \+ 1 = ax\$/)![1]);
            const a = 3; // any a > 0 with two positive roots
            const roots = (f: (x: number) => number) => {
                const r: number[] = [];
                for (let i = 1; i < 200000; i++) { const x0 = i / 20000, x1 = (i + 1) / 20000; if (f(x0) * f(x1) < 0) r.push((x0 + x1) / 2); }
                return r;
            };
            const first = roots((x) => x ** n + 1 - a * x);
            const second = roots((x) => x ** n + 1 - a * x ** (n - 1));
            expect(first.length).toBe(2);
            const reciprocal = second.map((x) => 1 / x).sort((u, v) => u - v);
            reciprocal.forEach((x, i) => expect(x).toBeCloseTo(first[i], 2));
            expect(q.kind).toBe("proof");
        }, SEEDS.slice(0, 8));
    });
});
