import { describe, expect, it } from "vitest";
import type { Question } from "../../model/types";
import { checkGenerated, fieldValues, numbers, SEEDS } from "./testkit";
import { y2025b } from "./y2025b";

const ids = Object.keys(y2025b);
const gen = (id: string) => y2025b[id](id);
const ru = (q: Question) => q.prompt.ru;
const each = (id: string, check: (q: Question) => void, seeds = SEEDS) => {
    const generate = gen(id);
    for (const seed of seeds) check(generate(seed));
};
const deg = Math.PI / 180;

describe("ЦООМО 2025–2026, №13–24: generators", () => {
    for (const id of ids) it(`${id} is deterministic, bilingual and renders`, () => checkGenerated(gen(id)));
});

describe("ЦООМО 2025–2026, №13–24: answers, checked independently from the task text", () => {
    it("№13 digit: build the digit string", () => {
        let s = "";
        for (let k = 1; s.length < 3000; k++) s += k;
        each("tsoomo-2025-d1-13", (q) => {
            const n = Number(ru(q).match(/\$(\d+)\$-м месте/)![1]);
            expect(fieldValues(q)[0]).toBe(Number(s[n - 1]));
        });
    });

    it("№14 share: count fruit in whole numbers until the share is right", () => {
        each("tsoomo-2025-d1-14", (q) => {
            const [p, qq] = numbers(ru(q));
            const N = p * (100 - qq) * 100;
            const apples = (p * N) / 100;
            let eaten = -1;
            for (let k = 0; k <= apples; k++) if (100 * (apples - k) === qq * (N - k)) eaten = k;
            expect(eaten).toBeGreaterThan(0);
            expect(fieldValues(q)[0]).toBeCloseTo((100 * eaten) / apples, 9);
        });
    });

    it("№15 square: intersect the two 15° rays and measure", () => {
        each("tsoomo-2025-d1-15", (q) => {
            const [s] = numbers(ru(q));
            // B(0, s) top left, C(s, s) top right, D(s, 0) bottom right
            const from = [0, s], dir1 = [Math.cos(-15 * deg), Math.sin(-15 * deg)];
            const at = [s, 0], dir2 = [Math.cos(120 * deg), Math.sin(120 * deg)];
            // from + u·dir1 = at + v·dir2
            const det = dir1[0] * -dir2[1] - dir1[1] * -dir2[0];
            const u = ((at[0] - from[0]) * -dir2[1] - (at[1] - from[1]) * -dir2[0]) / det;
            const T = [from[0] + u * dir1[0], from[1] + u * dir1[1]];
            expect(T[1]).toBeGreaterThan(s - T[0]); // inside triangle BCD (above the diagonal BD)
            expect(Math.hypot(T[0] - s, T[1])).toBeCloseTo(fieldValues(q)[0], 9);
        });
    });

    it("№16 exponential: x = 0 solves it and every other x gives less than 1", () => {
        each("tsoomo-2025-d1-16", (q) => {
            const [p, , qq, , , ] = numbers(ru(q));
            const f = (x: number) => p ** x + qq ** x - (p * p) ** x + (p * qq) ** x - (qq * qq) ** x;
            expect(f(fieldValues(q)[0])).toBeCloseTo(1, 12);
            for (let x = -4; x <= 4; x += 0.05) if (Math.abs(x) > 1e-6) expect(f(x)).toBeLessThan(1);
        });
    });

    it("№17 pigeonhole: a set one smaller avoids the sum, and the bound matches", () => {
        each("tsoomo-2025-d1-17", (q) => {
            const [, N, sum] = numbers(ru(q));
            const k = fieldValues(q)[0];
            const safe = Array.from({ length: Math.ceil(N / 2) }, (_, i) => i + 1);
            const hasPair = safe.some((a) => safe.some((b) => a < b && a + b === sum));
            expect(hasPair).toBe(false);
            expect(k).toBe(safe.length + 1);
        });
    });

    it("№18 nested roots: plug x = c^t back in", () => {
        each("tsoomo-2025-d1-18", (q) => {
            const cube = ru(q).includes("\\sqrt[3]");
            const k = cube ? 3 : 2;
            const depth = (ru(q).match(/\\sqrt/g) ?? []).length;
            const c = Number(ru(q).match(/\}+ = (\d+)\$/)![1]);
            const x = c ** fieldValues(q)[0];
            let value = x ** (1 / k);
            for (let i = 1; i < depth; i++) value = (x * value) ** (1 / k);
            expect(value).toBeCloseTo(c, 9);
        });
    });

    it("№19 team: brute force for small sections", () => {
        const count = (n: number, k: number) => {
            // 0 captain, 1–2 twins, 3 injured
            let total = 0;
            const pick = (start: number, chosen: number[]) => {
                if (chosen.length === k) {
                    const has = (i: number) => chosen.includes(i);
                    if (has(0) && !has(3) && has(1) === has(2)) total++;
                    return;
                }
                for (let i = start; i < n; i++) pick(i + 1, [...chosen, i]);
            };
            pick(0, []);
            return total;
        };
        let checked = 0;
        each("tsoomo-2025-d1-19", (q) => {
            const [n, k] = numbers(ru(q));
            if (n > 20) return;
            checked++;
            expect(fieldValues(q)[0]).toBe(count(n, k));
        });
        expect(checked).toBeGreaterThan(10);
    });

    it("№20 midpoints: |EF| is exactly half the sum, which forces parallel sides", () => {
        each("tsoomo-2025-d1-20", (q) => {
            const [a, b, ef] = numbers(ru(q).replace(/\$[A-Z]{4}\$/, ""));
            expect(ef).toBeCloseTo((a + b) / 2, 9);
            expect(fieldValues(q)[0]).toBe(180);
        });
    });

    it("№21 integral: Simpson's rule", () => {
        each("tsoomo-2025-d1-21", (q) => {
            const [, lo, hi] = ru(q).match(/\\int_\{(\d+)\}\^\{(\d+)\}/)!.map(Number);
            const a = Number(ru(q).match(/\\frac\{1\}\{(\d+)x/)![1]);
            const f = (x: number) => (1 / (a * x + Math.sqrt(x)) - (a * a * Math.sqrt(x)) / (a * Math.sqrt(x) + 1)) * (Math.sqrt(x) / (1 - a * Math.sqrt(x)));
            const n = 2000, h = (hi - lo) / n;
            let sum = f(lo) + f(hi);
            for (let i = 1; i < n; i++) sum += (i % 2 ? 4 : 2) * f(lo + i * h);
            expect((sum * h) / 3).toBeCloseTo(fieldValues(q)[0], 6);
        }, SEEDS.slice(0, 40));
    });

    it("№22 proof: the sum-of-squares identity holds", () => {
        each("tsoomo-2025-d2-01", (q) => {
            const c = Math.sqrt(numbers(ru(q))[2]);
            for (const [x, y] of [[0, 0], [1.5, -2], [7, 3], [-4, 9]]) {
                const lhs = 2 * (x * x + y * y + c * c - x * y - c * x - c * y);
                expect(lhs).toBeCloseTo((x - y) ** 2 + (x - c) ** 2 + (y - c) ** 2, 9);
            }
            expect(q.kind).toBe("proof");
        });
    });

    it("№23 bisector: rebuild the triangle numerically from the conditions", () => {
        each("tsoomo-2025-d2-02", (q) => {
            const [m, p] = numbers(ru(q)).filter((x) => x !== 90);
            // For C(0; c): Q = BC ∩ (y = x); the perpendicular to BC through Q must cross x = 0 at y = p.
            const crossing = (c: number) => {
                const t = (m * c) / (m + c); // Q(t; t) on the line x/m + y/c = 1
                const [dx, dy] = [-m, c]; // direction of BC
                // perpendicular through Q: (x − t)·dx + (y − t)·dy = 0, at x = 0
                return t + (t * dx) / dy;
            };
            let lo = p + 1e-9, hi = 10000;
            for (let i = 0; i < 200; i++) {
                const mid = (lo + hi) / 2;
                if ((crossing(mid) - p) * (crossing(lo) - p) <= 0) hi = mid;
                else lo = mid;
            }
            const c = (lo + hi) / 2;
            const t = (m * c) / (m + c);
            expect(((c - p) * t) / 2).toBeCloseTo(fieldValues(q)[0], 6);
        });
    });

    it("№24 irrational bases: both sides are equal at the answer", () => {
        each("tsoomo-2025-d2-03", (q) => {
            const [[, a1, b1, k], [, a2, b2]] = [...ru(q).matchAll(/\((\d+) \+ (\d+)\\sqrt(\d)\)/g)].map((m) => m.map(Number));
            const shifts = [...ru(q).matchAll(/\^\{x(?: ([+-]) (\d+))?\}/g)].map((m) => (m[1] ? (m[1] === "+" ? 1 : -1) * Number(m[2]) : 0));
            const x = fieldValues(q)[0];
            const left = (x + shifts[0]) * Math.log(a1 + b1 * Math.sqrt(k));
            const right = (x + shifts[1]) * Math.log(a2 + b2 * Math.sqrt(k));
            expect(left).toBeCloseTo(right, 9);
        });
    });
});
