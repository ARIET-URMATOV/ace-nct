import type { AnswerMistake, Localized } from "../../model/types";
import { createRng, int, pick, type Rng } from "../random";
import { end, inSet, options, pairsOption, paren, rootEnd, setOption, shifted, texPoly, type End, type Piece, type WrongOption } from "./algebra";
import { frac, L, num, ROOTS_FORMAT, task, type Generator } from "./common";

/**
 * ОГЭ, task 20: equations, inequalities, systems and an expression with a condition.
 * The verifier reads the formula from the statement itself and solves it with sympy,
 * so `problem` only names what to do with it.
 */

const SOLVE_EQ = (tex: string) => L(`Решите уравнение $${tex}$.`, `$${tex}$ теңдемесин чыгарыңыз.`);
const SOLVE_INEQ = (tex: string) => L(`Решите неравенство $${tex}$.`, `$${tex}$ барабарсыздыгын чыгарыңыз.`);
const SOLVE_SYSTEM = (first: string, second: string) => {
    const tex = `$\\begin{cases} ${first}, \\\\ ${second}. \\end{cases}$`;
    return L(`Решите систему уравнений ${tex}`, `${tex} теңдемелер системасын чыгарыңыз.`);
};

const EXACT_FORMAT = L(
    "Запишите все корни через точку с запятой в любом порядке. Можно писать дроби и корни, например: 3/2; 4 − √7. Если корней нет, оставьте поле пустым.",
    "Бардык тамырларды каалаган тартипте үтүрлүү чекит менен бөлүп жазыңыз. Бөлчөктөрдү жана тамырларды жазууга болот, мисалы: 3/2; 4 − √7. Тамырлар жок болсо, талааны бош калтырыңыз.",
);

const until = <T,>(rng: Rng, make: (rng: Rng) => T, ok: (value: T) => boolean): T => {
    for (;;) {
        const value = make(rng);
        if (ok(value)) return value;
    }
};

const nonzero = (rng: Rng, min: number, max: number) => until(rng, (r) => int(r, min, max), (v) => v !== 0);

/** "−3; 1; 4": roots for the text of a solution. */
const list = (values: number[]) => [...values].sort((a, b) => a - b).map(num).join("; ");
/** The same in LaTeX. */
const texList = (ends: End[]) => [...ends].sort((a, b) => a.value - b.value).map((e) => e.tex).join("; ");

const setAnswer = (values: number[], mistakes: AnswerMistake[], format = ROOTS_FORMAT) => ({
    kind: "set" as const,
    values,
    format,
    mistakes: mistakes.filter((m) => {
        const a = [...m.values].sort((x, y) => x - y);
        const b = [...values].sort((x, y) => x - y);
        return a.length !== b.length || a.some((v, i) => Math.abs(v - b[i]) > 1e-9);
    }),
});

const mistake = (values: number[], ru: string, ky: string): AnswerMistake => ({ values, explanation: L(ru, ky) });

/** "4a - 15b + 25" from coefficients and letters. */
const lin = (terms: [number, string][]) => {
    const out: string[] = [];
    for (const [c, v] of terms) {
        if (c === 0) continue;
        const body = v && Math.abs(c) === 1 ? v : `${Math.abs(c)}${v}`;
        out.push(out.length === 0 ? (c < 0 ? `-${body}` : body) : c < 0 ? `- ${body}` : `+ ${body}`);
    }
    return out.join(" ") || "0";
};

/* ───────────── Cubic equation by grouping ───────────── */

const grouping: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { a, r } = until(rng, (g) => ({ a: nonzero(g, -9, 9), r: int(g, 1, 6) }), (v) => v.a * v.a !== v.r * v.r);
    const b = r * r;
    const split = rng() < 0.5;
    const equation = split ? `${texPoly([1, a, 0, 0])} = ${texPoly([b, a * b])}` : `${texPoly([1, a, -b, -a * b])} = 0`;
    const roots = [-a, -r, r];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(equation),
        intuition: {
            essence: L(
                "Общей формулы для кубического уравнения в школе нет. Такие уравнения решают разложением на множители.",
                "Мектепте кубдук теңдеменин жалпы формуласы жок. Мындай теңдемелер көбөйтүүчүлөргө ажыратуу менен чыгарылат.",
            ),
            focus: L(
                `${split ? "Перенесите всё в левую часть и с" : "С"}группируйте слагаемые попарно: $x^2(${shifted(-a)}) - ${b}(${shifted(-a)}) = 0$ — появляется общий множитель $(${shifted(-a)})$.`,
                `${split ? "Баарын сол жакка өткөрүп, к" : "К"}ошулуучуларды жуптап топтоңуз: $x^2(${shifted(-a)}) - ${b}(${shifted(-a)}) = 0$ — жалпы көбөйтүүчү $(${shifted(-a)})$ пайда болот.`,
            ),
            attention: L(
                `Не делите обе части на $(${shifted(-a)})$: так теряется корень $x = ${-a}$. Выносите множитель за скобки.`,
                `Эки жагын тең $(${shifted(-a)})$ көбөйтүүчүсүнө бөлбөңүз: ошентип $x = ${-a}$ тамыры жоголот. Көбөйтүүчүнү кашаанын сыртына чыгарыңыз.`,
            ),
            solution: L(
                `$x^2(${shifted(-a)}) - ${b}(${shifted(-a)}) = 0$, $(${shifted(-a)})(x^2 - ${b}) = 0$. Отсюда $x = ${-a}$ или $x^2 = ${b}$, то есть $x = \\pm ${r}$. Ответ: ${list(roots)}.`,
                `$x^2(${shifted(-a)}) - ${b}(${shifted(-a)}) = 0$, $(${shifted(-a)})(x^2 - ${b}) = 0$. Мындан $x = ${-a}$ же $x^2 = ${b}$, башкача айтканда $x = \\pm ${r}$. Жообу: ${list(roots)}.`,
            ),
        },
        answer: setAnswer(roots, [
            mistake([-r, r],
                `Потерян корень $x = ${-a}$: скорее всего, обе части разделены на $(${shifted(-a)})$. Множитель нужно выносить, а не сокращать.`,
                `$x = ${-a}$ тамыры жоголгон: балким, эки жагы тең $(${shifted(-a)})$ көбөйтүүчүсүнө бөлүнгөн. Көбөйтүүчүнү кыскартпай, сыртка чыгаруу керек.`),
            mistake([-a, r], `Из $x^2 = ${b}$ следует $x = \\pm ${r}$: потерян корень $${-r}$.`, `$x^2 = ${b}$ болсо, $x = \\pm ${r}$: $${-r}$ тамыры жоголгон.`),
            mistake([-a, b], `$${b}$ — это $x^2$, а не $x$: $x = \\pm ${r}$.`, `$${b}$ — бул $x$ эмес, $x^2$: $x = \\pm ${r}$.`),
        ]),
        problem: { solver: "equation" },
    });
};

/* ───────────── A common factor hidden in a square ───────────── */

const commonFactor: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const b = nonzero(g, -6, 6);
        const a = rng() < 0.3 ? 0 : nonzero(g, -5, 5);
        const r1 = int(g, -8, 8);
        const r2 = a - b - r1;
        return { a, b, r1, r2, c: -a * b - r1 * r2 };
    }, (x) => x.c > 0 && x.c <= 40 && x.r1 !== x.r2 && x.r1 !== -x.b && x.r2 !== -x.b && Math.abs(x.r2) <= 9);
    const { a, b, r1, r2, c } = v;
    const square = texPoly([1, 2 * b, b * b]);
    const left = a === 0 ? `x(${square})` : `(${shifted(a)})(${square})`;
    const equation = `${left} = ${c}(${shifted(-b)})`;
    const roots = [-b, r1, r2];
    const quad = texPoly([1, b - a, -a * b - c]);

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(equation),
        intuition: {
            essence: L(
                `Выражение в скобках — полный квадрат: $${square} = (${shifted(-b)})^2$. Тогда множитель $(${shifted(-b)})$ есть в обеих частях.`,
                `Кашаадагы туюнтма — толук квадрат: $${square} = (${shifted(-b)})^2$. Анда $(${shifted(-b)})$ көбөйтүүчүсү эки жагында тең бар.`,
            ),
            focus: L(
                `Перенесите всё влево и вынесите $(${shifted(-b)})$ за скобки: $(${shifted(-b)})\\big(${a === 0 ? "x" : `(${shifted(a)})`}(${shifted(-b)}) - ${c}\\big) = 0$.`,
                `Баарын солго өткөрүп, $(${shifted(-b)})$ көбөйтүүчүсүн кашаанын сыртына чыгарыңыз: $(${shifted(-b)})\\big(${a === 0 ? "x" : `(${shifted(a)})`}(${shifted(-b)}) - ${c}\\big) = 0$.`,
            ),
            attention: L(
                `Сокращать на $(${shifted(-b)})$ нельзя: при $x = ${-b}$ он равен нулю, и этот корень потеряется.`,
                `$(${shifted(-b)})$ көбөйтүүчүсүнө кыскартууга болбойт: $x = ${-b}$ болгондо ал нөлгө барабар, жана бул тамыр жоголот.`,
            ),
            solution: L(
                `$(${shifted(-b)})\\big(${a === 0 ? "x" : `(${shifted(a)})`}(${shifted(-b)}) - ${c}\\big) = 0$. Первый множитель: $x = ${-b}$. Второй: $${quad} = 0$, откуда $x = ${r1}$ или $x = ${r2}$. Ответ: ${list(roots)}.`,
                `$(${shifted(-b)})\\big(${a === 0 ? "x" : `(${shifted(a)})`}(${shifted(-b)}) - ${c}\\big) = 0$. Биринчи көбөйтүүчү: $x = ${-b}$. Экинчиси: $${quad} = 0$, мындан $x = ${r1}$ же $x = ${r2}$. Жообу: ${list(roots)}.`,
            ),
        },
        answer: setAnswer(roots, [
            mistake([r1, r2],
                `Потерян корень $x = ${-b}$: обе части были сокращены на $(${shifted(-b)})$, а он может быть равен нулю.`,
                `$x = ${-b}$ тамыры жоголгон: эки жагы $(${shifted(-b)})$ көбөйтүүчүсүнө кыскартылган, ал эми ал нөл болушу мүмкүн.`),
        ]),
        problem: { solver: "equation" },
    });
};

