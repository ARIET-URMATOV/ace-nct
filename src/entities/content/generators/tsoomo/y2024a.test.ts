import { describe, expect, it } from "vitest";
import { isChoice, type Question } from "../../model/types";
import { checkGenerated, fieldValues, numbers, SEEDS } from "./testkit";
import { y2024a } from "./y2024a";

const gen = (id: string) => y2024a[id](id);
const ru = (q: Question) => q.prompt.ru;
const each = (n: string, check: (q: Question) => void, seeds = SEEDS) => {
    const generate = gen(`tsoomo-2024-d1-${n}`);
    for (const seed of seeds) check(generate(seed));
};

describe("ЦООМО 2024–2025, №1–12: generators", () => {
    for (const id of Object.keys(y2024a)) it(`${id} is deterministic, bilingual and renders`, () => checkGenerated(gen(id)));
});

describe("ЦООМО 2024–2025, №1–12: answers, checked independently from the task text", () => {
    it("№1 digit sum of the exact product", () => {
        each("01", (q) => {
            const [a, b] = numbers(ru(q));
            const base = /четвёр/.test(ru(q)) ? BigInt(4) : BigInt(8);
            const product = base ** BigInt(a) * BigInt(5) ** BigInt(b);
            expect(fieldValues(q)[0]).toBe(String(product).split("").reduce((s, d) => s + Number(d), 0));
        });
    });

    it("№2 ratios: evaluate the fraction for two different c", () => {
        each("02", (q) => {
            const [u, v] = [...ru(q).matchAll(/= (-?\d+)\$/g)].map((m) => Number(m[1]));
            const [, k1, k2] = ru(q).match(/a\^2 \+ (\d*)ac - (\d*)b\^2/)!.map((x) => (x === "" ? 1 : Number(x)));
            for (const c of [1, 7]) {
                const b = v * c, a = u * b;
                expect((a * a + k1 * a * c - k2 * b * b) / (c * c - b * c + a * b)).toBeCloseTo(fieldValues(q)[0], 9);
            }
        });
    });

    it("№3 cross out two digits: brute force", () => {
        each("03", (q) => {
            const digits = ru(q).match(/\$(\d{9})\$/)![1];
            let best = -1;
            for (let i = 0; i < 9; i++) for (let j = i + 1; j < 9; j++) {
                const n = Number(digits.slice(0, i) + digits.slice(i + 1, j) + digits.slice(j + 1));
                if (n % 6 === 0) best = Math.max(best, n);
            }
            expect(fieldValues(q)[0]).toBe(best);
        });
    });

    it("№4 system: solve numerically and check both equations", () => {
        each("04", (q) => {
            const [, , A, , , B] = numbers(ru(q));
            const xy = (A * B) ** (1 / 5);
            const x = Math.sqrt((xy * B) / A), y = xy / x;
            expect(x * x * y ** 3).toBeCloseTo(A, 6);
            expect(x + y).toBeCloseTo(fieldValues(q)[0], 9);
        });
    });

    it("№5 drying: the dry matter is the same before and after", () => {
        each("05", (q) => {
            const [w1, M, w2] = numbers(ru(q));
            expect(fieldValues(q)[0] * (1 - w1 / 100)).toBeCloseTo(M * (1 - w2 / 100), 9);
        });
    });

    it("№6 cut square: shaded : white = 7.5 : 8.5", () => {
        each("06", (q) => {
            const given = numbers(ru(q))[1];
            const askShaded = /площадь всех заштрихованных квадратов\?/.test(ru(q));
            expect(fieldValues(q)[0]).toBeCloseTo(askShaded ? (given * 15) / 17 : (given * 17) / 15, 9);
        });
    });

    it("№7 peeling: peeled output grows in proportion to time", () => {
        each("07", (q) => {
            const [T, loss] = numbers(ru(q));
            const peeledPerMinute = (1 - loss / 100) / T;
            expect(fieldValues(q)[0] * peeledPerMinute).toBeCloseTo(0.5, 9);
        });
    });

    it("№8 probability: count all pairs", () => {
        each("08", (q) => {
            const n = Math.max(...numbers(ru(q).match(/\\\{(.*)\\\}/)![1]));
            const wantEven = /чётна\?/.test(ru(q)) && !/нечётна\?/.test(ru(q));
            let good = 0, all = 0;
            for (let a = 1; a <= n; a++) for (let b = a + 1; b <= n; b++) { all++; if (((a + b) % 2 === 0) === wantEven) good++; }
            expect(fieldValues(q)[0]).toBeCloseTo(good / all, 12);
        });
    });

    it("№9 pumps: the two workers' times differ by the given hours", () => {
        each("09", (q) => {
            const nums = numbers(ru(q));
            const k = Number(ru(q).match(/в \$(\d)\$ раза быстрее/)![1]);
            const each = nums[3], D = nums[4];
            const slow = fieldValues(q)[0];
            const fast = slow / k;
            expect(slow - fast).toBeCloseTo(D, 9);
            expect(Number.isInteger(each)).toBe(true);
        });
    });

    it("№10 square and circle: the top vertices lie on the circle", () => {
        each("10", (q) => {
            const [a] = numbers(ru(q));
            const r = fieldValues(q)[0] / 2;
            expect((a / 2) ** 2 + (a - r) ** 2).toBeCloseTo(r * r, 9);
        });
    });

    it("№11 domain: search integers directly", () => {
        each("11", (q) => {
            const [, sign1, n1, sign2, n2] = ru(q).match(/\|x ([+-]) (\d+)\| - \|x ([+-]) (\d+)\|/)!;
            const s1 = sign1 === "+" ? 1 : -1, s2 = sign2 === "+" ? 1 : -1;
            const ok: number[] = [];
            for (let x = -100; x <= 100; x++) if (Math.abs(x + s1 * Number(n1)) - Math.abs(x + s2 * Number(sign2 ? n2 : 0)) >= 0) ok.push(x);
            const wantMax = /наибольшее/.test(ru(q));
            expect(fieldValues(q)[0]).toBe(wantMax ? Math.max(...ok.filter((x) => x < 100)) : Math.min(...ok.filter((x) => x > -100)));
        });
    });

    it("№12 digit in the natural series", () => {
        let s = "";
        for (let k = 1; s.length < 3000; k++) s += k;
        each("12", (q) => {
            const n = Number(ru(q).match(/\$(\d+)\$-м месте/)![1]);
            expect(fieldValues(q)[0]).toBe(Number(s[n - 1]));
        });
    });

    it("all choice tasks have a valid answer", () => {
        for (const id of Object.keys(y2024a)) for (const seed of SEEDS.slice(0, 20)) {
            const q = gen(id)(seed);
            if (isChoice(q)) expect(q.options.map((o) => o.id)).toContain(q.correctOptionId);
        }
    });
});
