import type { AnswerMistake, Localized } from "../../model/types";
import { createRng, int, pick, type Rng } from "../random";
import { gcd, L, task, type Generator } from "./common";
import { until } from "./geometry";

/**
 * ЕГЭ профильного уровня, task 13: а) solve an equation, б) find its roots on a segment.
 * The site checks part б; part а is in the explanation. Angles are kept as multiples of π/12,
 * so every root is exact. The verifier reads the equation and the segment from the statement
 * and finds the roots numerically on its own.
 */

/** n·π/12 in LaTeX: 14 → "\dfrac{7\pi}{6}". */
const piTex = (n: number) => {
    if (n === 0) return "0";
    const d = gcd(Math.abs(n), 12);
    const [p, q] = [n / d, 12 / d];
    const sign = p < 0 ? "-" : "";
    const a = Math.abs(p);
    if (q === 1) return `${sign}${a === 1 ? "" : a}\\pi`;
    return `${sign}\\dfrac{${a === 1 ? "" : a}\\pi}{${q}}`;
};

/** The same as plain text for the answer: "7π/6", "−3π". */
const piText = (n: number) => {
    if (n === 0) return "0";
    const d = gcd(Math.abs(n), 12);
    const [p, q] = [n / d, 12 / d];
    const sign = p < 0 ? "−" : "";
    const a = Math.abs(p);
    return `${sign}${a === 1 ? "" : a}π${q === 1 ? "" : `/${q}`}`;
};

/** x = base + k·period, both in units of π/12. */
interface Family {
    base: number;
    period: number;
}

const value = (n: number) => (n * Math.PI) / 12;

/** "x = \dfrac{\pi}{6} + 2\pi k" for each family; ± pairs are written together. */
const seriesTex = (families: Family[]) => {
    const used = new Set<number>();
    const parts: string[] = [];
    families.forEach((f, i) => {
        if (used.has(i)) return;
        const twin = families.findIndex((g, j) => j > i && !used.has(j) && g.period === f.period && g.base === -f.base && f.base !== 0);
        const period = `${f.period === 12 ? "" : f.period === 24 ? "2" : f.period / 12}\\pi k`;
        if (twin !== -1) {
            used.add(twin);
            parts.push(`x = \\pm ${piTex(Math.abs(f.base))} + ${period}`);
        } else {
            parts.push(`x = ${f.base === 0 ? "" : `${piTex(f.base)} + `}${period}`);
        }
        used.add(i);
    });
    return `${parts.join(",\\ ")},\\ k \\in \\mathbb{Z}`;
};

/** Roots of the families on [lo, hi] (units of π/12), sorted. */
const rootsOn = (families: Family[], lo: number, hi: number) => {
    const out = new Set<number>();
    for (const f of families) {
        for (let k = Math.floor((lo - f.base) / f.period) - 1; k <= Math.ceil((hi - f.base) / f.period) + 1; k++) {
            const x = f.base + k * f.period;
            if (x >= lo && x <= hi) out.add(x);
        }
    }
    return [...out].sort((a, b) => a - b);
};

/** A segment of length 3π/2 (sometimes π or 2π) starting at a multiple of π/2. */
const segment = (rng: Rng, families: Family[]) =>
    until(rng, (r) => {
        const lo = 6 * int(r, -10, 8);
        const hi = lo + pick(r, [12, 18, 18, 24]);
        return { lo, hi, roots: rootsOn(families, lo, hi) };
    }, (s) => s.roots.length >= 1 && s.roots.length <= 4);

const segmentTex = (lo: number, hi: number) => `\\left[${piTex(lo)}; ${piTex(hi)}\\right]`;

const FORMAT = L(
    "Запишите корни из пункта б) через точку с запятой, например: 7π/2; 4π. Можно писать π, дроби и корни.",
    "б) пунктундагы тамырларды үтүрлүү чекит менен бөлүп жазыңыз, мисалы: 7π/2; 4π. π, бөлчөктөрдү жана тамырларды жазууга болот.",
);

const prompt = (equation: string, lo: number, hi: number) => L(
    `а) Решите уравнение $${equation}$.\nб) Найдите все корни этого уравнения, принадлежащие отрезку $${segmentTex(lo, hi)}$.`,
    `а) $${equation}$ теңдемесин чыгарыңыз.\nб) Бул теңдеменин $${segmentTex(lo, hi)}$ кесиндисине таандык бардык тамырларын табыңыз.`,
);

const answerSet = (roots: number[], mistakes: AnswerMistake[]) => ({
    kind: "set" as const,
    values: roots.map(value),
    format: FORMAT,
    mistakes: mistakes.filter((m) => {
        const a = [...m.values].sort((x, y) => x - y);
        const b = roots.map(value);
        return a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 1e-9);
    }),
});

const mistake = (roots: number[], ru: string, ky: string): AnswerMistake => ({ values: roots.map(value), explanation: L(ru, ky) });