/* ───────────── Equal roots on both sides: mind the domain ───────────── */

const rootDomain: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { r1, r2, c } = until(rng, (g) => {
        const r1 = int(g, -8, 6);
        const r2 = int(g, r1 + 2, 9);
        return { r1, r2, c: int(g, r1 + 1, r2 - 1) };
    }, (x) => x.r1 * x.r2 !== 0);
    const p = -(r1 + r2);
    const q = r1 * r2;
    const below = rng() < 0.5; // √(c − x): x ≤ c; otherwise √(x − c): x ≥ c
    const radicand = below ? (c === 0 ? "-x" : `${c} - x`) : shifted(c);
    const root = `\\sqrt{${radicand}}`;
    const equation = `${texPoly([1, p, 0])} + ${root} = ${root} ${-q < 0 ? "-" : "+"} ${Math.abs(q)}`;
    const valid = below ? r1 : r2;
    const invalid = below ? r2 : r1;
    const domain = below ? `x \\le ${c}` : `x \\ge ${c}`;

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(equation),
        intuition: {
            essence: L(
                `Одинаковые корни в обеих частях сокращаются, но они задают область допустимых значений: $${radicand} \\ge 0$.`,
                `Эки жагындагы бирдей тамырлар кыскарат, бирок алар жол берилген маанилердин областын аныктайт: $${radicand} \\ge 0$.`,
            ),
            focus: L(
                `Сначала запишите ОДЗ: $${domain}$. Потом решите квадратное уравнение, которое остаётся после сокращения.`,
                `Адегенде ЖБМОну жазыңыз: $${domain}$. Андан кийин кыскартуудан кийин калган квадраттык теңдемени чыгарыңыз.`,
            ),
            attention: L(
                "Корень квадратного уравнения, не попавший в ОДЗ, не является корнем исходного уравнения: в нём под знаком корня окажется отрицательное число.",
                "ЖБМОго кирбеген квадраттык теңдеменин тамыры баштапкы теңдеменин тамыры эмес: анда тамыр белгисинин астында терс сан болуп калат.",
            ),
            solution: L(
                `ОДЗ: $${radicand} \\ge 0$, то есть $${domain}$. После сокращения: $${texPoly([1, p, q])} = 0$, $x = ${r1}$ или $x = ${r2}$. Условию $${domain}$ удовлетворяет только $x = ${valid}$. Ответ: ${valid}.`,
                `ЖБМО: $${radicand} \\ge 0$, башкача айтканда $${domain}$. Кыскартуудан кийин: $${texPoly([1, p, q])} = 0$, $x = ${r1}$ же $x = ${r2}$. $${domain}$ шартын $x = ${valid}$ гана канааттандырат. Жообу: ${valid}.`,
            ),
        },
        answer: setAnswer([valid], [
            mistake([r1, r2],
                `При $x = ${invalid}$ под корнем получается $${below ? c - invalid : invalid - c}$ — отрицательное число. Этот корень не входит в ОДЗ.`,
                `$x = ${invalid}$ болгондо тамырдын астында $${below ? c - invalid : invalid - c}$ — терс сан чыгат. Бул тамыр ЖБМОго кирбейт.`),
            mistake([invalid], `Наоборот: в ОДЗ $${domain}$ попадает $x = ${valid}$, а $x = ${invalid}$ — нет.`, `Тескерисинче: ЖБМО $${domain}$ ичине $x = ${valid}$ кирет, ал эми $x = ${invalid}$ кирбейт.`),
        ]),
        problem: { solver: "equation" },
    });
};

/* ───────────── x⁴ = (mx + n)² ───────────── */

const squareEqual: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const r1 = nonzero(g, -6, 6);
        const r2 = nonzero(g, -6, 6);
        const m = -(r1 + r2);
        const n = r1 * r2;
        const d = m * m + 4 * n;
        const s = Math.round(Math.sqrt(Math.max(d, 0)));
        return { r1, r2, m, n, d, s };
    }, (x) => x.r1 !== x.r2 && x.m !== 0 && (x.d < 0 || (x.s * x.s === x.d && (x.m + x.s) % 2 === 0 && x.d > 0)));
    const { r1, r2, m, n, d, s } = v;
    // x² = mx + n  →  x² − mx − n = 0 (roots only when d ≥ 0); x² = −(mx + n)  →  x² + mx + n = 0: r1, r2.
    const first = d < 0 ? [] : [(m - s) / 2, (m + s) / 2];
    const roots = [...first, r1, r2];
    const inner = texPoly([m, n]);

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(`x^4 = (${inner})^2`),
        intuition: {
            essence: L(
                "Слева тоже квадрат: $x^4 = (x^2)^2$. Квадраты двух чисел равны, когда числа равны или противоположны.",
                "Сол жагы да квадрат: $x^4 = (x^2)^2$. Эки сандын квадраттары сандар барабар же карама-каршы болгондо барабар.",
            ),
            focus: L(
                `Уравнение распадается на два: $x^2 = ${inner}$ или $x^2 = -(${inner})$.`,
                `Теңдеме экиге ажырайт: $x^2 = ${inner}$ же $x^2 = -(${inner})$.`,
            ),
            attention: L(
                "Нельзя просто «извлечь корень» и оставить только $x^2 = mx + n$: так теряется половина решений.",
                "Жөн гана «тамыр чыгарып», $x^2 = mx + n$ дегенди гана калтырууга болбойт: ошентип чыгарылыштардын жарымы жоголот.",
            ),
            solution: L(
                `1) $x^2 = ${inner}$: $${texPoly([1, -m, -n])} = 0$, $D = ${d}${d < 0 ? " < 0$ — корней нет" : `$, $x = ${first.join("$ или $x = ")}$`}. 2) $x^2 = -(${inner})$: $${texPoly([1, m, n])} = 0$, $x = ${r1}$ или $x = ${r2}$. Ответ: ${list(roots)}.`,
                `1) $x^2 = ${inner}$: $${texPoly([1, -m, -n])} = 0$, $D = ${d}${d < 0 ? " < 0$ — тамырлары жок" : `$, $x = ${first.join("$ же $x = ")}$`}. 2) $x^2 = -(${inner})$: $${texPoly([1, m, n])} = 0$, $x = ${r1}$ же $x = ${r2}$. Жообу: ${list(roots)}.`,
            ),
        },
        answer: setAnswer(roots, [
            mistake(first,
                `Рассмотрен только случай $x^2 = ${inner}$. Квадраты равны и тогда, когда $x^2 = -(${inner})$: это даёт $x = ${r1}$ и $x = ${r2}$.`,
                `$x^2 = ${inner}$ учуру гана каралган. Квадраттар $x^2 = -(${inner})$ болгондо да барабар: бул $x = ${r1}$ жана $x = ${r2}$ берет.`),
            ...(first.length ? [mistake([r1, r2],
                `Рассмотрен только случай $x^2 = -(${inner})$. Случай $x^2 = ${inner}$ даёт ещё корни ${first.map(num).join(" и ")}.`,
                `$x^2 = -(${inner})$ учуру гана каралган. $x^2 = ${inner}$ учуру дагы ${first.map(num).join(" жана ")} тамырларын берет.`)] : []),
        ]),
        problem: { solver: "equation" },
    });
};

/* ───────────── A sum of squares equal to zero ───────────── */

