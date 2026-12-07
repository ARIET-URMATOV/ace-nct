import type { Localized } from "../../model/types";
import { createRng, int, pick } from "../random";
import { end, options, setOption, setTex, shifted, texPoly, type End, type Piece, type WrongOption } from "./algebra";
import { L, task, type Generator } from "./common";
import { radical, until } from "./geometry";
import { flip, flipEnds, solveBySigns, type Relation } from "./signChart";

/**
 * ЕГЭ профильного уровня, task 15: inequalities. Answers are offered as choices; the generator
 * solves by a sign chart of the actual expression, and the verifier tests every option against
 * the inequality it reads from the statement.
 */

const SOLVE = (tex: string) => L(`Решите неравенство $${tex}$.`, `$${tex}$ барабарсыздыгын чыгарыңыз.`);

/** ±√n, simplified: √8 → 2√2, √16 → 4. */
const sqrtEnd = (n: number, sign: 1 | -1): End => {
    const { k, m } = radical(n);
    const v = sign * Math.sqrt(n);
    if (m === 1) return { value: v, tex: String(sign * k) };
    return { value: v, tex: `${sign < 0 ? "-" : ""}${k === 1 ? "" : k}\\sqrt{${m}}` };
};

const logEnd = (base: number, arg: number): End => {
    const k = Math.round(Math.log(arg) / Math.log(base));
    if (Math.abs(base ** k - arg) < 1e-9) return end(k);
    return { value: Math.log(arg) / Math.log(base), tex: `\\log_{${base}}${arg}` };
};

const answerOf = (pieces: Piece[]) => `$${setTex(pieces)}$`;

/* ───────────── (aˣ − p)(bˣ − q) over a quadratic ───────────── */