const answerLine = (roots: number[]) => roots.map(piText).join("; ");
const rootsTex = (roots: number[]) => roots.map(piTex).join(";\\ ");

/* Values of sin and cos used: 0, ±1/2, ±√2/2, ±√3/2, ±1, with their arcsines in π/12. */
const ANGLE: Record<string, number> = { "0": 0, "1/2": 2, "√2/2": 3, "√3/2": 4, "1": 6 };
const VALUE_TEX: Record<string, string> = { "0": "0", "1/2": "\\dfrac{1}{2}", "√2/2": "\\dfrac{\\sqrt{2}}{2}", "√3/2": "\\dfrac{\\sqrt{3}}{2}", "1": "1" };

/** Solutions of sin x = ±v or cos x = ±v (v from ANGLE). */
const solve = (fn: "sin" | "cos", v: string, negative: boolean): Family[] => {
    const a = ANGLE[v];
    if (fn === "sin") {
        if (v === "0") return [{ base: 0, period: 12 }];
        if (v === "1") return [{ base: negative ? -6 : 6, period: 24 }];
        const b = negative ? -a : a;
        return [{ base: b, period: 24 }, { base: negative ? -12 + a : 12 - a, period: 24 }];
    }
    if (v === "0") return [{ base: 6, period: 12 }];
    if (v === "1") return [{ base: negative ? 12 : 0, period: 24 }];
    // arccos v = π/2 − arcsin v.
    const c = 6 - a;
    const b = negative ? 12 - c : c;
    return [{ base: b, period: 24 }, { base: -b, period: 24 }];
};

const valueTex = (v: string, negative: boolean) => (negative && v !== "0" ? `-${VALUE_TEX[v]}` : VALUE_TEX[v]);

/* ───────────── sin 2x and a reduction formula ───────────── */

/** Ways to write cos x and sin x with reduction formulas, and the sign they give. */
const COS_FORMS: [string, number][] = [["\\sin\\left(\\dfrac{\\pi}{2} + x\\right)", 1], ["\\cos(x + \\pi)", -1], ["\\cos(-x)", 1], ["\\sin\\left(\\dfrac{\\pi}{2} - x\\right)", 1], ["\\cos(\\pi - x)", -1]];
const SIN_FORMS: [string, number][] = [["\\cos\\left(\\dfrac{\\pi}{2} - x\\right)", 1], ["\\cos\\left(\\dfrac{\\pi}{2} + x\\right)", -1], ["\\sin(x + \\pi)", -1], ["\\sin(\\pi - x)", 1], ["\\sin(-x)", -1]];
const ROOTS: [string, string][] = [["", "1/2"], ["\\sqrt{2}", "√2/2"], ["\\sqrt{3}", "√3/2"]];

const doubleAngle: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const withCos = rng() < 0.5; // sin 2x = s·√m·cos x, or sin 2x = s·√m·sin x
    const [root, half] = pick(rng, ROOTS);
    const s = pick(rng, [1, -1]);
    const [form, sigma] = pick(rng, withCos ? COS_FORMS : SIN_FORMS);
    // sin 2x − s√m·T(x) = 0 with T = σ·form, so the coefficient before the form is −s·σ.
    const sign = -s * sigma > 0 ? "+" : "-";
    const equation = `\\sin 2x ${sign} ${root}${form} = 0`;
    // 2 sin x cos x = s√m cos x  →  cos x = 0 or sin x = s√m/2;   2 sin x cos x = s√m sin x  →  sin x = 0 or cos x = s√m/2.
    const zero: Family[] = withCos ? solve("cos", "0", false) : solve("sin", "0", false);
    const other: Family[] = withCos ? solve("sin", half, s < 0) : solve("cos", half, s < 0);
    const families = [...zero, ...other];
    const { lo, hi, roots } = segment(rng, families);
    const lost = rootsOn(other, lo, hi);
    const T = withCos ? "\\cos x" : "\\sin x";
    const U = withCos ? "\\sin x" : "\\cos x";

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(equation, lo, hi),
        intuition: {
            essence: L("Сначала упростите формулой приведения второе слагаемое, затем распишите $\\sin 2x = 2\\sin x\\cos x$.", "Адегенде экинчи кошулуучуну келтирүү формуласы менен жөнөкөйлөтүп, андан кийин $\\sin 2x = 2\\sin x\\cos x$ деп жазыңыз."),
            focus: L(`Получится $2\\sin x\\cos x ${s > 0 ? "-" : "+"} ${root}${T} = 0$: вынесите $${T}$ за скобки.`, `$2\\sin x\\cos x ${s > 0 ? "-" : "+"} ${root}${T} = 0$ чыгат: $${T}$ ти кашаанын сыртына чыгарыңыз.`),
            attention: L(`Делить на $${T}$ нельзя — так теряются корни $${T} = 0$. На отрезке отбирайте корни по единичной окружности или перебором $k$.`, `$${T}$ ке бөлүүгө болбойт — ошентип $${T} = 0$ тамырлары жоголот. Кесиндиде тамырларды бирдик айлана боюнча же $k$ ны тандап алыңыз.`),
            solution: L(
                `а) $${form} = ${sigma > 0 ? "" : "-"}${T}$, поэтому $2\\sin x\\cos x ${s > 0 ? "-" : "+"} ${root}${T} = 0$, $${T}\\left(2${U} ${s > 0 ? "-" : "+"} ${root || "1"}\\right) = 0$. Отсюда $${T} = 0$ или $${U} = ${valueTex(half, s < 0)}$: $${seriesTex(families)}$. б) На отрезке $${segmentTex(lo, hi)}$ лежат корни $${rootsTex(roots)}$. Ответ: б) ${answerLine(roots)}.`,
                `а) $${form} = ${sigma > 0 ? "" : "-"}${T}$, ошондуктан $2\\sin x\\cos x ${s > 0 ? "-" : "+"} ${root}${T} = 0$, $${T}\\left(2${U} ${s > 0 ? "-" : "+"} ${root || "1"}\\right) = 0$. Мындан $${T} = 0$ же $${U} = ${valueTex(half, s < 0)}$: $${seriesTex(families)}$. б) $${segmentTex(lo, hi)}$ кесиндисинде $${rootsTex(roots)}$ тамырлары жатат. Жообу: б) ${answerLine(roots)}.`,
            ),
        },
        answer: answerSet(roots, [
            mistake(lost, `Потеряны корни $${T} = 0$: множитель $${T}$ нельзя сокращать.`, `$${T} = 0$ тамырлары жоголгон: $${T}$ көбөйтүүчүсүн кыскартууга болбойт.`),
            mistake(rootsOn([...zero, ...(withCos ? solve("sin", half, s > 0) : solve("cos", half, s > 0))], lo, hi), "Ошибка в знаке после формулы приведения: проверьте, какой знак даёт формула.", "Келтирүү формуласынан кийин белгиде ката: формула кандай белги берерин текшериңиз."),
        ]),
        problem: { solver: "trig-roots" },
    });
};