const sumOfSquares: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { p, s, q } = until(rng, (g) => {
        const p = int(g, 1, 8);
        return { p, s: pick(g, [p, -p]), q: nonzero(g, -9, 9) };
    }, (x) => Math.abs(x.q) !== x.p);
    const second = texPoly([1, -(s + q), s * q]);

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(`(x^2 - ${p * p})^2 + (${second})^2 = 0`),
        intuition: {
            essence: L(
                "Квадрат любого числа неотрицателен. Сумма двух неотрицательных чисел равна нулю, только если оба равны нулю.",
                "Каалаган сандын квадраты терс эмес. Эки терс эмес сандын суммасы экөө тең нөл болгондо гана нөлгө барабар.",
            ),
            focus: L(
                `Получается система: $x^2 - ${p * p} = 0$ и $${second} = 0$ одновременно. Нужны общие корни.`,
                `Система чыгат: бир эле учурда $x^2 - ${p * p} = 0$ жана $${second} = 0$. Жалпы тамырлар керек.`,
            ),
            attention: L(
                "Это не «или», а «и»: корень должен обнулять обе скобки. Объединять корни нельзя.",
                "Бул «же» эмес, «жана»: тамыр эки кашааны тең нөлгө айландырышы керек. Тамырларды бириктирүүгө болбойт.",
            ),
            solution: L(
                `$x^2 - ${p * p} = 0$: $x = \\pm ${p}$. $${second} = 0$: $x = ${s}$ или $x = ${q}$. Общий корень: $x = ${s}$. Ответ: ${num(s)}.`,
                `$x^2 - ${p * p} = 0$: $x = \\pm ${p}$. $${second} = 0$: $x = ${s}$ же $x = ${q}$. Жалпы тамыр: $x = ${s}$. Жообу: ${num(s)}.`,
            ),
        },
        answer: setAnswer([s], [
            mistake([p, -p, q],
                "Корни объединены, а нужны общие: сумма квадратов равна нулю, только если оба квадрата равны нулю одновременно.",
                "Тамырлар бириктирилген, ал эми жалпылары керек: квадраттардын суммасы экөө тең бир эле учурда нөл болгондо гана нөлгө барабар."),
            mistake([p, -p], `При $x = ${-s}$ вторая скобка не равна нулю, поэтому сумма квадратов положительна.`, `$x = ${-s}$ болгондо экинчи кашаа нөл эмес, ошондуктан квадраттардын суммасы оң.`),
            mistake([s, q], `При $x = ${q}$ первая скобка равна $${q * q - p * p}$, а не нулю.`, `$x = ${q}$ болгондо биринчи кашаа нөл эмес, $${q * q - p * p}$ болот.`),
        ]),
        problem: { solver: "equation" },
    });
};

/* ───────────── Biquadratic, possibly shifted: (x − h)⁴ + B(x − h)² + C = 0 ───────────── */

/** "B·u" with the coefficient written the usual way: "- 4(x - 4)^2", "+ (x + 2)^2". */
const term = (c: number, body: string) => (c === 0 ? "" : ` ${c < 0 ? "-" : "+"} ${Math.abs(c) === 1 && body ? "" : Math.abs(c)}${body}`);

const biquadratic: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const h = rng() < 0.35 ? 0 : nonzero(rng, -5, 5);
    const { t1, t2 } = until(rng, (g) => ({
        t1: int(g, 1, 10),
        t2: g() < 0.6 ? -int(g, 1, 9) : int(g, 1, 10),
    }), (x) => x.t1 !== x.t2 && x.t1 + x.t2 !== 0);
    const B = -(t1 + t2);
    const C = t1 * t2;
    const u = paren(h);
    const equation = `${u}^4${term(B, `${u}^2`)}${term(C, "")} = 0`;
    const positive = [t1, t2].filter((v) => v > 0);
    const ends = positive.flatMap((tv) => [rootEnd(h, -1, tv), rootEnd(h, 1, tv)]);
    const roots = ends.map((e) => e.value);
    const tName = `t = ${u}^2`;

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(equation),
        intuition: {
            essence: L(
                `Уравнение квадратное относительно $${u}^2$: сделайте замену $${tName}$.`,
                `Теңдеме $${u}^2$ге карата квадраттык: $${tName}$ алмаштыруусун жасаңыз.`,
            ),
            focus: L(
                `Получится $t^2${term(B, "t")}${term(C, "")} = 0$. Найдите $t$, затем вернитесь к $x$.`,
                `$t^2${term(B, "t")}${term(C, "")} = 0$ чыгат. $t$ны таап, андан кийин $x$ке кайтыңыз.`,
            ),
            attention: L(
                `$t = ${u}^2$ не может быть отрицательным. Из $${u}^2 = t$ получается два корня: $x = ${h === 0 ? "" : `${h} `}\\pm\\sqrt{t}$.`,
                `$t = ${u}^2$ терс боло албайт. $${u}^2 = t$ теңдемесинен эки тамыр чыгат: $x = ${h === 0 ? "" : `${h} `}\\pm\\sqrt{t}$.`,
            ),
            solution: L(
                `Пусть $${tName} \\ge 0$: $t^2${term(B, "t")}${term(C, "")} = 0$, $t = ${t1}$ или $t = ${t2}$.${t2 < 0 ? ` Значение $t = ${t2}$ не подходит.` : ""} ${positive.map((tv) => `$${u}^2 = ${tv}$`).join(", ")}: $x = ${texList(ends)}$. Ответ: ${texList(ends).replace(/\\sqrt\{(\d+)\}/g, "√$1").replace(/-/g, "−")}.`,
                `$${tName} \\ge 0$ болсун: $t^2${term(B, "t")}${term(C, "")} = 0$, $t = ${t1}$ же $t = ${t2}$.${t2 < 0 ? ` $t = ${t2}$ мааниси туура келбейт.` : ""} ${positive.map((tv) => `$${u}^2 = ${tv}$`).join(", ")}: $x = ${texList(ends)}$. Жообу: ${texList(ends).replace(/\\sqrt\{(\d+)\}/g, "√$1").replace(/-/g, "−")}.`,
            ),
        },
        answer: setAnswer(roots, [
            mistake(positive,
                `Это значения $t = ${u}^2$, а не $x$. Осталось решить уравнения $${u}^2 = t$.`,
                `Булар $x$тин эмес, $t = ${u}^2$тин маанилери. $${u}^2 = t$ теңдемелерин чыгаруу калды.`),
            ...(t2 < 0 ? [mistake([t1, t2],
                `$${t2}$ и $${t1}$ — это значения $t$. Кроме того, $t = ${u}^2$ не бывает отрицательным.`,
                `$${t2}$ жана $${t1}$ — $t$нын маанилери. Мындан тышкары, $t = ${u}^2$ терс болбойт.`)] : []),
            ...(h !== 0 ? [mistake(positive.flatMap((tv) => [-Math.sqrt(tv), Math.sqrt(tv)]),
                `Найдено $x = \\pm\\sqrt{t}$, но $t = ${u}^2$: к корню нужно прибавить ${h}.`,
                `$x = \\pm\\sqrt{t}$ табылды, бирок $t = ${u}^2$: тамырга ${h} кошуу керек.`)] : []),
            mistake(positive.map((tv) => rootEnd(h, 1, tv).value),
                "Из уравнения вида $u^2 = t$ получается два корня, $\\pm\\sqrt{t}$; потеряны корни со знаком минус.",
                "$u^2 = t$ түрүндөгү теңдемеден эки тамыр чыгат, $\\pm\\sqrt{t}$; минус белгиси бар тамырлар жоголгон."),
        ], EXACT_FORMAT),
        problem: { solver: "equation" },
    });
};

/* ───────────── Reciprocal substitution: 1/(x − h)² + p/(x − h) + q = 0 ───────────── */