const exponentialGrouping: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const [a, b] = [pick(g, [2, 3, 5, 7]), pick(g, [2, 3, 5, 7])];
        const p = pick(g, [a, a * a, b, 2, 3, 5, 25, 4, 9]);
        const q = pick(g, [b, b * b, a, 2, 3, 5, 4, 9]);
        const r1 = int(g, -3, 3), r2 = int(g, -2, 5);
        return { a, b, p, q, r1, r2, s: pick(g, [1, -1]) };
    }, (x) => {
        if (x.a === x.b || x.r1 >= x.r2) return false;
        const crit = [Math.log(x.p) / Math.log(x.a), Math.log(x.q) / Math.log(x.b), x.r1, x.r2];
        return crit.every((c, i) => crit.every((d, j) => i === j || Math.abs(c - d) > 0.05));
    });
    const { a, b, p, q, r1, r2, s } = v;
    const rel: Relation = pick(rng, ["\\ge", "\\le"]);
    const term = (coef: number, base: number) => (coef === base ? `${base}^{x + 1}` : `${coef}\\cdot ${base}^{x}`);
    const numerator = `${a * b}^{x} - ${term(q, a)} - ${term(p, b)} + ${p * q}`;
    const den = [s, -s * (r1 + r2), s * r1 * r2];
    const denTex = texPoly(den);
    const tex = `\\dfrac{${numerator}}{${denTex}} ${rel} 0`;
    const f = (x: number) => ((a ** x - p) * (b ** x - q)) / (den[0] * x * x + den[1] * x + den[2]);
    const points = [logEnd(a, p), logEnd(b, q), end(r1), end(r2)];
    const truth = solveBySigns(f, points, rel);
    const correct = setOption(truth);
    const wrong: WrongOption[] = [
        { text: setOption(solveBySigns(f, points, flip(rel))), explanation: L("Перепутаны знаки на промежутках: проверьте знак выражения на крайнем правом промежутке.", "Аралыктардагы белгилер чаташкан: эң оң жактагы аралыкта туюнтманын белгисин текшериңиз.") },
        { text: setOption(flipEnds(truth)), explanation: L("Проверьте концы: нули числителя входят в ответ нестрогого неравенства, нули знаменателя — никогда.", "Учтарды текшериңиз: катуу эмес барабарсыздыкта алымдын нөлдөрү жоопко кирет, бөлүмдүн нөлдөрү — эч качан."), },
        { text: setOption(solveBySigns((x) => f(x) * (s < 0 ? -1 : 1), points, rel)), explanation: L("Не учтён знак старшего коэффициента знаменателя: он отрицателен.", "Бөлүмдүн улук коэффициентинин белгиси эске алынган жок: ал терс."), },
    ];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: SOLVE(tex),
        intuition: {
            essence: L(`Числитель раскладывается группировкой: $${a * b}^{x} = ${a}^{x}\\cdot ${b}^{x}$.`, `Алым топтоо менен ажырайт: $${a * b}^{x} = ${a}^{x}\\cdot ${b}^{x}$.`),
            focus: L(`Числитель равен $(${a}^{x} - ${p})(${b}^{x} - ${q})$. Знак множителя $${a}^{x} - ${p}$ совпадает со знаком $x - ${points[0].tex}$.`, `Алым $(${a}^{x} - ${p})(${b}^{x} - ${q})$ ке барабар. $${a}^{x} - ${p}$ көбөйтүүчүсүнүн белгиси $x - ${points[0].tex}$ тин белгиси менен дал келет.`),
            attention: L("Метод интервалов: отметьте все четыре точки, нули знаменателя выколите.", "Интервалдар методу: бардык төрт чекитти белгилеп, бөлүмдүн нөлдөрүн тешик кылыңыз."),
            solution: L(
                `$\\dfrac{(${a}^{x} - ${p})(${b}^{x} - ${q})}{${denTex}} ${rel} 0$. Заменим множители на множители того же знака: $\\dfrac{(x - ${points[0].tex})(x - ${points[1].tex})}{${denTex}} ${rel} 0$. Методом интервалов: ${answerOf(truth)}.`,
                `$\\dfrac{(${a}^{x} - ${p})(${b}^{x} - ${q})}{${denTex}} ${rel} 0$. Көбөйтүүчүлөрдү ошол эле белгидеги көбөйтүүчүлөргө алмаштырабыз: $\\dfrac{(x - ${points[0].tex})(x - ${points[1].tex})}{${denTex}} ${rel} 0$. Интервалдар методу менен: ${answerOf(truth)}.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality-numeric" },
    });
};

/* ───────────── A quadratic in log_b(f(x)) ───────────── */

const logQuadratic: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const b = pick(rng, [2, 3]);
    const inner = rng() < 0.6 ? "minus" : "plus"; // C − x² or x² − C
    const v = until(rng, (g) => {
        const m = int(g, 0, 3);
        const n = int(g, m + 1, 4);
        const C = int(g, 2, 9) ** 2;
        return { m, n, C };
    }, (x) => (inner === "minus" ? x.C > b ** x.n + 1 : x.C + b ** x.n <= 120));
    const { m, n, C } = v;
    const rel: Relation = rng() < 0.6 ? "\\ge" : "\\le";
    const fx = inner === "minus" ? `${C} - x^2` : `x^2 - ${C}`;
    const tex = `\\log_{${b}}^{2}(${fx}) - ${m + n}\\log_{${b}}(${fx}) ${m * n === 0 ? "" : `+ ${m * n} `}${rel} 0`;
    const inside = (x: number) => (inner === "minus" ? C - x * x : x * x - C);
    const f = (x: number) => {
        const u = inside(x);
        if (!(u > 0)) return NaN;
        const t = Math.log(u) / Math.log(b);
        return (t - m) * (t - n);
    };
    // Critical points: where the inner function equals 0, bᵐ and bⁿ.
    const level = (val: number) => (inner === "minus" ? C - val : C + val);
    const points = [0, b ** m, b ** n].flatMap((val) => {
        const sq = level(val);
        return sq > 0 ? [sqrtEnd(sq, -1), sqrtEnd(sq, 1)] : sq === 0 ? [end(0)] : [];
    });
    const truth = solveBySigns(f, points, rel);
    const noDomain = solveBySigns((x) => {
        const u = inside(x);
        const t = u > 0 ? Math.log(u) / Math.log(b) : -Infinity;
        return (t - m) * (t - n);
    }, points, rel);
    const correct = setOption(truth);
    const wrong: WrongOption[] = [
        { text: setOption(solveBySigns(f, points, flip(rel))), explanation: L(`Квадратное неравенство решено не в ту сторону: $(t - ${m})(t - ${n}) ${rel} 0$ при $t ${rel === "\\ge" ? `\\le ${m}$ или $t \\ge ${n}` : `\\in [${m}; ${n}]`}$.`, `Квадраттык барабарсыздык тескери жакка чыгарылган: $(t - ${m})(t - ${n}) ${rel} 0$, качан $t ${rel === "\\ge" ? `\\le ${m}$ же $t \\ge ${n}` : `\\in [${m}; ${n}]`}$.`) },
        { text: setOption(noDomain), explanation: L(`Не учтена область определения логарифма: $${fx} > 0$.`, `Логарифмдин аныкталуу областы эске алынган жок: $${fx} > 0$.`) },
        { text: setOption(flipEnds(truth)), explanation: L(`Проверьте, какие концы входят: точки, где $${fx} = 0$, не входят никогда.`, `Кайсы учтар кирерин текшериңиз: $${fx} = 0$ болгон чекиттер эч качан кирбейт.`) },
    ];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: SOLVE(tex),
        intuition: {
            essence: L(`Замена $t = \\log_{${b}}(${fx})$ даёт квадратное неравенство относительно $t$.`, `$t = \\log_{${b}}(${fx})$ алмаштыруусу $t$ га карата квадраттык барабарсыздыкты берет.`),
            focus: L(`$t^2 - ${m + n}t + ${m * n} = (t - ${m})(t - ${n})$. Найдите допустимые $t$, затем вернитесь к $x$: $${fx} = ${b}^t$.`, `$t^2 - ${m + n}t + ${m * n} = (t - ${m})(t - ${n})$. Жарактуу $t$ ларды таап, $x$ ке кайтыңыз: $${fx} = ${b}^t$.`),
            attention: L(`Область определения: $${fx} > 0$. Без неё в ответ попадут лишние точки.`, `Аныкталуу областы: $${fx} > 0$. Ансыз жоопко ашыкча чекиттер кирет.`),
            solution: L(
                `$t = \\log_{${b}}(${fx})$: $(t - ${m})(t - ${n}) ${rel} 0$. ${rel === "\\ge" ? `$t \\le ${m}$ или $t \\ge ${n}$, то есть $0 < ${fx} \\le ${b ** m}$ или $${fx} \\ge ${b ** n}$` : `$${m} \\le t \\le ${n}$, то есть $${b ** m} \\le ${fx} \\le ${b ** n}$`}. Ответ: ${answerOf(truth)}.`,
                `$t = \\log_{${b}}(${fx})$: $(t - ${m})(t - ${n}) ${rel} 0$. ${rel === "\\ge" ? `$t \\le ${m}$ же $t \\ge ${n}$, башкача айтканда $0 < ${fx} \\le ${b ** m}$ же $${fx} \\ge ${b ** n}$` : `$${m} \\le t \\le ${n}$, башкача айтканда $${b ** m} \\le ${fx} \\le ${b ** n}$`}. Жообу: ${answerOf(truth)}.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality-numeric" },
    });
};