/* ───────────── cos 2x and a quadratic in cos x or sin x ───────────── */

/** Pairs of roots t₁, t₂ of 2t² + pt + c = 0 that give simple coefficients; at least one lies in [−1; 1]. */
type Root = { key: string; neg: boolean; v: number };
const r = (key: string, neg = false): Root => ({ key, neg, v: (neg ? -1 : 1) * { "0": 0, "1/2": 0.5, "√2/2": Math.SQRT1_2, "√3/2": Math.sqrt(3) / 2, "1": 1 }[key]! });
const outside = (v: number): Root => ({ key: "out", neg: v < 0, v });

/** The pairs with the equation's coefficients p (before the trig function) and c, as LaTeX. */
const QUAD_PAIRS: { a: Root; b: Root; p: string; pv: number; c: number }[] = [
    { a: r("0"), b: r("√3/2"), p: "-\\sqrt{3}", pv: -Math.sqrt(3), c: 0 },
    { a: r("0"), b: r("√3/2", true), p: "\\sqrt{3}", pv: Math.sqrt(3), c: 0 },
    { a: r("0"), b: r("√2/2"), p: "-\\sqrt{2}", pv: -Math.SQRT2, c: 0 },
    { a: r("0"), b: r("√2/2", true), p: "\\sqrt{2}", pv: Math.SQRT2, c: 0 },
    { a: r("0"), b: r("1/2"), p: "-1", pv: -1, c: 0 },
    { a: r("0"), b: r("1/2", true), p: "1", pv: 1, c: 0 },
    { a: r("1/2"), b: r("1", true), p: "1", pv: 1, c: -1 },
    { a: r("1/2", true), b: r("1"), p: "-1", pv: -1, c: -1 },
    { a: r("1/2"), b: r("1"), p: "-3", pv: -3, c: 1 },
    { a: r("1/2", true), b: r("1", true), p: "3", pv: 3, c: 1 },
    { a: r("1/2", true), b: outside(2), p: "-3", pv: -3, c: -2 },
    { a: r("1/2"), b: outside(-2), p: "3", pv: 3, c: -2 },
    { a: r("1"), b: outside(-1.5), p: "1", pv: 1, c: -3 },
    { a: r("1", true), b: outside(1.5), p: "-1", pv: -1, c: -3 },
];

const coefTex = (p: string, form: string) => (p === "1" ? `+ ${form}` : p === "-1" ? `- ${form}` : p.startsWith("-") ? `- ${p.slice(1)}${form}` : `+ ${p}${form}`);