const reciprocal: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const h = rng() < 0.4 ? 0 : nonzero(rng, -4, 4);
    const { t1, t2 } = until(rng, (g) => ({ t1: nonzero(g, -9, 9), t2: nonzero(g, -9, 9) }), (x) => x.t1 !== x.t2 && x.t1 + x.t2 !== 0 && Math.abs(x.t1) + Math.abs(x.t2) > 3);
    const p = -(t1 + t2);
    const q = t1 * t2;
    const u = shifted(h);
    const second = p === 0 ? "" : ` ${p < 0 ? "-" : "+"} \\dfrac{${Math.abs(p)}}{${u}}`;
    const equation = `\\dfrac{1}{${paren(h)}^2}${second} ${q < 0 ? "-" : "+"} ${Math.abs(q)} = 0`;
    const ends = [t1, t2].map((tv) => end(h * tv + 1, tv));
    const roots = ends.map((e) => e.value);

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_EQ(equation),
        intuition: {
            essence: L(
                `Дробь $\\dfrac{1}{${u}}$ встречается в первой степени и в квадрате: замена $t = \\dfrac{1}{${u}}$ делает уравнение квадратным.`,
                `$\\dfrac{1}{${u}}$ бөлчөгү биринчи даражада жана квадратта кездешет: $t = \\dfrac{1}{${u}}$ алмаштыруусу теңдемени квадраттык кылат.`,
            ),
            focus: L(
                `С заменой: $t^2${term(p, "t")}${term(q, "")} = 0$. Найдите $t$, затем $x$ из $\\dfrac{1}{${u}} = t$.`,
                `Алмаштыруу менен: $t^2${term(p, "t")}${term(q, "")} = 0$. $t$ны таап, андан кийин $x$ти $\\dfrac{1}{${u}} = t$ теңдемесинен табыңыз.`,
            ),
            attention: L(
                `Обратный переход: $${u} = \\dfrac{1}{t}$, а не $${u} = t$.`,
                `Кайра өтүү: $${u} = \\dfrac{1}{t}$, $${u} = t$ эмес.`,
            ),
            solution: L(
                `$t^2${term(p, "t")}${term(q, "")} = 0$, $t = ${t1}$ или $t = ${t2}$. Тогда $${u} = ${frac(1, t1)}$ или $${u} = ${frac(1, t2)}$, то есть $x = ${texList(ends)}$. Ответ: ${[...ends].sort((a, b) => a.value - b.value).map((e) => e.tex.replace(/\\dfrac\{(\d+)\}\{(\d+)\}/, "$1/$2").replace("-", "−")).join("; ")}.`,
                `$t^2${term(p, "t")}${term(q, "")} = 0$, $t = ${t1}$ же $t = ${t2}$. Анда $${u} = ${frac(1, t1)}$ же $${u} = ${frac(1, t2)}$, башкача айтканда $x = ${texList(ends)}$. Жообу: ${[...ends].sort((a, b) => a.value - b.value).map((e) => e.tex.replace(/\\dfrac\{(\d+)\}\{(\d+)\}/, "$1/$2").replace("-", "−")).join("; ")}.`,
            ),
        },
        answer: setAnswer(roots, [
            mistake([t1, t2], "Это значения $t$, а не $x$. Вернитесь к $x$: $x = h + \\dfrac{1}{t}$.", "Булар $x$тин эмес, $t$нын маанилери. $x$ке кайтыңыз: $x = h + \\dfrac{1}{t}$."),
            ...(h !== 0 ? [mistake([h + t1, h + t2], `Обратный переход сделан неверно: $${u} = \\dfrac{1}{t}$, а не $t$.`, `Кайра өтүү туура эмес жасалган: $${u} = \\dfrac{1}{t}$, $t$ эмес.`)] : []),
        ], EXACT_FORMAT),
        problem: { solver: "equation" },
    });
};

/* ───────────── Systems ───────────── */

const pairOf = (x: number, y: number, xq = 1): [End, End] => [end(x, xq), end(y)];

const systemAdd: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const a = int(rng, 1, 6);
    const c = int(rng, 1, 6);
    const k = int(rng, 1, 4);
    const y0 = until(rng, (g) => int(g, -9, 9), (v) => Math.abs(v) !== k && v !== 0);
    const b = a * k * k + y0;
    const d = c * k * k - y0;
    const first = `${texPoly([a, 0, 0])} + y = ${b}`;
    const second = `${texPoly([c, 0, 0])} - y = ${d}`;
    const correct = pairsOption([pairOf(k, y0), pairOf(-k, y0)]);
    const wrong: WrongOption[] = [
        { text: pairsOption([pairOf(k, y0)]), explanation: L(`Потеряно решение с $x = ${-k}$: из $x^2 = ${k * k}$ следует $x = \\pm ${k}$.`, `$x = ${-k}$ болгон чыгарылыш жоголгон: $x^2 = ${k * k}$ болсо, $x = \\pm ${k}$.`) },
        { text: pairsOption([pairOf(k, y0), pairOf(-k, -y0)]), explanation: L(`$y$ выражается через $x^2$, поэтому для $x = ${k}$ и $x = ${-k}$ он одинаков: $y = ${y0}$.`, `$y$ $x^2$ аркылуу туюнтулат, ошондуктан $x = ${k}$ жана $x = ${-k}$ үчүн ал бирдей: $y = ${y0}$.`) },
        { text: pairsOption([pairOf(y0, k), pairOf(y0, -k)]), explanation: L("Перепутаны координаты: в паре первым записывается $x$, вторым — $y$.", "Координаталар чаташып кеткен: жупта биринчи $x$, экинчи $y$ жазылат.") },
        { text: pairsOption([pairOf(k * k, y0)]), explanation: L(`$${k * k}$ — это $x^2$, а не $x$.`, `$${k * k}$ — бул $x$ эмес, $x^2$.`) },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_SYSTEM(first, second),
        intuition: {
            essence: L(
                "В уравнениях $y$ стоит с противоположными знаками: при сложении он исчезает.",
                "Теңдемелерде $y$ карама-каршы белгилер менен турат: кошкондо ал жоголот.",
            ),
            focus: L(
                `Сложите уравнения: $${a + c}x^2 = ${b + d}$. Найдите $x$, затем $y$ из первого уравнения.`,
                `Теңдемелерди кошуңуз: $${a + c}x^2 = ${b + d}$. $x$ти таап, андан кийин $y$ти биринчи теңдемеден табыңыз.`,
            ),
            attention: L(
                "Уравнение $x^2 = k^2$ имеет два корня, поэтому у системы два решения. Каждое решение — пара чисел.",
                "$x^2 = k^2$ теңдемесинин эки тамыры бар, ошондуктан системанын эки чыгарылышы бар. Ар бир чыгарылыш — сандардын жубу.",
            ),
            solution: L(
                `Сложив уравнения, получим $${a + c}x^2 = ${b + d}$, $x^2 = ${k * k}$, $x = \\pm ${k}$. Из первого уравнения $y = ${b} - ${a === 1 ? "" : a}x^2 = ${b} - ${a * k * k} = ${y0}$. Ответ: $(${k}; ${y0})$, $(${-k}; ${y0})$.`,
                `Теңдемелерди кошуп, $${a + c}x^2 = ${b + d}$, $x^2 = ${k * k}$, $x = \\pm ${k}$ алабыз. Биринчи теңдемеден $y = ${b} - ${a === 1 ? "" : a}x^2 = ${b} - ${a * k * k} = ${y0}$. Жообу: $(${k}; ${y0})$, $(${-k}; ${y0})$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "system" },
    });
};

const systemSubstitute: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { a, b } = until(rng, (g) => ({ a: int(g, 2, 6), b: nonzero(g, -9, 9) }), (v) => v.a !== v.b);
    const first = `${texPoly([a, -b, 0])} = y`;
    const second = `${texPoly([a, -b])} = y`;
    const x1 = end(b, a);
    const correct = pairsOption([[x1, end(0)], pairOf(1, a - b)]);
    const wrong: WrongOption[] = [
        { text: pairsOption([pairOf(1, a - b)]), explanation: L(`Потеряно решение: при делении на $${texPoly([a, -b])}$ пропал случай $${texPoly([a, -b])} = 0$, то есть $x = ${x1.tex}$.`, `Чыгарылыш жоголгон: $${texPoly([a, -b])}$ туюнтмасына бөлгөндө $${texPoly([a, -b])} = 0$, башкача айтканда $x = ${x1.tex}$ учуру жоголду.`) },
        { text: pairsOption([[x1, end(0)]]), explanation: L("Потеряно решение с $x = 1$: оба множителя произведения могут быть равны нулю.", "$x = 1$ болгон чыгарылыш жоголгон: көбөйтүндүнүн эки көбөйтүүчүсү тең нөл болушу мүмкүн.") },
        { text: pairsOption([[x1, end(0)], pairOf(1, 0)]), explanation: L(`При $x = 1$ значение $y$ находится подстановкой: $y = ${a} - ${b < 0 ? `(${b})` : b} = ${a - b}$.`, `$x = 1$ болгондо $y$ ордуна коюу менен табылат: $y = ${a} - ${b < 0 ? `(${b})` : b} = ${a - b}$.`) },
        { text: pairsOption([[end(-b, a), end(0)], pairOf(1, a - b)]), explanation: L(`Ошибка в знаке: $${texPoly([a, -b])} = 0$ при $x = ${x1.tex}$.`, `Белгиде ката: $${texPoly([a, -b])} = 0$ болот, качан $x = ${x1.tex}$.`) },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_SYSTEM(first, second),
        intuition: {
            essence: L(
                "Обе правые части равны $y$, значит, левые части равны между собой.",
                "Эки оң жагы тең $y$ке барабар, демек сол жактары өз ара барабар.",
            ),
            focus: L(
                `$${texPoly([a, -b, 0])} = ${texPoly([a, -b])}$. Слева можно вынести $x$: $x(${texPoly([a, -b])}) = ${texPoly([a, -b])}$.`,
                `$${texPoly([a, -b, 0])} = ${texPoly([a, -b])}$. Сол жагынан $x$ти чыгарууга болот: $x(${texPoly([a, -b])}) = ${texPoly([a, -b])}$.`,
            ),
            attention: L(
                `Не делите на $${texPoly([a, -b])}$ — перенесите всё влево и вынесите общий множитель.`,
                `$${texPoly([a, -b])}$ туюнтмасына бөлбөңүз — баарын солго өткөрүп, жалпы көбөйтүүчүнү чыгарыңыз.`,
            ),
            solution: L(
                `$(${texPoly([a, -b])})(x - 1) = 0$. Если $x = ${x1.tex}$, то $y = 0$. Если $x = 1$, то $y = ${a - b}$. Ответ: $(${x1.tex}; 0)$, $(1; ${a - b})$.`,
                `$(${texPoly([a, -b])})(x - 1) = 0$. Эгер $x = ${x1.tex}$ болсо, $y = 0$. Эгер $x = 1$ болсо, $y = ${a - b}$. Жообу: $(${x1.tex}; 0)$, $(1; ${a - b})$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "system" },
    });
};