/* ───────────── A logarithm with x in the base ───────────── */

const BASE_CASES = [
    { k: 4, j: 2, m: 1, n: 2, rhs: "\\dfrac{3}{4}" },
    { k: 2, j: 1, m: 1, n: 2, rhs: "\\dfrac{3}{2}" },
    { k: 4, j: 1, m: 1, n: 4, rhs: "\\dfrac{5}{4}" },
];

const variableBase: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { k, j, m, n, rhs } = pick(rng, BASE_CASES);
    const b = pick(rng, [2, 3]);
    const a = until(rng, (g) => int(g, -6, 6), (x) => x !== 0);
    const u = shifted(-a); // x + a
    const base2 = j === 1 ? `${u}` : `(${u})^{${j}}`;
    const tex = `\\log_{${b ** k}}(${u}) + \\log_{${base2}}${b} \\ge ${rhs}`;
    const f = (x: number) => {
        const w = x + a;
        if (!(w > 0) || Math.abs(w - 1) < 1e-12) return NaN;
        const y = Math.log(w) / Math.log(b);
        return y / k + 1 / (j * y) - (m + n) / k;
    };
    const points = [end(-a), end(1 - a), end(b ** m - a), end(b ** n - a)];
    const truth = solveBySigns(f, points, "\\ge");
    const correct = setOption(truth);
    const wrong: WrongOption[] = [
        { text: setOption([{ from: end(b ** m - a), to: end(b ** n - a), fromClosed: true, toClosed: true }]), explanation: L("Знаки перепутаны: $\\dfrac{(y - m)(y - n)}{y} \\ge 0$ выполняется вне отрезка $[m; n]$ при $y > 0$.", "Белгилер чаташкан: $y > 0$ болгондо $\\dfrac{(y - m)(y - n)}{y} \\ge 0$ $[m; n]$ кесиндисинен тышкары аткарылат.") },
        { text: setOption([{ to: end(b ** m - a), toClosed: true }, { from: end(b ** n - a), fromClosed: true }]), explanation: L(`Не учтена область определения: $${u} > 0$ и $${u} \\ne 1$ (основание логарифма).`, `Аныкталуу областы эске алынган жок: $${u} > 0$ жана $${u} \\ne 1$ (логарифмдин негизи).`) },
        { text: setOption([{ from: end(-a), to: end(b ** m - a), toClosed: true }, { from: end(b ** n - a), fromClosed: true }]), explanation: L(`При $${u} = 1$ основание логарифма равно 1, и при $0 < ${u} < 1$ значение $y$ отрицательно — эти $x$ не подходят.`, `$${u} = 1$ болгондо логарифмдин негизи 1ге барабар, ал эми $0 < ${u} < 1$ болгондо $y$ терс — бул $x$ тер туура келбейт.`) },
    ];
    const y = `\\log_{${b}}(${u})`;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: SOLVE(tex),
        intuition: {
            essence: L(`Перейдите к одному основанию ${b}: пусть $y = ${y}$.`, `Бир ${b} негизине өтүңүз: $y = ${y}$ болсун.`),
            focus: L(`$\\log_{${b ** k}}(${u}) = \\dfrac{y}{${k}}$, $\\log_{${base2}}${b} = \\dfrac{1}{${j === 1 ? "" : j}y}$. Неравенство: $\\dfrac{(y - ${m})(y - ${n})}{${k}y} \\ge 0$.`, `$\\log_{${b ** k}}(${u}) = \\dfrac{y}{${k}}$, $\\log_{${base2}}${b} = \\dfrac{1}{${j === 1 ? "" : j}y}$. Барабарсыздык: $\\dfrac{(y - ${m})(y - ${n})}{${k}y} \\ge 0$.`),
            attention: L(`Основание $${base2}$ должно быть положительным и не равным 1: $${u} > 0$, $${u} \\ne 1$, то есть $y \\ne 0$.`, `$${base2}$ негизи оң жана 1ге барабар эмес болушу керек: $${u} > 0$, $${u} \\ne 1$, башкача айтканда $y \\ne 0$.`),
            solution: L(
                `$\\dfrac{(y - ${m})(y - ${n})}{y} \\ge 0$: $0 < y \\le ${m}$ или $y \\ge ${n}$. Тогда $1 < ${u} \\le ${b ** m}$ или $${u} \\ge ${b ** n}$. Ответ: ${answerOf(truth)}.`,
                `$\\dfrac{(y - ${m})(y - ${n})}{y} \\ge 0$: $0 < y \\le ${m}$ же $y \\ge ${n}$. Анда $1 < ${u} \\le ${b ** m}$ же $${u} \\ge ${b ** n}$. Жообу: ${answerOf(truth)}.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality-numeric" },
    });
};

/* ───────────── A product of logarithms over c·x² − |x| ───────────── */

const logProduct: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => ({ p: pick(g, [2, 3, 5]), q: pick(g, [2, 3, 5]), al: int(g, 1, 3), be: int(g, 1, 3), c: int(g, 1, 6) }), (x) => {
        const pts = [x.p ** -x.al, x.q ** -x.be, 1 / x.c];
        return x.p !== x.q && new Set(pts.map((t) => t.toFixed(9))).size === 3;
    });
    const { p, q, al, be, c } = v;
    const rel: Relation = rng() < 0.6 ? "\\le" : "\\ge";
    const tex = `\\dfrac{\\log_{${p}}(${p ** al}x)\\cdot\\log_{${q}}(${q ** be}x)}{${c === 1 ? "" : c}x^2 - |x|} ${rel} 0`;
    const f = (x: number) => {
        if (!(x > 0)) return NaN;
        const den = c * x * x - Math.abs(x);
        if (Math.abs(den) < 1e-15) return NaN;
        return ((Math.log(p ** al * x) / Math.log(p)) * (Math.log(q ** be * x) / Math.log(q))) / den;
    };
    const points = [end(0), end(1, p ** al), end(1, q ** be), end(1, c)];
    const truth = solveBySigns(f, points, rel);
    const correct = setOption(truth);
    const ignoreAbs = solveBySigns((x) => (x > 0 ? f(x) : NaN), [end(0), ...points], flip(rel));
    const wrong: WrongOption[] = [
        { text: setOption(ignoreAbs), explanation: L("Перепутаны знаки на промежутках: при $x > 0$ знаменатель равен $x(cx - 1)$ и меняет знак в точке $x = \\dfrac{1}{c}$.", "Аралыктардагы белгилер чаташкан: $x > 0$ болгондо бөлүм $x(cx - 1)$ ге барабар жана $x = \\dfrac{1}{c}$ чекитинде белгисин өзгөртөт.") },
        { text: setOption(flipEnds(truth)), explanation: L("Проверьте концы: нули логарифмов входят в ответ, а $x = \\dfrac{1}{c}$ (нуль знаменателя) — нет.", "Учтарды текшериңиз: логарифмдердин нөлдөрү жоопко кирет, ал эми $x = \\dfrac{1}{c}$ (бөлүмдүн нөлү) — кирбейт.") },
        { text: setOption(solveBySigns((x) => (x === 0 ? NaN : ((x > 0 ? f(x) : -1) as number)), [end(0), ...points], rel)), explanation: L("Логарифмы определены только при $x > 0$: отрицательные $x$ в ответ не входят.", "Логарифмдер $x > 0$ болгондо гана аныкталган: терс $x$ тер жоопко кирбейт.") },
    ];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: SOLVE(tex),
        intuition: {
            essence: L("Логарифмы определены при $x > 0$, а тогда $|x| = x$ и знаменатель равен $x(cx - 1)$.", "Логарифмдер $x > 0$ болгондо аныкталган, анда $|x| = x$ жана бөлүм $x(cx - 1)$ ге барабар."),
            focus: L(`$\\log_{${p}}(${p ** al}x) = ${al} + \\log_{${p}}x$ обращается в ноль при $x = \\dfrac{1}{${p ** al}}$; аналогично второй множитель — при $x = \\dfrac{1}{${q ** be}}$.`, `$\\log_{${p}}(${p ** al}x) = ${al} + \\log_{${p}}x$ $x = \\dfrac{1}{${p ** al}}$ болгондо нөлгө айланат; ушул сыяктуу экинчи көбөйтүүчү — $x = \\dfrac{1}{${q ** be}}$ болгондо.`),
            attention: L("Знак $\\log_a(kx)$ совпадает со знаком $kx - 1$: метод интервалов на луче $x > 0$.", "$\\log_a(kx)$ тин белгиси $kx - 1$ дин белгиси менен дал келет: $x > 0$ шооласында интервалдар методу."),
            solution: L(
                `При $x > 0$: $\\dfrac{(${p ** al}x - 1)(${q ** be}x - 1)}{x(${c === 1 ? "" : c}x - 1)} ${rel} 0$. Критические точки $\\dfrac{1}{${p ** al}}$, $\\dfrac{1}{${q ** be}}$, $\\dfrac{1}{${c}}$. Ответ: ${answerOf(truth)}.`,
                `$x > 0$ болгондо: $\\dfrac{(${p ** al}x - 1)(${q ** be}x - 1)}{x(${c === 1 ? "" : c}x - 1)} ${rel} 0$. Критикалык чекиттер $\\dfrac{1}{${p ** al}}$, $\\dfrac{1}{${q ** be}}$, $\\dfrac{1}{${c}}$. Жообу: ${answerOf(truth)}.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality-numeric" },
    });
};

export const ege15 = {
    "ege15-exponential-grouping": { title: L("Показательное неравенство: группировка", "Көрсөткүчтүү барабарсыздык: топтоо"), make: exponentialGrouping },
    "ege15-log-quadratic": { title: L("Квадратное неравенство относительно логарифма", "Логарифмге карата квадраттык барабарсыздык"), make: logQuadratic },
    "ege15-variable-base": { title: L("Логарифм с переменным основанием", "Негизи өзгөрмө логарифм"), make: variableBase },
    "ege15-log-product": { title: L("Произведение логарифмов и модуль", "Логарифмдердин көбөйтүндүсү жана модуль"), make: logProduct },
} satisfies Record<string, { title: Localized; make: Generator }>;