const quadraticTrig: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const fn = rng() < 0.6 ? "cos" : "sin";
    const pair = pick(rng, QUAD_PAIRS);
    const [form, sigma] = pick(rng, fn === "cos" ? COS_FORMS : SIN_FORMS);
    // cos: cos 2x = 2t² − 1, so cos 2x + p·t + (c + 1) = 0 ⇔ 2t² + pt + c = 0.
    // sin: cos 2x = 1 − 2t², so cos 2x − p·t − (c − 1)… written as cos 2x + P t + Q = 0 with 2t² − P t − (1 + Q) = 0 = 2t² + pt + c ⇒ P = −p, Q = −1 − c.
    const P = fn === "cos" ? pair.p : pair.p.startsWith("-") ? pair.p.slice(1) : pair.p === "0" ? "0" : `-${pair.p}`;
    const Q = fn === "cos" ? pair.c + 1 : -1 - pair.c;
    // The form equals σ·t, so its coefficient is P·σ.
    const shown = sigma > 0 ? P : P.startsWith("-") ? P.slice(1) : `-${P}`;
    const constant = Q === 0 ? "" : ` ${Q > 0 ? "+" : "-"} ${Math.abs(Q)}`;
    const equation = `\\cos 2x ${coefTex(shown, form)}${constant} = 0`;
    const inRange = [pair.a, pair.b].filter((t) => t.key !== "out");
    const families = inRange.flatMap((t) => solve(fn, t.key, t.neg));
    const { lo, hi, roots } = segment(rng, families);
    const t = fn === "cos" ? "\\cos x" : "\\sin x";
    const tValues = [pair.a, pair.b].map((x) => (x.key === "out" ? String(x.v).replace(".", "{,}") : valueTex(x.key, x.neg)));
    const quad = `2t^2 ${pair.pv === 0 ? "" : coefTex(pair.p, "t")}${pair.c === 0 ? "" : ` ${pair.c > 0 ? "+" : "-"} ${Math.abs(pair.c)}`} = 0`;
    const out = [pair.a, pair.b].find((x) => x.key === "out");

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(equation, lo, hi),
        intuition: {
            essence: L(`Упростите второе слагаемое формулой приведения и выразите $\\cos 2x$ через $${t}$: уравнение станет квадратным.`, `Экинчи кошулуучуну келтирүү формуласы менен жөнөкөйлөтүп, $\\cos 2x$ ти $${t}$ аркылуу туюнтуңуз: теңдеме квадраттык болуп калат.`),
            focus: L(`${fn === "cos" ? "$\\cos 2x = 2\\cos^2 x - 1$" : "$\\cos 2x = 1 - 2\\sin^2 x$"}. Замена $t = ${t}$ даёт $${quad}$.`, `${fn === "cos" ? "$\\cos 2x = 2\\cos^2 x - 1$" : "$\\cos 2x = 1 - 2\\sin^2 x$"}. $t = ${t}$ алмаштыруусу $${quad}$ берет.`),
            attention: L(`$${t}$ лежит в отрезке $[-1; 1]$: корень вне его отбрасывается.${out ? "" : " Оба корня здесь подходят."}`, `$${t}$ $[-1; 1]$ кесиндисинде жатат: андан тышкаркы тамыр алынбайт.${out ? "" : " Бул жерде эки тамыр тең туура келет."}`),
            solution: L(
                `а) $${form} = ${sigma > 0 ? "" : "-"}${t}$. После замены $t = ${t}$: $${quad}$, $t = ${tValues.join("$ или $t = ")}$.${out ? ` Значение $t = ${String(out.v).replace(".", "{,}")}$ не подходит.` : ""} Получаем $${seriesTex(families)}$. б) На отрезке $${segmentTex(lo, hi)}$: $${rootsTex(roots)}$. Ответ: б) ${answerLine(roots)}.`,
                `а) $${form} = ${sigma > 0 ? "" : "-"}${t}$. $t = ${t}$ алмаштыруусунан кийин: $${quad}$, $t = ${tValues.join("$ же $t = ")}$.${out ? ` $t = ${String(out.v).replace(".", "{,}")}$ мааниси туура келбейт.` : ""} Алабыз: $${seriesTex(families)}$. б) $${segmentTex(lo, hi)}$ кесиндисинде: $${rootsTex(roots)}$. Жообу: б) ${answerLine(roots)}.`,
            ),
        },
        answer: answerSet(roots, inRange.length === 2 ? [
            mistake(rootsOn(solve(fn, inRange[0].key, inRange[0].neg), lo, hi), "Потеряна вторая серия корней: оба значения $t$ из отрезка $[-1; 1]$ дают решения.", "Тамырлардын экинчи сериясы жоголгон: $[-1; 1]$ кесиндисиндеги $t$ нын эки мааниси тең чыгарылыш берет."),
            mistake(rootsOn(solve(fn, inRange[1].key, inRange[1].neg), lo, hi), "Потеряна одна из серий: проверьте оба корня квадратного уравнения.", "Сериялардын бири жоголгон: квадраттык теңдеменин эки тамырын тең текшериңиз."),
        ] : []),
        problem: { solver: "trig-roots" },
    });
};