const systemProportional: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { a, b, k, m } = until(rng, (g) => ({ a: int(g, 1, 6), b: int(g, 1, 6), k: int(g, 2, 5), m: int(g, 1, 5) }), (v) => v.a !== v.b && v.k !== v.m);
    const c = a * k * k + b * m * m;
    const first = `${texPoly([a, 0, 0])} + ${texPoly([b, 0, 0], "y")} = ${c}`;
    const second = `${texPoly([k * a, 0, 0])} + ${texPoly([k * b, 0, 0], "y")} = ${c}x`;
    const correct = pairsOption([pairOf(k, m), pairOf(k, -m)]);
    const wrong: WrongOption[] = [
        { text: pairsOption([pairOf(k, m)]), explanation: L(`Из $y^2 = ${m * m}$ следует $y = \\pm ${m}$: потеряно второе решение.`, `$y^2 = ${m * m}$ болсо, $y = \\pm ${m}$: экинчи чыгарылыш жоголгон.`) },
        { text: pairsOption([pairOf(k, m), pairOf(k, -m), pairOf(-k, m), pairOf(-k, -m)]), explanation: L(`$x$ находится однозначно из второго уравнения: $x = ${k}$. Значение $x = ${-k}$ ему не удовлетворяет.`, `$x$ экинчи теңдемеден бир маанилүү табылат: $x = ${k}$. $x = ${-k}$ мааниси ага туура келбейт.`) },
        { text: pairsOption([pairOf(m, k), pairOf(-m, k)]), explanation: L("Перепутаны координаты: в паре первым записывается $x$.", "Координаталар чаташкан: жупта биринчи $x$ жазылат.") },
        { text: pairsOption([pairOf(k, m * m)]), explanation: L(`$${m * m}$ — это $y^2$, а не $y$.`, `$${m * m}$ — бул $y$ эмес, $y^2$.`) },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_SYSTEM(first, second),
        intuition: {
            essence: L(
                `Левая часть второго уравнения — это левая часть первого, умноженная на ${k}.`,
                `Экинчи теңдеменин сол жагы — биринчисинин ${k}ке көбөйтүлгөн сол жагы.`,
            ),
            focus: L(
                `Второе уравнение можно записать как $${k}(${first.split(" = ")[0]}) = ${c}x$ и подставить первое: $${k}\\cdot ${c} = ${c}x$.`,
                `Экинчи теңдемени $${k}(${first.split(" = ")[0]}) = ${c}x$ деп жазып, биринчисин ордуна коюуга болот: $${k}\\cdot ${c} = ${c}x$.`,
            ),
            attention: L(
                "После того как найден $x$, у $y$ будет два значения с разными знаками: оба дают решения системы.",
                "$x$ табылгандан кийин $y$тин белгилери ар башка эки мааниси болот: экөө тең системанын чыгарылыштарын берет.",
            ),
            solution: L(
                `$${k}\\cdot ${c} = ${c}x$, $x = ${k}$. Подставим в первое уравнение: $${a * k * k} + ${b === 1 ? "" : b}y^2 = ${c}$, $y^2 = ${m * m}$, $y = \\pm ${m}$. Ответ: $(${k}; ${m})$, $(${k}; ${-m})$.`,
                `$${k}\\cdot ${c} = ${c}x$, $x = ${k}$. Биринчи теңдемеге коёбуз: $${a * k * k} + ${b === 1 ? "" : b}y^2 = ${c}$, $y^2 = ${m * m}$, $y = \\pm ${m}$. Жообу: $(${k}; ${m})$, $(${k}; ${-m})$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "system" },
    });
};

/* ───────────── Inequalities ───────────── */

const sqrtTex = (c: number) => {
    const r = Math.round(Math.sqrt(c));
    return r * r === c ? String(r) : `\\sqrt{${c}}`;
};

const negativeFraction: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const A = int(rng, 2, 20);
    const h = nonzero(rng, -6, 6);
    // A square-free radicand (√5, not √8 = 2√2) or, now and then, a perfect square.
    const c = rng() < 0.2 ? pick(rng, [4, 9]) : pick(rng, [2, 3, 5, 6, 7, 10, 11]);
    const lo = rootEnd(h, -1, c);
    const hi = rootEnd(h, 1, c);
    const inside: Piece[] = [{ from: lo, to: hi }];
    const correct = setOption(inside);
    const wrong: WrongOption[] = [
        { text: setOption([{ from: lo, to: hi, fromClosed: true, toClosed: true }]), explanation: L(`При $${paren(h)}^2 = ${c}$ знаменатель равен нулю: концы промежутка не входят.`, `$${paren(h)}^2 = ${c}$ болгондо бөлүм нөлгө барабар: аралыктын учтары кирбейт.`) },
        { text: setOption([{ to: lo }, { from: hi }]), explanation: L("Числитель отрицателен, поэтому дробь неотрицательна при отрицательном знаменателе, а не при положительном.", "Алым терс, ошондуктан бөлчөк бөлүм оң эмес, терс болгондо терс эмес болот.") },
        { text: setOption([{ from: rootEnd(-h, -1, c), to: rootEnd(-h, 1, c) }]), explanation: L(`Перепутан знак: $${paren(h)}^2 < ${c}$ означает $${lo.tex} < x < ${hi.tex}$.`, `Белги чаташкан: $${paren(h)}^2 < ${c}$ дегени $${lo.tex} < x < ${hi.tex}$.`) },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_INEQ(`\\dfrac{-${A}}{${paren(h)}^2 - ${c}} \\ge 0`),
        intuition: {
            essence: L(
                `Числитель $-${A}$ всегда отрицателен. Знак дроби целиком определяется знаменателем.`,
                `$-${A}$ алымы дайыма терс. Бөлчөктүн белгиси толугу менен бөлүм менен аныкталат.`,
            ),
            focus: L(
                "Дробь с отрицательным числителем неотрицательна, только когда знаменатель отрицателен. Равной нулю она не бывает.",
                "Алымы терс бөлчөк бөлүм терс болгондо гана терс эмес болот. Ал нөлгө эч качан барабар болбойт.",
            ),
            attention: L(
                "Знаменатель не может быть равен нулю: концы промежутка в ответ не входят, хотя знак нестрогий.",
                "Бөлүм нөлгө барабар боло албайт: белги катуу эмес болсо да, аралыктын учтары жоопко кирбейт.",
            ),
            solution: L(
                `$${paren(h)}^2 - ${c} < 0$, $${paren(h)}^2 < ${c}$, $-${sqrtTex(c)} < ${shifted(h)} < ${sqrtTex(c)}$, то есть $${lo.tex} < x < ${hi.tex}$. Ответ: $(${lo.tex}; ${hi.tex})$.`,
                `$${paren(h)}^2 - ${c} < 0$, $${paren(h)}^2 < ${c}$, $-${sqrtTex(c)} < ${shifted(h)} < ${sqrtTex(c)}$, башкача айтканда $${lo.tex} < x < ${hi.tex}$. Жообу: $(${lo.tex}; ${hi.tex})$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality" },
    });
};

