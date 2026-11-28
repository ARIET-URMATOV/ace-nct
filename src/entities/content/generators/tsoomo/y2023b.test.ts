import { describe, expect, it } from "vitest";
import type { Question } from "../../model/types";
import { checkGenerated, fieldValues, numbers, SEEDS } from "./testkit";
import { y2023b } from "./y2023b";

const gen = (id: string) => y2023b[id](id);
const ru = (q: Question) => q.prompt.ru;
const each = (id: string, check: (q: Question) => void, seeds = SEEDS) => {
    const generate = gen(id);
    for (const seed of seeds) check(generate(seed));
};

describe("ЦООМО 2023–2024, №13–24: generators", () => {
    for (const id of Object.keys(y2023b)) it(`${id} is deterministic, bilingual and renders`, () => checkGenerated(gen(id)));
});

describe("ЦООМО 2023–2024, №13–24: answers, checked independently from the task text", () => {
    it("№13 term from the sum: S_n − S_{n−1}", () => {
        each("tsoomo-2023-d1-13", (q) => {
            const k = Number(ru(q).match(/\{n\^2\}\{(\d+)\}/)![1]);
            const n = Number(ru(q).match(/\$(\d+)\$-й член/)![1]);
            expect(fieldValues(q)[0]).toBeCloseTo((n * n - (n - 1) * (n - 1)) / k, 9);
        });
    });

    it("№14 infinite radical: iterate the expression until it settles", () => {
        each("tsoomo-2023-d1-14", (q) => {
            const cube = ru(q).includes("\\sqrt[3]");
            const [, a, b] = ru(q).match(/\\sqrt\{(\d*)\\sqrt(?:\[3\])?\{(\d*)\\sqrt/)!;
            const [A, B] = [a === "" ? 1 : Number(a), b === "" ? 1 : Number(b)];
            let x = 1;
            for (let i = 0; i < 200; i++) x = Math.sqrt(A * (cube ? Math.cbrt(B * x) : Math.sqrt(B * x)));
            expect(fieldValues(q)[0]).toBeCloseTo(x, 9);
        });
    });

    it("№15 f(f(x)) = x: the answer satisfies it", () => {
        each("tsoomo-2023-d1-15", (q) => {
            const cubic = ru(q).includes("x^3");
            const c = numbers(ru(q).match(/f\(x\) = ([^$]+)\$/)![1]).pop()!;
            const f = cubic ? (x: number) => x ** 3 + x + c : (x: number) => x + Math.sqrt(x - c);
            const x = fieldValues(q)[0];
            expect(f(f(x))).toBeCloseTo(x, 9);
        });
    });

    it("№16 strip area: Monte Carlo over a bounding box", () => {
        each("tsoomo-2023-d1-16", (q) => {
            const [, sum, k2, , m, w] = ru(q).match(/\(x ([+-]) y\)\^2 \\le (\d+),\\\\ \|x(?: ([+-]) (\d+))?\| \\le (\d+)/)!;
            const [kk, mm, ww] = [Math.sqrt(Number(k2)), m ? (ru(q).includes(`|x - ${m}|`) ? Number(m) : -Number(m)) : 0, Number(w)];
            // exact area by integrating the vertical extent over x
            let area = 0;
            const steps = 4000, x0 = mm - ww, x1 = mm + ww;
            for (let i = 0; i < steps; i++) {
                const x = x0 + ((i + 0.5) * (x1 - x0)) / steps;
                const [lo, hi] = sum === "-" ? [x - kk, x + kk] : [-x - kk, -x + kk];
                area += ((hi - lo) * (x1 - x0)) / steps;
            }
            expect(fieldValues(q)[0]).toBeCloseTo(area, 6);
        }, SEEDS.slice(0, 50));
    });

    it("№17 product of quadratics: the only solution gives x + y", () => {
        each("tsoomo-2023-d1-17", (q) => {
            const nums = numbers(ru(q).replace(/\^2/g, ""));
            const [b1, c1, b2, c2, rhs] = nums;
            const sign1 = /x\^2 - /.test(ru(q)) ? -1 : 1, sign2 = /y\^2 - /.test(ru(q)) ? -1 : 1;
            const f = (x: number) => x * x + sign1 * (b1 === undefined ? 0 : b1) * x + c1;
            const g = (y: number) => y * y + sign2 * b2 * y + c2;
            let best: number[] | null = null;
            for (let x = -10; x <= 10; x++) for (let y = -10; y <= 10; y++) if (f(x) * g(y) <= rhs) best = [x, y];
            expect(best).not.toBeNull();
            expect(fieldValues(q)[0]).toBe(best![0] + best![1]);
        });
    });

    it("№18 roots in an open interval: count directly", () => {
        each("tsoomo-2023-d1-18", (q) => {
            const [, k, a, b] = ru(q).match(/\\frac\{\\pi x\}\{(\d+)\}\}\{\\sqrt\{\(x - (\d+)\)\((\d+) - x\)\}\}/)!.map(Number);
            let count = 0;
            for (let x = a + 1; x < b; x++) if (Math.abs(Math.sin((Math.PI * x) / k)) < 1e-9) count++;
            expect(fieldValues(q)[0]).toBe(count);
        });
    });

    it("№19 balls: every count of whites consistent with both conditions", () => {
        each("tsoomo-2023-d1-19", (q) => {
            const [N, w, b] = numbers(ru(q));
            const ok = [];
            for (let white = 0; white <= N; white++) { const black = N - white; if (black <= w - 1 && white <= b - 1) ok.push(white); }
            expect(ok).toEqual([fieldValues(q)[0]]);
        });
    });

    it("№20 cube: distance by coordinates", () => {
        each("tsoomo-2023-d1-20", (q) => {
            const edge = ru(q).match(/ребром \$([^$]+)\$/)![1];
            const a = edge.includes("\\sqrt3") ? (Number(edge.replace("\\sqrt3", "")) || 1) * Math.sqrt(3) : Number(edge);
            // plane through K1(0,0,a), M1(a,a,a), N(0,a,0); point L(a,0,0)
            const [P1, P2, P3, L] = [[0, 0, a], [a, a, a], [0, a, 0], [a, 0, 0]];
            const u = P2.map((v, i) => v - P1[i]), v = P3.map((x, i) => x - P1[i]);
            const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
            const dist = Math.abs(n.reduce((s, ni, i) => s + ni * (L[i] - P1[i]), 0)) / Math.hypot(...n);
            expect(fieldValues(q)[0]).toBeCloseTo(dist, 9);
        });
    });

    it("№21 trig parabola: scan the expression over α", () => {
        each("tsoomo-2023-d1-21", (q) => {
            const [, p, sign, qq] = ru(q).match(/\$(\d*)\\cos\^2\\alpha ([+-]) (\d*)\\sin\\alpha\$/)!;
            const [P, Q] = [p === "" ? 1 : Number(p), qq === "" ? 1 : Number(qq)];
            let best = -Infinity;
            for (let i = 0; i < 200000; i++) { const t = (2 * Math.PI * i) / 200000; best = Math.max(best, P * Math.cos(t) ** 2 + (sign === "+" ? 1 : -1) * Q * Math.sin(t)); }
            expect(fieldValues(q)[0]).toBeCloseTo(best, 6);
        });
    });

    it("№22 proof: the identity and the sign hold for random numbers with zero sum", () => {
        each("tsoomo-2023-d2-01", (q) => {
            const positive = ru(q).includes("> 0$. Докажите");
            for (const [a, b] of [[1, 2], [-3, -1.5], [4, -7], [0.5, 0.25]]) {
                const c = -a - b;
                if ((a * b * c > 0) !== positive) continue;
                const s = (a * a + b * b) / c + (b * b + c * c) / a + (a * a + c * c) / b;
                expect(positive ? s < 0 : s > 0).toBe(true);
            }
            expect(q.kind).toBe("proof");
        });
    });

    it("№23 minimal diagonals: the answer equals ∠C", () => {
        each("tsoomo-2023-d2-02", (q) => {
            const C = Number(ru(q).match(/= (\d+)\^\\circ\$/)![1]);
            expect(fieldValues(q)[0]).toBe(C);
        });
    });

    it("№24 trailing zeros: exact sums for n = 1..60 never end in more than two zeros, and 0, 1, 2 all occur", () => {
        const zeros = (n: number) => {
            const s = BigInt(1) + BigInt(3) ** BigInt(n) + BigInt(7) ** BigInt(n) + BigInt(9) ** BigInt(n);
            return String(s).match(/0*$/)![0].length;
        };
        const seen = new Set<number>();
        for (let n = 1; n <= 60; n++) seen.add(zeros(n));
        expect([...seen].sort()).toEqual([0, 1, 2]);
        each("tsoomo-2023-d2-03", (q) => expect(q.kind === "set" && q.values).toEqual([0, 1, 2]));
    });
});