/* ───────────── An exponential equation with a trig exponent ───────────── */

const BASES = [[4, 16, "\\dfrac{1}{2}", 2], [9, 81, "\\dfrac{1}{3}", 3], [25, 625, "\\dfrac{1}{5}", 5]] as const;

const exponentTrig: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [b, b2, , sq] = pick(rng, BASES);
    const fn = rng() < 0.6 ? "sin" : "cos";
    const reciprocal = rng() < 0.4;
    let equation: string;
    let values: { key: string; neg: boolean }[];
    let steps: Localized;
    if (reciprocal) {
        // t + 1/t with t = b^{trig}: the values √b and 1/√b give trig = ±1/2.
        const shift = fn === "sin" ? "\\sin(x + \\pi)" : "\\cos(x + \\pi)";
        equation = `${b}^{\\${fn} x} + ${b}^{${shift}} = \\dfrac{${sq * sq + 1}}{${sq}}`;
        values = [{ key: "1/2", neg: false }, { key: "1/2", neg: true }];
        steps = L(
            `$${shift} = -\\${fn} x$. Пусть $t = ${b}^{\\${fn} x} > 0$: $t + \\dfrac{1}{t} = \\dfrac{${sq * sq + 1}}{${sq}}$, $t = ${sq}$ или $t = \\dfrac{1}{${sq}}$. Тогда $\\${fn} x = \\dfrac{1}{2}$ или $\\${fn} x = -\\dfrac{1}{2}$.`,
            `$${shift} = -\\${fn} x$. $t = ${b}^{\\${fn} x} > 0$ болсун: $t + \\dfrac{1}{t} = \\dfrac{${sq * sq + 1}}{${sq}}$, $t = ${sq}$ же $t = \\dfrac{1}{${sq}}$. Анда $\\${fn} x = \\dfrac{1}{2}$ же $\\${fn} x = -\\dfrac{1}{2}$.`,
        );
    } else {
        // (b²)^{trig} − (sq + b)·b^{trig} + sq·b = 0 with t = b^{trig}: roots t = sq (trig = 1/2) and t = b (trig = 1).
        const roots2 = pick(rng, [[sq, b, "1/2", "1"], [1, sq, "0", "1/2"], [1, b, "0", "1"]] as const);
        const [t1, t2, k1, k2] = roots2;
        equation = `${b2}^{\\${fn} x} - ${t1 + t2}\\cdot ${b}^{\\${fn} x} + ${t1 * t2} = 0`;
        values = [{ key: k1, neg: false }, { key: k2, neg: false }];
        steps = L(
            `$${b2}^{\\${fn} x} = \\left(${b}^{\\${fn} x}\\right)^2$. Пусть $t = ${b}^{\\${fn} x} > 0$: $t^2 - ${t1 + t2}t + ${t1 * t2} = 0$, $t = ${t1}$ или $t = ${t2}$. Тогда $\\${fn} x = ${VALUE_TEX[k1]}$ или $\\${fn} x = ${VALUE_TEX[k2]}$.`,
            `$${b2}^{\\${fn} x} = \\left(${b}^{\\${fn} x}\\right)^2$. $t = ${b}^{\\${fn} x} > 0$ болсун: $t^2 - ${t1 + t2}t + ${t1 * t2} = 0$, $t = ${t1}$ же $t = ${t2}$. Анда $\\${fn} x = ${VALUE_TEX[k1]}$ же $\\${fn} x = ${VALUE_TEX[k2]}$.`,
        );
    }
    const families = values.flatMap((v) => solve(fn, v.key, v.neg));
    const { lo, hi, roots } = segment(rng, families);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(equation, lo, hi),
        intuition: {
            essence: L(`Обе степени выражаются через одну: $t = ${b}^{\\${fn} x}$. Получится квадратное уравнение относительно $t$.`, `Эки даража тең бирөө аркылуу туюнтулат: $t = ${b}^{\\${fn} x}$. $t$ га карата квадраттык теңдеме чыгат.`),
            focus: L("Найдя $t$, перейдите к простейшему тригонометрическому уравнению.", "$t$ ны таап, жөнөкөй тригонометриялык теңдемеге өтүңүз."),
            attention: L(`$t = ${b}^{\\${fn} x}$ всегда положительно. Показатель $\\${fn} x$ лежит в $[-1; 1]$.`, `$t = ${b}^{\\${fn} x}$ дайыма оң. $\\${fn} x$ көрсөткүчү $[-1; 1]$ де жатат.`),
            solution: L(
                `а) ${steps.ru} $${seriesTex(families)}$. б) На отрезке $${segmentTex(lo, hi)}$: $${rootsTex(roots)}$. Ответ: б) ${answerLine(roots)}.`,
                `а) ${steps.ky} $${seriesTex(families)}$. б) $${segmentTex(lo, hi)}$ кесиндисинде: $${rootsTex(roots)}$. Жообу: б) ${answerLine(roots)}.`,
            ),
        },
        answer: answerSet(roots, [
            mistake(rootsOn(solve(fn, values[0].key, values[0].neg), lo, hi), "Потеряна вторая серия корней: каждое значение $t$ даёт свою серию.", "Тамырлардын экинчи сериясы жоголгон: $t$ нын ар бир мааниси өз сериясын берет."),
        ]),
        problem: { solver: "trig-roots" },
    });
};