const commonRoot: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const a = nonzero(rng, -9, 9);
    const b = pick(rng, [2, 3, 5, 6, 7, 10, 11, 13, 14, 15]);
    const lo = end(a);
    const hi = rootEnd(a, 1, b);
    const correct = setOption([{ from: lo, to: hi }]);
    const wrong: WrongOption[] = [
        { text: setOption([{ to: hi }]), explanation: L(`Делить на $${paren(a)}$ нельзя: его знак неизвестен. При $x < ${a}$ знак неравенства поменялся бы.`, `$${paren(a)}$ туюнтмасына бөлүүгө болбойт: анын белгиси белгисиз. $x < ${a}$ болгондо барабарсыздыктын белгиси өзгөрмөк.`) },
        { text: setOption([{ to: lo }, { from: hi }]), explanation: L("Перепутан знак: произведение $(x - a)(x - a - \\sqrt{b})$ отрицательно между корнями, а не вне их.", "Белги чаташкан: $(x - a)(x - a - \\sqrt{b})$ көбөйтүндүсү тамырлардын ортосунда терс, сыртында эмес.") },
        { text: setOption([{ from: lo, to: hi, fromClosed: true, toClosed: true }]), explanation: L("Неравенство строгое: концы промежутка не входят.", "Барабарсыздык катуу: аралыктын учтары кирбейт.") },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_INEQ(`${paren(a)}^2 < \\sqrt{${b}}${paren(a)}`),
        intuition: {
            essence: L(
                `В обеих частях есть множитель $${paren(a)}$. Перенесите всё влево и вынесите его.`,
                `Эки жагында тең $${paren(a)}$ көбөйтүүчүсү бар. Баарын солго өткөрүп, аны сыртка чыгарыңыз.`,
            ),
            focus: L(
                `$${paren(a)}\\big(${shifted(a)} - \\sqrt{${b}}\\big) < 0$: произведение двух множителей отрицательно, когда их знаки разные.`,
                `$${paren(a)}\\big(${shifted(a)} - \\sqrt{${b}}\\big) < 0$: эки көбөйтүүчүнүн көбөйтүндүсү алардын белгилери ар башка болгондо терс.`,
            ),
            attention: L(
                `Сокращать на $${paren(a)}$ нельзя: при отрицательном множителе знак неравенства меняется.`,
                `$${paren(a)}$ туюнтмасына кыскартууга болбойт: көбөйтүүчү терс болгондо барабарсыздыктын белгиси өзгөрөт.`,
            ),
            solution: L(
                `$${paren(a)}\\big(${shifted(a)} - \\sqrt{${b}}\\big) < 0$. Корни $x = ${a}$ и $x = ${hi.tex}$; парабола с ветвями вверх отрицательна между корнями. Ответ: $(${lo.tex}; ${hi.tex})$.`,
                `$${paren(a)}\\big(${shifted(a)} - \\sqrt{${b}}\\big) < 0$. Тамырлары $x = ${a}$ жана $x = ${hi.tex}$; бутактары жогору караган парабола тамырлардын ортосунда терс. Жообу: $(${lo.tex}; ${hi.tex})$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality" },
    });
};

/** Intervals where a product of distinct linear factors has the wanted sign, ends included. */
const signSet = (roots: number[], leading: 1 | -1, wantPositive: boolean, closed: boolean): Piece[] => {
    const r = [...roots].sort((a, b) => a - b);
    const pieces: Piece[] = [];
    // Interval i lies between r[i − 1] and r[i]; to the right of all roots the sign is `leading`.
    for (let i = 0; i <= r.length; i++) {
        const above = r.length - i;
        const sign = leading * (above % 2 === 0 ? 1 : -1);
        if ((sign > 0) !== wantPositive) continue;
        pieces.push({
            from: i > 0 ? end(r[i - 1]) : undefined,
            to: i < r.length ? end(r[i]) : undefined,
            fromClosed: closed && i > 0,
            toClosed: closed && i < r.length,
        });
    }
    return pieces;
};

const productInequality: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const twoQuadratics = rng() < 0.65;
    const ge = rng() < 0.5;
    const sign = ge ? "\\ge" : "\\le";
    let roots: number[];
    let left: string;
    let leading: 1 | -1 = 1;
    let factors: string;
    if (twoQuadratics) {
        roots = until(rng, (g) => [int(g, -9, 9), int(g, -9, 9), int(g, -9, 9), int(g, -9, 9)], (r) => new Set(r).size === 4);
        const [p, q, s, u] = roots;
        const f1 = texPoly([1, -(p + q), p * q]);
        const f2 = texPoly([1, -(s + u), s * u]);
        left = `(${f1})(${f2})`;
        factors = `$${f1} = 0$: $x = ${Math.min(p, q)}$, $x = ${Math.max(p, q)}$; $${f2} = 0$: $x = ${Math.min(s, u)}$, $x = ${Math.max(s, u)}$`;
    } else {
        roots = until(rng, (g) => [int(g, -8, 8), int(g, -9, 9), int(g, -9, 9)], (r) => new Set(r).size === 3);
        const [c, p, q] = roots;
        const f2 = texPoly([1, -(p + q), p * q]);
        left = `(${c} - x)(${f2})`;
        leading = -1;
        factors = `$${c} - x = 0$: $x = ${c}$; $${f2} = 0$: $x = ${Math.min(p, q)}$, $x = ${Math.max(p, q)}$`;
    }
    const sorted = [...roots].sort((a, b) => a - b);
    const truth = signSet(roots, leading, ge, true);
    const correct = setOption(truth);
    const wrong: WrongOption[] = [
        { text: setOption(signSet(roots, leading, !ge, true)), explanation: L("Перепутаны знаки на промежутках. Определите знак на крайнем правом промежутке, подставив большое $x$, а дальше знаки чередуются.", "Аралыктардагы белгилер чаташкан. Чоң $x$ти коюп, эң оң жактагы аралыктын белгисин аныктаңыз, андан ары белгилер алмашып турат.") },
        { text: setOption(signSet(roots, leading, ge, false)), explanation: L("Неравенство нестрогое: точки, где произведение равно нулю, входят в ответ.", "Барабарсыздык катуу эмес: көбөйтүндү нөлгө барабар болгон чекиттер жоопко кирет.") },
        ...(leading < 0 ? [{ text: setOption(signSet(roots, 1, ge, true)), explanation: L(`Множитель $(${roots[0]} - x)$ отрицателен при больших $x$: на крайнем правом промежутке произведение отрицательно.`, `$(${roots[0]} - x)$ көбөйтүүчүсү чоң $x$те терс: эң оң жактагы аралыкта көбөйтүндү терс.`) }] : []),
        { text: setOption([{ from: end(sorted[0]), to: end(sorted[sorted.length - 1]), fromClosed: true, toClosed: true }]), explanation: L("Знак произведения меняется в каждом корне, поэтому ответ не может быть одним промежутком между крайними корнями.", "Көбөйтүндүнүн белгиси ар бир тамырда өзгөрөт, ошондуктан жооп четки тамырлардын ортосундагы бир аралык боло албайт.") },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: SOLVE_INEQ(`${left} ${sign} 0`),
        intuition: {
            essence: L(
                "Произведение уже разложено на множители: это прямая задача на метод интервалов.",
                "Көбөйтүндү көбөйтүүчүлөргө ажыратылган: бул интервалдар методуна түз маселе.",
            ),
            focus: L(
                "Найдите корни каждого множителя, отметьте их на прямой и расставьте знаки произведения на промежутках.",
                "Ар бир көбөйтүүчүнүн тамырларын таап, аларды түз сызыкка белгилеп, аралыктарда көбөйтүндүнүн белгилерин коюңуз.",
            ),
            attention: L(
                `${leading < 0 ? `Множитель $(${roots[0]} - x)$ при больших $x$ отрицателен — знак справа будет «−». ` : ""}Знак нестрогий: корни входят в ответ.`,
                `${leading < 0 ? `$(${roots[0]} - x)$ көбөйтүүчүсү чоң $x$те терс — оң жактагы белги «−» болот. ` : ""}Белги катуу эмес: тамырлар жоопко кирет.`,
            ),
            solution: L(
                `Корни: ${factors}. Точки $${sorted.join("$, $")}$ делят прямую на промежутки; справа знак «${leading > 0 ? "+" : "−"}», дальше знаки чередуются. Нужен знак «${ge ? "+" : "−"}» вместе с корнями. Ответ: $${correct.ru.slice(1, -1)}$.`,
                `Тамырлар: ${factors}. $${sorted.join("$, $")}$ чекиттери түз сызыкты аралыктарга бөлөт; оң жакта белги «${leading > 0 ? "+" : "−"}», андан ары белгилер алмашат. Тамырлар менен кошо «${ge ? "+" : "−"}» белгиси керек. Жообу: $${correct.ru.slice(1, -1)}$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality" },
    });
};

