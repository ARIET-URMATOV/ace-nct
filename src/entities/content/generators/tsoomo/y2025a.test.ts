import { describe, expect, it } from "vitest";
import { isChoice, type Question } from "../../model/types";
import { checkGenerated, fieldValues, numbers, SEEDS } from "./testkit";
import { y2025a } from "./y2025a";

const gen = (n: string) => y2025a[`tsoomo-2025-d1-${n}`](`tsoomo-2025-d1-${n}`);
const ru = (q: Question) => q.prompt.ru;
const each = (n: string, check: (q: Question, seed: number) => void, seeds = SEEDS) => {
    const generate = gen(n);
    for (const seed of seeds) check(generate(seed), seed);
};

describe("ЦООМО 2025–2026, 1-й день: generators", () => {
    for (const n of Object.keys(y2025a).map((id) => id.slice(-2))) {
        it(`№${Number(n)} is deterministic, bilingual and renders`, () => checkGenerated(gen(n)));
    }
});

describe("ЦООМО 2025–2026, 1-й день: answers, checked independently from the task text", () => {
    it("№1 clocks: brute-force the real arrival time", () => {
        each("01", (q) => {
            const [a, b, h, m] = numbers(ru(q));
            const thinksBehind = /часы отстают/.test(ru(q));
            const isBehind = /они отстают/.test(ru(q));
            const departure = h * 60 + m;
            const arrivals = [];
            for (let real = 0; real < 1440; real++) {
                const shows = isBehind ? real - b : real + b;
                const believed = thinksBehind ? shows + a : shows - a;
                if (((believed % 1440) + 1440) % 1440 === departure) arrivals.push(real);
            }
            expect(arrivals).toHaveLength(1);
            expect(fieldValues(q)).toEqual([Math.floor(arrivals[0] / 60), arrivals[0] % 60]);
        });
    });

    it("№2 powers: log₁₀ of the quotient is the answer", () => {
        each("02", (q) => {
            const [, A, num, B, den] = ru(q).match(/\\dfrac\{(\d+)\^\{(\d+)\}\}\{(\d+)\^\{(\d+)\}\}/)!.map(Number);
            expect(num * Math.log10(A) - den * Math.log10(B)).toBeCloseTo(fieldValues(q)[0], 6);
        });
    });

    it("№3 siblings: the answer satisfies both statements and is the only one", () => {
        const ratio = (s: string) => (/столько же/.test(s) ? 1 : /вдвое/.test(s) ? 2 : 3);
        each("03", (q) => {
            const [boySays, girlSays] = ru(q).match(/«[^»]+»/g)!;
            const [m, p] = [ratio(boySays), ratio(girlSays)];
            const solutions = [];
            for (let s = 1; s <= 40; s++) for (let d = 1; d <= 40; d++) if (d === m * (s - 1) && s === p * (d - 1)) solutions.push([s, d]);
            expect(solutions).toEqual([fieldValues(q)]);
        });
    });

    it("№4 parabola: the vertex value with the answer c equals the given extreme", () => {
        each("04", (q) => {
            const match = ru(q).match(/y = (-?\d*)x\^2(?: ([+-]) (\d*)x)? \+ c\$ равно \$(-?\d+)\$/)!;
            const a = match[1] === "" ? 1 : match[1] === "-" ? -1 : Number(match[1]);
            const b = match[2] ? (match[2] === "-" ? -1 : 1) * (match[3] === "" ? 1 : Number(match[3])) : 0;
            const extreme = Number(match[4]);
            const c = fieldValues(q)[0];
            expect(/Наибольшее/.test(ru(q))).toBe(a < 0);
            expect(c - (b * b) / (4 * a)).toBeCloseTo(extreme, 9);
        });
    });

    it("№5 average speed: the two stretches take exactly the total time", () => {
        each("05", (q) => {
            const [D, T, d] = numbers(ru(q));
            const v = D / T;
            const first = fieldValues(q)[0];
            expect(first / (v + d) + (D - first) / (v - d)).toBeCloseTo(T, 9);
        });
    });

    it("№6 factorials: x!/a! = b! exactly (BigInt)", () => {
        const f = (n: number): bigint => (n <= 1 ? BigInt(1) : BigInt(n) * f(n - 1));
        each("06", (q) => {
            const [, a, b] = ru(q).match(/\{x!\}\{(\d+)!\} = (\d+)!/)!.map(Number);
            expect(f(fieldValues(q)[0]) / f(a)).toBe(f(b));
        });
    });

    it("№7 discounts: the right statement is marked correct", () => {
        each("07", (q) => {
            const [P, p, q1, , , r] = numbers(ru(q));
            const A = P * (1 - p / 100) * (1 - q1 / 100);
            const G = P * (1 - r / 100);
            const expected = Math.abs(A - G) < 1e-9 ? "А" : G < A ? "Б" : "В";
            expect(isChoice(q) && q.correctOptionId).toBe(expected);
        });
    });

    it("№8 steps: simulate the chase tick by tick", () => {
        each("08", (q) => {
            const [L0, a, b, c, d] = numbers(ru(q));
            // distances in units of (younger step / c) to stay in integers
            let young = L0 * c, old = 0, ticks = 0;
            while (old < young) { young += a * c; old += b * d; ticks++; }
            expect(old).toBe(young);
            expect(fieldValues(q)[0]).toBe(b * ticks);
        });
    });

    it("№9 nested absolute values: brute-force the integer solutions", () => {
        each("09", (q) => {
            const [n, M] = numbers(ru(q).replace(/\|x\| - 1.*?- \\cdots\\bigr\| - /, "")).slice(0, 2);
            const f = (x: number) => { let v = Math.abs(x); for (let i = 1; i <= n; i++) v = Math.abs(v - i); return v; };
            const limit = (n * (n + 1)) / 2 + M + 2;
            let sum = 0, count = 0;
            for (let x = -limit; x <= limit; x++) if (f(x) <= M) { sum += x; count++; }
            expect(count).toBeGreaterThan(0);
            expect(sum).toBe(fieldValues(q)[0]);
        }, SEEDS.slice(0, 12));
    });

    it("№10 exponential-trig: the correct series satisfies the equation, the others do not", () => {
        each("10", (q) => {
            if (!isChoice(q)) throw new Error("choice expected");
            const [, aText, rightText] = ru(q).match(/\$(\d+)\^\{\\sin\^2 x\} \+ \d+\^\{\\cos\^2 x\} = (.+?)\$/)!;
            const a = Number(aText);
            const right = rightText.startsWith("2\\sqrt") ? 2 * Math.sqrt(a) : Number(rightText);
            const lhs = (x: number) => a ** (Math.sin(x) ** 2) + a ** (Math.cos(x) ** 2);
            const series = [(k: number) => (Math.PI * k) / 2, (k: number) => Math.PI * k, (k: number) => Math.PI / 2 + Math.PI * k, (k: number) => Math.PI / 4 + (Math.PI * k) / 2];
            // A series is a full answer if every point solves the equation and it contains every solution on [0, 2π).
            const solutions: number[] = [];
            for (let i = 0; i < 20000; i++) { const x = (2 * Math.PI * i) / 20000; if (Math.abs(lhs(x) - right) < 1e-6) solutions.push(x); }
            const isAnswer = (s: (k: number) => number) =>
                [0, 1, 2, 3, 4, 5, 6, 7].every((k) => Math.abs(lhs(s(k)) - right) < 1e-9) &&
                solutions.every((x) => [0, 1, 2, 3, 4, 5, 6, 7].some((k) => Math.abs(s(k) - x) < 1e-3));
            const correctIndex = ["А", "Б", "В", "Г"].indexOf(q.correctOptionId);
            series.forEach((s, i) => expect(isAnswer(s), `option ${i}`).toBe(i === correctIndex));
        });
    });

    it("№11 pages: brute-force the last page among digit permutations", () => {
        each("11", (q) => {
            const [first] = numbers(ru(q));
            const digits = String(first).split("");
            const candidates = new Set<number>();
            const perm = (rest: string[], acc: string) => rest.length === 0 ? candidates.add(Number(acc)) : rest.forEach((d, i) => perm([...rest.slice(0, i), ...rest.slice(i + 1)], acc + d));
            perm(digits, "");
            const lasts = [...candidates].filter((x) => x > first && x % 2 === 0);
            expect(lasts).toHaveLength(1);
            expect(fieldValues(q)[0]).toBe(lasts[0] - first + 1);
        });
    });

    it("№12 bee: flight distance = speed × time to meet", () => {
        each("12", (q) => {
            const [D, u, v, w] = numbers(ru(q));
            expect(fieldValues(q)[0]).toBeCloseTo((w * D) / (u + v), 9);
        });
    });
});