/* ───────────── A logarithm of sin or cos over a trig denominator ───────────── */

const logDomain: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const fn = rng() < 0.6 ? "sin" : "cos";
    const other = fn === "sin" ? "cos" : "sin";
    // log₂²(T) + log₂(T) = 0 ⇔ log₂T = 0 or −1 ⇔ T = 1 or 1/2, with T > 0.
    const families = [...solve(fn, "1", false), ...solve(fn, "1/2", false)];
    // The denominator 2·U(x) + d removes one of the roots of T = 1/2.
    const removable = families.filter((f) => f.period === 24 && !solve(fn, "1", false).some((g) => g.base === f.base));
    const target = pick(rng, removable);
    const u = (n: number) => (other === "cos" ? Math.cos(value(n)) : Math.sin(value(n)));
    const ux = u(target.base);
    const key = Math.abs(Math.abs(ux) - Math.sqrt(3) / 2) < 1e-9 ? "\\sqrt{3}" : Math.abs(Math.abs(ux) - 0.5) < 1e-9 ? "1" : "\\sqrt{2}";
    const sign = ux > 0 ? "-" : "+";
    const denominator = `2\\${other} x ${sign} ${key}`;
    const kept = families.filter((f) => f !== target);
    const { lo, hi, roots } = segment(rng, kept);
    const all = rootsOn(families, lo, hi);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(`\\dfrac{\\log_{2}^{2}(\\${fn} x) + \\log_{2}(\\${fn} x)}{${denominator}} = 0`, lo, hi),
        intuition: {
            essence: L(`Дробь равна нулю, когда числитель равен нулю, а знаменатель — нет. И логарифм определён только при $\\${fn} x > 0$.`, `Бөлчөк алымы нөлгө барабар, ал эми бөлүмү нөл эмес болгондо нөлгө барабар. Логарифм $\\${fn} x > 0$ болгондо гана аныкталган.`),
            focus: L(`$\\log_2(\\${fn} x)\\left(\\log_2(\\${fn} x) + 1\\right) = 0$: $\\${fn} x = 1$ или $\\${fn} x = \\dfrac{1}{2}$.`, `$\\log_2(\\${fn} x)\\left(\\log_2(\\${fn} x) + 1\\right) = 0$: $\\${fn} x = 1$ же $\\${fn} x = \\dfrac{1}{2}$.`),
            attention: L(`Исключите корни, при которых $${denominator} = 0$: при $\\${fn} x = \\dfrac{1}{2}$ значение $\\${other} x$ может быть разного знака.`, `$${denominator} = 0$ болгон тамырларды алып салыңыз: $\\${fn} x = \\dfrac{1}{2}$ болгондо $\\${other} x$ тин мааниси ар башка белгиде болушу мүмкүн.`),
            solution: L(
                `а) $\\${fn} x = 1$ или $\\${fn} x = \\dfrac{1}{2}$. Знаменатель обращается в ноль при $x = ${piTex(target.base)} + 2\\pi k$ — эти корни не подходят. Ответ а): $${seriesTex(kept)}$. б) На отрезке $${segmentTex(lo, hi)}$: $${rootsTex(roots)}$. Ответ: б) ${answerLine(roots)}.`,
                `а) $\\${fn} x = 1$ же $\\${fn} x = \\dfrac{1}{2}$. Бөлүм $x = ${piTex(target.base)} + 2\\pi k$ болгондо нөлгө айланат — бул тамырлар туура келбейт. а) жообу: $${seriesTex(kept)}$. б) $${segmentTex(lo, hi)}$ кесиндисинде: $${rootsTex(roots)}$. Жообу: б) ${answerLine(roots)}.`,
            ),
        },
        answer: answerSet(roots, [
            mistake(all, "Не исключены корни, при которых знаменатель равен нулю.", "Бөлүм нөлгө барабар болгон тамырлар алынып салынган жок."),
        ]),
        problem: { solver: "trig-roots" },
    });
};

/* ───────────── Equal powers over a square root ───────────── */