const rationalInequality: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const form = pick(rng, ["square-over", "square-over", "k-over-x", "reciprocals"] as const);
    let tex: string;
    let truth: Piece[];
    let wrong: WrongOption[];
    let steps: Localized;

    if (form === "square-over") {
        // x²/(x − a) ≤ x  ⇔  ax/(x − a) ≤ 0
        const a = int(rng, 1, 9);
        const le = rng() < 0.7;
        tex = `\\dfrac{x^2}{${shifted(a)}} ${le ? "\\le" : "\\ge"} x`;
        truth = le ? [{ from: end(0), to: end(a), fromClosed: true }] : [{ to: end(0), toClosed: true }, { from: end(a) }];
        wrong = [
            { text: setOption(le ? [{ to: end(0), toClosed: true }] : [{ from: end(0), fromClosed: true }]), explanation: L(`Обе части умножены на $${shifted(a)}$ без учёта его знака. При $x < ${a}$ знак неравенства меняется.`, `Эки жагы $${shifted(a)}$ туюнтмасынын белгиси эске алынбай көбөйтүлгөн. $x < ${a}$ болгондо барабарсыздыктын белгиси өзгөрөт.`) },
            { text: setOption(le ? [{ from: end(0), to: end(a), fromClosed: true, toClosed: true }] : [{ to: end(0), toClosed: true }, { from: end(a), fromClosed: true }]), explanation: L(`При $x = ${a}$ знаменатель равен нулю: эта точка в ответ не входит.`, `$x = ${a}$ болгондо бөлүм нөлгө барабар: бул чекит жоопко кирбейт.`) },
            { text: setOption(le ? [{ to: end(0), toClosed: true }, { from: end(a) }] : [{ from: end(0), to: end(a), fromClosed: true }]), explanation: L("Перепутаны знаки дроби на промежутках.", "Аралыктардагы бөлчөктүн белгилери чаташкан.") },
        ];
        steps = L(
            `$\\dfrac{x^2}{${shifted(a)}} - x ${le ? "\\le" : "\\ge"} 0$, $\\dfrac{x^2 - x(${shifted(a)})}{${shifted(a)}} ${le ? "\\le" : "\\ge"} 0$, $\\dfrac{${a}x}{${shifted(a)}} ${le ? "\\le" : "\\ge"} 0$. Нули: $x = 0$ (входит) и $x = ${a}$ (не входит).`,
            `$\\dfrac{x^2}{${shifted(a)}} - x ${le ? "\\le" : "\\ge"} 0$, $\\dfrac{x^2 - x(${shifted(a)})}{${shifted(a)}} ${le ? "\\le" : "\\ge"} 0$, $\\dfrac{${a}x}{${shifted(a)}} ${le ? "\\le" : "\\ge"} 0$. Нөлдөрү: $x = 0$ (кирет) жана $x = ${a}$ (кирбейт).`,
        );
    } else if (form === "k-over-x") {
        // x ≤ k²/x  ⇔  (x² − k²)/x ≤ 0
        const k = int(rng, 1, 9);
        const le = rng() < 0.6;
        tex = `x ${le ? "\\le" : "\\ge"} \\dfrac{${k * k}}{x}`;
        truth = le ? [{ to: end(-k), toClosed: true }, { from: end(0), to: end(k), toClosed: true }] : [{ from: end(-k), to: end(0), fromClosed: true }, { from: end(k), fromClosed: true }];
        wrong = [
            { text: setOption(le ? [{ from: end(-k), to: end(k), fromClosed: true, toClosed: true }] : [{ to: end(-k), toClosed: true }, { from: end(k), fromClosed: true }]), explanation: L("Обе части умножены на $x$ без учёта знака: при $x < 0$ знак неравенства меняется.", "Эки жагы $x$ке белгиси эске алынбай көбөйтүлгөн: $x < 0$ болгондо барабарсыздыктын белгиси өзгөрөт.") },
            { text: setOption(le ? [{ to: end(-k), toClosed: true }, { from: end(0), to: end(k), fromClosed: true, toClosed: true }] : [{ from: end(-k), to: end(0), fromClosed: true, toClosed: true }, { from: end(k), fromClosed: true }]), explanation: L("При $x = 0$ дробь не определена: ноль в ответ не входит.", "$x = 0$ болгондо бөлчөк аныкталган эмес: нөл жоопко кирбейт.") },
            { text: setOption(le ? [{ from: end(-k), to: end(0), fromClosed: true }, { from: end(k), fromClosed: true }] : [{ to: end(-k), toClosed: true }, { from: end(0), to: end(k), toClosed: true }]), explanation: L("Перепутаны знаки дроби на промежутках.", "Аралыктардагы бөлчөктүн белгилери чаташкан.") },
        ];
        steps = L(
            `$x - \\dfrac{${k * k}}{x} ${le ? "\\le" : "\\ge"} 0$, $\\dfrac{(x - ${k})(x + ${k})}{x} ${le ? "\\le" : "\\ge"} 0$. Нули числителя $\\pm ${k}$ входят, ноль знаменателя $x = 0$ — нет.`,
            `$x - \\dfrac{${k * k}}{x} ${le ? "\\le" : "\\ge"} 0$, $\\dfrac{(x - ${k})(x + ${k})}{x} ${le ? "\\le" : "\\ge"} 0$. Алымдын нөлдөрү $\\pm ${k}$ кирет, бөлүмдүн нөлү $x = 0$ — кирбейт.`,
        );
    } else {
        // 1/x ≥ 1/(x − a)  ⇔  −a/(x(x − a)) ≥ 0  ⇔  x(x − a) < 0 for a > 0
        const a = int(rng, 1, 9);
        tex = `\\dfrac{1}{x} \\ge \\dfrac{1}{${shifted(a)}}`;
        truth = [{ from: end(0), to: end(a) }];
        wrong = [
            { text: setOption([]), explanation: L("Перемножение «крест-накрест» допустимо, только если оба знаменателя положительны. Решайте через разность дробей.", "«Кайчылаштыра» көбөйтүү эки бөлүм тең оң болгондо гана туура. Бөлчөктөрдүн айырмасы аркылуу чыгарыңыз.") },
            { text: setOption([{ from: end(0), to: end(a), fromClosed: true, toClosed: true }]), explanation: L(`При $x = 0$ и $x = ${a}$ знаменатели равны нулю: эти точки не входят.`, `$x = 0$ жана $x = ${a}$ болгондо бөлүмдөр нөлгө барабар: бул чекиттер кирбейт.`) },
            { text: setOption([{ to: end(0) }, { from: end(a) }]), explanation: L(`Дробь $\\dfrac{-${a}}{x(${shifted(a)})}$ неотрицательна, когда знаменатель отрицателен, то есть между нулями.`, `$\\dfrac{-${a}}{x(${shifted(a)})}$ бөлчөгү бөлүм терс болгондо, башкача айтканда нөлдөрдүн ортосунда терс эмес.`) },
        ];
        steps = L(
            `$\\dfrac{1}{x} - \\dfrac{1}{${shifted(a)}} \\ge 0$, $\\dfrac{${shifted(a)} - x}{x(${shifted(a)})} \\ge 0$, $\\dfrac{-${a}}{x(${shifted(a)})} \\ge 0$. Числитель отрицателен, значит, знаменатель должен быть отрицательным: $x(${shifted(a)}) < 0$.`,
            `$\\dfrac{1}{x} - \\dfrac{1}{${shifted(a)}} \\ge 0$, $\\dfrac{${shifted(a)} - x}{x(${shifted(a)})} \\ge 0$, $\\dfrac{-${a}}{x(${shifted(a)})} \\ge 0$. Алым терс, демек бөлүм терс болушу керек: $x(${shifted(a)}) < 0$.`,
        );
    }
    const correct = setOption(truth);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: SOLVE_INEQ(tex),
        intuition: {
            essence: L(
                "В неравенстве есть переменная в знаменателе. Умножать на него нельзя: его знак неизвестен.",
                "Барабарсыздыкта бөлүмдө өзгөрмө бар. Ага көбөйтүүгө болбойт: анын белгиси белгисиз.",
            ),
            focus: L(
                "Перенесите всё в одну сторону, приведите к общему знаменателю и решите методом интервалов.",
                "Баарын бир жакка өткөрүп, жалпы бөлүмгө келтирип, интервалдар методу менен чыгарыңыз.",
            ),
            attention: L(
                "Нули знаменателя никогда не входят в ответ, даже если знак неравенства нестрогий.",
                "Барабарсыздыктын белгиси катуу эмес болсо да, бөлүмдүн нөлдөрү эч качан жоопко кирбейт.",
            ),
            solution: L(`${steps.ru} Ответ: $${correct.ru.slice(1, -1)}$.`, `${steps.ky} Жообу: $${correct.ru.slice(1, -1)}$.`),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality" },
    });
};