const powerOverRoot: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [b, b2] = pick(rng, [[2, 4], [3, 9], [5, 25]] as const);
    const [root, half] = pick(rng, ROOTS);
    const withSin = rng() < 0.6; // sin 2x = √m·sin x under √(c·sin x), or sin 2x = √m·cos x under √(c·cos x)
    const negative = rng() < 0.3;
    const c = int(rng, 2, 13);
    const T = withSin ? "\\sin x" : "\\cos x";
    // b2^{sin 2x} = b^{2 sin 2x}; the equation says 2 sin 2x = 2√m·T, i.e. sin 2x = √m·T.
    const equation = `\\dfrac{${b2}^{\\sin 2x} - ${b}^{2${root}${T}}}{\\sqrt{${negative ? "-" : ""}${c}${T}}} = 0`;
    // T ≠ 0 under the root, so dividing by T: withSin → cos x = √m/2; else sin x = √m/2; and the sign of T decides which root stays.
    const all = withSin ? solve("cos", half, false) : solve("sin", half, false);
    const sign = (n: number) => (withSin ? Math.sin(value(n)) : Math.cos(value(n)));
    const families = all.filter((f) => (negative ? sign(f.base) < 0 : sign(f.base) > 0));
    const { lo, hi, roots } = segment(rng, families);
    const U = withSin ? "\\cos x" : "\\sin x";
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(equation, lo, hi),
        intuition: {
            essence: L(`Знаменатель — корень: под ним должно быть положительное число, $${negative ? "-" : ""}${T} > 0$. Тогда уравнение сводится к равенству числителя нулю.`, `Бөлүм — тамыр: анын астында оң сан болушу керек, $${negative ? "-" : ""}${T} > 0$. Анда теңдеме алымдын нөлгө барабардыгына келтирилет.`),
            focus: L(`$${b2}^{\\sin 2x} = ${b}^{2\\sin 2x}$, поэтому $2\\sin 2x = 2${root}${T}$, то есть $2\\sin x\\cos x = ${root || "1"}${T}$.`, `$${b2}^{\\sin 2x} = ${b}^{2\\sin 2x}$, ошондуктан $2\\sin 2x = 2${root}${T}$, башкача айтканда $2\\sin x\\cos x = ${root || "1"}${T}$.`),
            attention: L(`Так как $${T} \\ne 0$, на него можно разделить. Из двух серий оставьте ту, где $${T} ${negative ? "<" : ">"} 0$.`, `$${T} \\ne 0$ болгондуктан, ага бөлүүгө болот. Эки сериядан $${T} ${negative ? "<" : ">"} 0$ болгонун калтырыңыз.`),
            solution: L(
                `а) ОДЗ: $${T} ${negative ? "<" : ">"} 0$. $2\\sin x\\cos x = ${root || "1"}${T}$, $${U} = ${VALUE_TEX[half]}$. С учётом ОДЗ: $${seriesTex(families)}$. б) На отрезке $${segmentTex(lo, hi)}$: $${rootsTex(roots)}$. Ответ: б) ${answerLine(roots)}.`,
                `а) ЖБМО: $${T} ${negative ? "<" : ">"} 0$. $2\\sin x\\cos x = ${root || "1"}${T}$, $${U} = ${VALUE_TEX[half]}$. ЖБМОну эске алып: $${seriesTex(families)}$. б) $${segmentTex(lo, hi)}$ кесиндисинде: $${rootsTex(roots)}$. Жообу: б) ${answerLine(roots)}.`,
            ),
        },
        answer: answerSet(roots, [
            mistake(rootsOn(all, lo, hi), `Не учтена область определения: под корнем должно быть $${negative ? "-" : ""}${T} > 0$.`, `Аныкталуу областы эске алынган жок: тамырдын астында $${negative ? "-" : ""}${T} > 0$ болушу керек.`),
        ]),
        problem: { solver: "trig-roots" },
    });
};

/* ───────────── A quadratic in bˣ ───────────── */

const exponential: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const b = pick(rng, [2, 3]);
    const { m1, m2 } = until(rng, (g) => ({ m1: int(g, 0, 3), m2: int(g, 1, 4) }), (v) => v.m1 < v.m2);
    const t1 = b ** m1, t2 = b ** m2;
    // b^{2x} − (t1 + t2)·b^x + t1·t2 = 0, written with the second power shifted: (t1 + t2)/b^s · b^{x + s}.
    const s = (t1 + t2) % b === 0 && rng() < 0.6 ? 1 : 0;
    const coef = (t1 + t2) / b ** s;
    const equation = `${b * b}^{x} - ${coef === 1 ? "" : `${coef}\\cdot `}${b}^{${s ? "x + 1" : "x"}} + ${t1 * t2} = 0`;
    // A segment with an irrational end that keeps only the larger root, or both.
    const keepBoth = rng() < 0.35;
    const lower = keepBoth ? { tex: `\\log_{${b}}${t1 === 1 ? "\\dfrac{1}{2}" : t1 - 1 > 0 ? t1 - 1 : "\\dfrac{1}{2}"}`, v: Math.log(t1 === 1 ? 0.5 : t1 - 1 > 0 ? t1 - 1 : 0.5) / Math.log(b) }
        : { tex: `\\log_{${b}}${t1 + 1}`, v: Math.log(t1 + 1) / Math.log(b) };
    const upperN = (m2 + 1) ** 2 - 1;
    const upper = { tex: `\\sqrt{${upperN}}`, v: Math.sqrt(upperN) };
    const roots = [m1, m2].filter((m) => m >= lower.v - 1e-12 && m <= upper.v + 1e-12);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `а) Решите уравнение $${equation}$.\nб) Укажите корни этого уравнения, принадлежащие отрезку $\\left[${lower.tex}; ${upper.tex}\\right]$.`,
            `а) $${equation}$ теңдемесин чыгарыңыз.\nб) Бул теңдеменин $\\left[${lower.tex}; ${upper.tex}\\right]$ кесиндисине таандык тамырларын көрсөтүңүз.`,
        ),
        intuition: {
            essence: L(`$${b * b}^{x} = \\left(${b}^{x}\\right)^2$: замена $t = ${b}^{x} > 0$ даёт квадратное уравнение.`, `$${b * b}^{x} = \\left(${b}^{x}\\right)^2$: $t = ${b}^{x} > 0$ алмаштыруусу квадраттык теңдемени берет.`),
            focus: L(`${s ? `$${b}^{x + 1} = ${b}\\cdot ${b}^{x}$. ` : ""}$t^2 - ${t1 + t2}t + ${t1 * t2} = 0$.`, `${s ? `$${b}^{x + 1} = ${b}\\cdot ${b}^{x}$. ` : ""}$t^2 - ${t1 + t2}t + ${t1 * t2} = 0$.`),
            attention: L("Чтобы сравнить корни с концами отрезка, сравните степени: например, $\\log_b c$ с целым $m$ — это сравнение $c$ с $b^m$.", "Тамырларды кесиндинин учтары менен салыштыруу үчүн даражаларды салыштырыңыз: мисалы, $\\log_b c$ ны бүтүн $m$ менен — бул $c$ ны $b^m$ менен салыштыруу."),
            solution: L(
                `а) $t = ${t1}$ или $t = ${t2}$, то есть $x = ${m1}$ или $x = ${m2}$. б) $${lower.tex} ${keepBoth ? "<" : m1 < lower.v ? ">" : "<"} ${keepBoth ? m1 : m1}$${keepBoth ? "" : m1 < lower.v ? `, поэтому $x = ${m1}$ не входит` : ""}; $${m2} \\le ${upper.tex}$, так как $${m2 * m2} \\le ${upperN}$. Ответ: б) ${roots.join("; ")}.`,
                `а) $t = ${t1}$ же $t = ${t2}$, башкача айтканда $x = ${m1}$ же $x = ${m2}$. б) $${lower.tex} ${keepBoth ? "<" : m1 < lower.v ? ">" : "<"} ${m1}$${keepBoth ? "" : m1 < lower.v ? `, ошондуктан $x = ${m1}$ кирбейт` : ""}; $${m2} \\le ${upper.tex}$, анткени $${m2 * m2} \\le ${upperN}$. Жообу: б) ${roots.join("; ")}.`,
            ),
        },
        answer: {
            kind: "set",
            values: roots,
            format: L("Запишите корни из пункта б) через точку с запятой.", "б) пунктундагы тамырларды үтүрлүү чекит менен бөлүп жазыңыз."),
            mistakes: [
                ...(roots.length === 1 ? [{ values: [m1, m2], explanation: L(`Корень $x = ${m1}$ не принадлежит отрезку: $${m1} < ${lower.tex}$.`, `$x = ${m1}$ тамыры кесиндиге таандык эмес: $${m1} < ${lower.tex}$.`) }] : []),
                { values: roots.map((m) => b ** m), explanation: L(`Это значения $t = ${b}^x$, а не $x$.`, `Булар $x$ эмес, $t = ${b}^x$ тин маанилери.`) },
            ],
        },
        problem: { solver: "real-roots" },
    });
};

export const ege13 = {
    "ege13-double-angle": { title: L("Синус двойного угла и формулы приведения", "Кош бурчтун синусу жана келтирүү формулалары"), make: doubleAngle },
    "ege13-quadratic-trig": { title: L("Квадратное уравнение относительно cos x или sin x", "cos x же sin x ке карата квадраттык теңдеме"), make: quadraticTrig },
    "ege13-exponent-trig": { title: L("Показательное уравнение с тригонометрией", "Тригонометриясы бар көрсөткүчтүү теңдеме"), make: exponentTrig },
    "ege13-log-domain": { title: L("Логарифм и знаменатель: отбор корней", "Логарифм жана бөлүм: тамырларды тандоо"), make: logDomain },
    "ege13-power-over-root": { title: L("Степени и корень в знаменателе", "Даражалар жана бөлүмдөгү тамыр"), make: powerOverRoot },
    "ege13-exponential": { title: L("Показательное уравнение: замена t = bˣ", "Көрсөткүчтүү теңдеме: t = bˣ алмаштыруусу"), make: exponential },
} satisfies Record<string, { title: Localized; make: Generator }>;