const removablePoint: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const le = rng() < 0.6;
    const holeInside = rng() < 0.85;
    const { a, b } = until(rng, (g) => ({ a: int(g, -9, 9), b: int(g, -9, 9) }), (v) => v.a !== v.b && (le ? v.a < v.b : v.a > v.b) === holeInside);
    const tex = `\\dfrac{${texPoly([1, -(a + b), a * b])}}{${shifted(a)}} ${le ? "\\le" : "\\ge"} 0`;
    // (x − a)(x − b)/(x − a) = x − b, x ≠ a
    const half: Piece[] = le ? [{ to: end(b), toClosed: true }] : [{ from: end(b), fromClosed: true }];
    const truth: Piece[] = !holeInside ? half
        : le ? [{ to: end(a) }, { from: end(a), to: end(b), toClosed: true }]
            : [{ from: end(b), to: end(a), fromClosed: true }, { from: end(a) }];
    const correct = setOption(truth);
    const wrong: WrongOption[] = [
        ...(holeInside ? [{ text: setOption(half), explanation: L(`При $x = ${a}$ знаменатель равен нулю, и эта точка должна быть исключена из ответа.`, `$x = ${a}$ болгондо бөлүм нөлгө барабар, бул чекит жооптон чыгарылышы керек.`) }] : []),
        { text: setOption(le ? [{ from: end(b), fromClosed: true }] : [{ to: end(b), toClosed: true }]), explanation: L(`Перепутан знак: после сокращения остаётся $${shifted(b)} ${le ? "\\le" : "\\ge"} 0$.`, `Белги чаташкан: кыскартуудан кийин $${shifted(b)} ${le ? "\\le" : "\\ge"} 0$ калат.`) },
        { text: setOption([{ from: end(Math.min(a, b)), to: end(Math.max(a, b)), fromClosed: true, toClosed: true }]), explanation: L("Числитель и знаменатель имеют общий множитель: сократите его, а точку, где он равен нулю, исключите.", "Алым менен бөлүмдүн жалпы көбөйтүүчүсү бар: аны кыскартып, ал нөлгө барабар болгон чекитти чыгарып салыңыз.") },
        ...(holeInside ? [{ text: setOption(le ? [{ to: end(a) }, { from: end(a), to: end(b) }] : [{ from: end(b), to: end(a) }, { from: end(a) }]), explanation: L(`Неравенство нестрогое: точка $x = ${b}$, где дробь равна нулю, входит в ответ.`, `Барабарсыздык катуу эмес: бөлчөк нөлгө барабар болгон $x = ${b}$ чекити жоопко кирет.`) }] : []),
    ];

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: SOLVE_INEQ(tex),
        intuition: {
            essence: L(
                `Числитель раскладывается на множители, один из которых совпадает со знаменателем: $${texPoly([1, -(a + b), a * b])} = (${shifted(a)})(${shifted(b)})$.`,
                `Алым көбөйтүүчүлөргө ажырайт, алардын бири бөлүм менен дал келет: $${texPoly([1, -(a + b), a * b])} = (${shifted(a)})(${shifted(b)})$.`,
            ),
            focus: L(
                `Сократите дробь: остаётся $${shifted(b)} ${le ? "\\le" : "\\ge"} 0$ при условии $x \\ne ${a}$.`,
                `Бөлчөктү кыскартыңыз: $x \\ne ${a}$ шартында $${shifted(b)} ${le ? "\\le" : "\\ge"} 0$ калат.`,
            ),
            attention: L(
                `Сокращение не отменяет ограничение: при $x = ${a}$ исходная дробь не определена.`,
                `Кыскартуу чектөөнү жокко чыгарбайт: $x = ${a}$ болгондо баштапкы бөлчөк аныкталган эмес.`,
            ),
            solution: L(
                `$\\dfrac{(${shifted(a)})(${shifted(b)})}{${shifted(a)}} = ${shifted(b)}$ при $x \\ne ${a}$. $${shifted(b)} ${le ? "\\le" : "\\ge"} 0$, $x ${le ? "\\le" : "\\ge"} ${b}$${holeInside ? `, и точку $x = ${a}$ нужно исключить` : `; точка $x = ${a}$ сюда и так не входит`}. Ответ: $${correct.ru.slice(1, -1)}$.`,
                `$x \\ne ${a}$ болгондо $\\dfrac{(${shifted(a)})(${shifted(b)})}{${shifted(a)}} = ${shifted(b)}$. $${shifted(b)} ${le ? "\\le" : "\\ge"} 0$, $x ${le ? "\\le" : "\\ge"} ${b}$${holeInside ? `, жана $x = ${a}$ чекитин чыгарып салуу керек` : `; $x = ${a}$ чекити бул жерге кирбейт`}. Жообу: $${correct.ru.slice(1, -1)}$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "inequality" },
    });
};

/* ───────────── The value of an expression under a condition ───────────── */

const expressionValue: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const alpha = int(g, 1, 9);
        const beta = int(g, 1, 9);
        const gamma = int(g, 1, 9);
        const k = int(g, 2, 9);
        return { alpha, beta, gamma, k, P: k * beta - alpha, Q: k * alpha - beta, R: int(g, 5, 60) };
    }, (x) => x.alpha !== x.beta && x.P !== 0 && x.Q !== 0);
    const { alpha, beta, gamma, k, P, Q, R } = v;
    const value = R - (k - 1) * gamma;
    const target = lin([[P, "a"], [-Q, "b"], [R, ""]]);
    const numerator = lin([[alpha, "a"], [-beta, "b"], [gamma, ""]]);
    const denominator = lin([[beta, "a"], [-alpha, "b"], [gamma, ""]]);
    const combo = lin([[P, "a"], [-Q, "b"]]);

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Найдите значение выражения $${target}$, если $\\dfrac{${numerator}}{${denominator}} = ${k}$.`,
            `Эгер $\\dfrac{${numerator}}{${denominator}} = ${k}$ болсо, $${target}$ туюнтмасынын маанисин табыңыз.`,
        ),
        intuition: {
            essence: L(
                "Найти $a$ и $b$ по отдельности нельзя, да и не нужно: из условия получается ровно та комбинация, что стоит в выражении.",
                "$a$ менен $b$ны өз-өзүнчө табууга болбойт жана кереги да жок: шарттан туюнтмада турган дал ошол айкалыш чыгат.",
            ),
            focus: L(
                `Умножьте обе части условия на знаменатель и соберите $a$ и $b$ в одной части: получится $${combo} = \\ldots$`,
                `Шарттын эки жагын бөлүмгө көбөйтүп, $a$ жана $b$ны бир жакка чогултуңуз: $${combo} = \\ldots$ чыгат.`,
            ),
            attention: L(
                "Следите за знаками при переносе слагаемых: ошибка в знаке меняет ответ.",
                "Кошулуучуларды өткөргөндө белгилерге көңүл буруңуз: белгидеги ката жоопту өзгөртөт.",
            ),
            solution: L(
                `$${numerator} = ${k}(${denominator})$, $${numerator} = ${lin([[k * beta, "a"], [-k * alpha, "b"], [k * gamma, ""]])}$, откуда $${combo} = ${-(k - 1) * gamma}$. Тогда $${target} = ${-(k - 1) * gamma} + ${R} = ${value}$. Ответ: ${num(value)}.`,
                `$${numerator} = ${k}(${denominator})$, $${numerator} = ${lin([[k * beta, "a"], [-k * alpha, "b"], [k * gamma, ""]])}$, мындан $${combo} = ${-(k - 1) * gamma}$. Анда $${target} = ${-(k - 1) * gamma} + ${R} = ${value}$. Жообу: ${num(value)}.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value }],
            mistakes: [
                { values: [R + (k - 1) * gamma], explanation: L(`Ошибка в знаке: $${combo} = ${-(k - 1) * gamma}$, а не $${(k - 1) * gamma}$.`, `Белгиде ката: $${combo} = ${-(k - 1) * gamma}$, $${(k - 1) * gamma}$ эмес.`) },
                { values: [-(k - 1) * gamma], explanation: L(`Это значение $${combo}$. В выражении есть ещё слагаемое $${R}$.`, `Бул $${combo}$ маани. Туюнтмада дагы $${R}$ кошулуучусу бар.`) },
            ].filter((m) => m.values[0] !== value),
        },
        problem: { solver: "expression" },
    });
};

export const oge20 = {
    "oge20-grouping": { title: L("Кубическое уравнение: группировка", "Кубдук теңдеме: топтоо"), make: grouping },
    "oge20-common-factor": { title: L("Общий множитель в полном квадрате", "Толук квадраттагы жалпы көбөйтүүчү"), make: commonFactor },
    "oge20-root-domain": { title: L("Уравнение с корнем: ОДЗ", "Тамыры бар теңдеме: ЖБМО"), make: rootDomain },
    "oge20-square-equal": { title: L("Равные квадраты: x⁴ = (mx + n)²", "Барабар квадраттар: x⁴ = (mx + n)²"), make: squareEqual },
    "oge20-sum-squares": { title: L("Сумма квадратов равна нулю", "Квадраттардын суммасы нөлгө барабар"), make: sumOfSquares },
    "oge20-biquadratic": { title: L("Биквадратное уравнение и замена", "Биквадраттык теңдеме жана алмаштыруу"), make: biquadratic },
    "oge20-reciprocal": { title: L("Замена t = 1/(x − h)", "t = 1/(x − h) алмаштыруусу"), make: reciprocal },
    "oge20-system-add": { title: L("Система: сложение уравнений", "Система: теңдемелерди кошуу"), make: systemAdd },
    "oge20-system-substitute": { title: L("Система: общий множитель", "Система: жалпы көбөйтүүчү"), make: systemSubstitute },
    "oge20-system-proportional": { title: L("Система: пропорциональные части", "Система: пропорциялуу бөлүктөр"), make: systemProportional },
    "oge20-negative-fraction": { title: L("Дробь с отрицательным числителем", "Алымы терс бөлчөк"), make: negativeFraction },
    "oge20-common-root": { title: L("Неравенство с общим множителем", "Жалпы көбөйтүүчүсү бар барабарсыздык"), make: commonRoot },
    "oge20-product": { title: L("Метод интервалов: произведение", "Интервалдар методу: көбөйтүндү"), make: productInequality },
    "oge20-rational": { title: L("Дробно-рациональное неравенство", "Бөлчөк-рационалдык барабарсыздык"), make: rationalInequality },
    "oge20-removable": { title: L("Сокращение дроби в неравенстве", "Барабарсыздыкта бөлчөктү кыскартуу"), make: removablePoint },
    "oge20-expression": { title: L("Значение выражения по условию", "Шарт боюнча туюнтманын мааниси"), make: expressionValue },
} satisfies Record<string, { title: Localized; make: Generator }>;

/** For tests: whether a number belongs to the answer set of an inequality option. */
export { inSet };
