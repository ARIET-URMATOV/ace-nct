import type { Localized } from "../../model/types";
import { createRng, int, pick } from "../random";
import { end, options, setOption, setTex, shifted, type End, type Piece, type WrongOption } from "./algebra";
import { L, t, task, type Generator } from "./common";
import { until } from "./geometry";
import { poly, setWhere, type Graph } from "./graphs";

/**
 * ЕГЭ профильного уровня, task 18: equations with a parameter. Answers are offered as choices;
 * the verifier counts the roots in x for many values of a and compares with every option.
 */

const ROOTS: Record<string, Localized> = {
    one: L("имеет ровно один корень", "так бир тамырга ээ"),
    two: L("имеет ровно два различных корня", "так эки ар түрдүү тамырга ээ"),
    three: L("имеет ровно три различных корня", "так үч ар түрдүү тамырга ээ"),
    unique: L("имеет единственное решение", "жалгыз чыгарылышка ээ"),
};

const FIND = (equation: string, phrase: Localized) => L(
    `Найдите все значения $a$, при каждом из которых уравнение $${equation}$ ${phrase.ru}.`,
    `$${equation}$ теңдемеси ${phrase.ky} болгон $a$ нын бардык маанилерин табыңыз.`,
);

/** Every real number except the listed points. */
const allBut = (values: End[]): Piece[] => {
    const sorted = [...values].sort((a, b) => a.value - b.value).filter((v, i, all) => i === 0 || Math.abs(v.value - all[i - 1].value) > 1e-12);
    const pieces: Piece[] = [];
    sorted.forEach((v, i) => pieces.push({ from: i === 0 ? undefined : sorted[i - 1], to: v }));
    pieces.push({ from: sorted[sorted.length - 1] });
    return pieces;
};

const points = (values: End[]): Piece[] => [...values].sort((a, b) => a.value - b.value).map((v) => ({ point: v }));

/* ───────────── A fraction: numerator roots, minus the denominator's zeros ───────────── */

const fractionRoots: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { p, h } = until(rng, (g) => ({ p: int(g, 2, 5), h: int(g, -8, 8) }), (v) => v.h !== 0);
    const count = rng() < 0.65 ? "two" : "one";
    // Roots ±a/p; excluded x = −h ± a. They meet when a = ±hp/(p − 1) or a = ±hp/(p + 1).
    const special = [end(h * p, p - 1), end(-h * p, p - 1), end(h * p, p + 1), end(-h * p, p + 1)];
    const zero = end(0);
    const truth = count === "two" ? allBut([zero, ...special]) : points([zero, ...special]);
    const correct = setOption(truth);
    const wrong: WrongOption[] = count === "two" ? [
        { text: setOption(allBut([zero])), explanation: L("Не исключены значения $a$, при которых корень числителя обращает знаменатель в ноль.", "Алымдын тамыры бөлүмдү нөлгө айландырган $a$ маанилери алынып салынган жок.") },
        { text: setOption(allBut(special)), explanation: L("При $a = 0$ числитель имеет один корень $x = 0$, а не два.", "$a = 0$ болгондо алымдын эки эмес, бир тамыры бар: $x = 0$.") },
        { text: setOption(allBut([zero, special[0], special[1]])), explanation: L("Учтены не все совпадения: каждый из корней $\\pm\\dfrac{a}{p}$ может попасть в любой из нулей знаменателя.", "Бардык дал келүүлөр эске алынган жок: $\\pm\\dfrac{a}{p}$ тамырларынын ар бири бөлүмдүн каалаган нөлүнө туура келиши мүмкүн.") },
    ] : [
        { text: setOption(points(special)), explanation: L("Потеряно $a = 0$: тогда числитель имеет единственный корень $x = 0$.", "$a = 0$ жоголгон: анда алымдын жалгыз тамыры бар, $x = 0$.") },
        { text: setOption(points([zero])), explanation: L("Потеряны значения $a$, при которых один из двух корней числителя совпадает с нулём знаменателя.", "Алымдын эки тамырынын бири бөлүмдүн нөлү менен дал келген $a$ маанилери жоголгон.") },
        { text: setOption(points([zero, special[0], special[1]])), explanation: L("Учтены не все совпадения корней с нулями знаменателя.", "Тамырлардын бөлүмдүн нөлдөрү менен дал келүүлөрү толук эске алынган жок.") },
    ];
    const equation = `\\dfrac{${p * p}x^2 - a^2}{${`(${shifted(-h)})^2`} - a^2} = 0`;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: FIND(equation, ROOTS[count]),
        intuition: {
            essence: L("Дробь равна нулю, когда числитель равен нулю, а знаменатель — нет.", "Бөлчөк алымы нөлгө, ал эми бөлүмү нөл эмес болгондо нөлгө барабар."),
            focus: L(`Корни числителя: $x = \\pm\\dfrac{a}{${p}}$. Знаменатель равен нулю при $x = ${-h} \\pm a$.`, `Алымдын тамырлары: $x = \\pm\\dfrac{a}{${p}}$. Бөлүм $x = ${-h} \\pm a$ болгондо нөлгө барабар.`),
            attention: L("Корень пропадает, если совпадает с нулём знаменателя: приравняйте каждый корень числителя к каждому нулю знаменателя.", "Тамыр бөлүмдүн нөлү менен дал келсе жоголот: алымдын ар бир тамырын бөлүмдүн ар бир нөлүнө барабарлаңыз."),
            solution: L(
                `При $a = 0$ корень один: $x = 0$. При $a \\ne 0$ корни $\\pm\\dfrac{a}{${p}}$ различны; один из них выпадает, если $\\pm\\dfrac{a}{${p}} = ${-h} \\pm a$, то есть при $a = ${special.map((s) => s.tex).join(", ")}$. Ответ: $${setTex(truth)}$.`,
                `$a = 0$ болгондо тамыр бирөө: $x = 0$. $a \\ne 0$ болгондо $\\pm\\dfrac{a}{${p}}$ тамырлары ар түрдүү; эгер $\\pm\\dfrac{a}{${p}} = ${-h} \\pm a$ болсо, башкача айтканда $a = ${special.map((s) => s.tex).join(", ")}$ болгондо, алардын бири түшүп калат. Жообу: $${setTex(truth)}$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "param-count", counts: count === "two" ? [2] : [1] },
    });
};

/* ───────────── (x + p)|x + p| = qx − a: a horizontal line against a graph ───────────── */

/** The set {−m : m ∈ pieces}, i.e. a = −m. */
const negate = (pieces: Piece[]): Piece[] =>
    pieces.map((pc): Piece => ("point" in pc
        ? { point: { value: -pc.point.value, tex: t(-pc.point.value) } }
        : {
            from: pc.to ? { value: -pc.to.value, tex: t(-pc.to.value) } : undefined,
            to: pc.from ? { value: -pc.from.value, tex: t(-pc.from.value) } : undefined,
            fromClosed: pc.to ? pc.toClosed : false,
            toClosed: pc.from ? pc.fromClosed : false,
        })).reverse();

const absParabola: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { p, q } = until(rng, (g) => ({ p: int(g, -4, 4), q: pick(g, [1, 2, 3, 4, 6]) }), (v) => v.p !== 0);
    // g(x) = (x + p)|x + p| − qx; the equation is g(x) = −a.
    const right = poly(1, 2 * p - q, p * p); // x ≥ −p
    const left = poly(-1, -2 * p - q, -p * p);
    const g: Graph = { segments: [
        { from: -Infinity, to: -p, fromClosed: false, toClosed: false, fn: left },
        { from: -p, to: Infinity, fromClosed: true, toClosed: false, fn: right },
    ], holes: [] };
    const count = pick(rng, [2, 2, 3, 1] as const);
    const want = (n: number) => n === count;
    const truth = negate(setWhere(g, want));
    const others = [1, 2, 3].filter((n) => n !== count).map((n) => ({ text: setOption(negate(setWhere(g, (c) => c === n))), explanation: L(`При этих $a$ корней ${n}, а нужно ${count}.`, `Бул $a$ маанилеринде тамырлар ${n}, ал эми ${count} керек.`) }));
    const sameSign = { text: setOption(setWhere(g, want)), explanation: L("Перепутан знак: уравнение равносильно $g(x) = -a$, поэтому ответ по $m = -a$ нужно отразить.", "Белги чаташкан: теңдеме $g(x) = -a$ ге тең күчтүү, ошондуктан $m = -a$ боюнча жоопту чагылдыруу керек.") };
    const phrase = count === 1 ? ROOTS.one : count === 2 ? ROOTS.two : ROOTS.three;
    const u = shifted(-p);
    const equation = `(${u})\\cdot|${u}| = ${q === 1 ? "" : q}x - a`;
    const vertexR = -(2 * p - q) / 2; // vertex of the right parabola
    const vertexL = -(-2 * p - q) / -2;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: FIND(equation, phrase),
        intuition: {
            essence: L(`Отделите параметр: $(${u})|${u}| - ${q === 1 ? "" : q}x = -a$. Число корней — число общих точек графика левой части с прямой $y = -a$.`, `Параметрди бөлүңүз: $(${u})|${u}| - ${q === 1 ? "" : q}x = -a$. Тамырлардын саны — сол жагынын графиги менен $y = -a$ түз сызыгынын жалпы чекиттеринин саны.`),
            focus: L(`При $x \\ge ${-p}$ это парабола ветвями вверх, при $x < ${-p}$ — ветвями вниз. Найдите вершины и значение в точке $x = ${-p}$.`, `$x \\ge ${-p}$ болгондо бул бутактары жогору караган парабола, $x < ${-p}$ болгондо — бутактары төмөн. Чокуларды жана $x = ${-p}$ чекитиндеги маанини табыңыз.`),
            attention: L("Найдя нужные значения $m = -a$, не забудьте перейти к $a$: знаки меняются, и концы промежутков меняются местами.", "Керектүү $m = -a$ маанилерин таап, $a$ га өтүүнү унутпаңыз: белгилер өзгөрөт жана аралыктардын учтары орун алмашат."),
            solution: L(
                `$g(x) = (${u})|${u}| - ${q === 1 ? "" : q}x$: при $x \\ge ${-p}$ $g(x) = x^2 + ${2 * p - q}x + ${p * p}$ (вершина при $x = ${t(vertexR)}$), при $x < ${-p}$ $g(x) = -x^2 - ${2 * p + q}x - ${p * p}$ (вершина при $x = ${t(vertexL)}$). Двигая прямую $y = m$ и считая точки пересечения, находим нужные $m$, а затем $a = -m$. Ответ: $${setTex(truth)}$.`,
                `$g(x) = (${u})|${u}| - ${q === 1 ? "" : q}x$: $x \\ge ${-p}$ болгондо $g(x) = x^2 + ${2 * p - q}x + ${p * p}$ (чокусу $x = ${t(vertexR)}$ де), $x < ${-p}$ болгондо $g(x) = -x^2 - ${2 * p + q}x - ${p * p}$ (чокусу $x = ${t(vertexL)}$ де). $y = m$ түз сызыгын жылдырып, кесилишүү чекиттерин санап, керектүү $m$ ди, андан кийин $a = -m$ ди табабыз. Жообу: $${setTex(truth)}$.`,
            ),
        },
        answer: options(rng, setOption(truth), [sameSign, ...others]),
        problem: { solver: "param-count", counts: [count] },
    });
};

/* ───────────── An exponential equation with |a| ───────────── */

const exponentialAbs: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const b = pick(rng, [2, 3, 5]);
    const { c, d, k } = until(rng, (g) => ({ c: int(g, 3, 12), d: int(g, 1, 6), k: int(g, 2, 5) }), (v) => v.c > v.d && (v.c - v.d) % (v.k + 1) === 0 && (v.c - v.d) % (v.k - 1) === 0);
    // t = bˣ > 0: (t + a − c)(t − (k|a| + d)) = 0, so t = c − a or t = k|a| + d > 0.
    const aPos = (c - d) / (k + 1);
    const aNeg = -(c - d) / (k - 1);
    const truth: Piece[] = [{ point: end(aNeg) }, { point: end(aPos) }, { from: end(c), fromClosed: true }];
    const equation = `${b * b}^{x} + (a - ${c})\\cdot ${b}^{x} = (${d} + ${k}|a|)\\cdot ${b}^{x} + (a - ${c})(${k}|a| + ${d})`;
    const wrong: WrongOption[] = [
        { text: setOption([{ from: end(c), fromClosed: true }]), explanation: L("Потерян случай, когда два корня $t$ совпадают: тогда решение тоже одно.", "Эки $t$ тамыры дал келген учур жоголгон: анда да чыгарылыш бирөө."), },
        { text: setOption([{ point: end(aPos) }, { from: end(c), fromClosed: true }]), explanation: L("Модуль раскрыт только для $a \\ge 0$: при $a < 0$ корни тоже могут совпасть.", "Модуль $a \\ge 0$ үчүн гана ачылган: $a < 0$ болгондо да тамырлар дал келиши мүмкүн.") },
        { text: setOption([{ point: end(aNeg) }, { point: end(aPos) }, { from: end(c) }]), explanation: L(`При $a = ${c}$ корень $t = ${c} - a = 0$ не подходит ($t > 0$), и остаётся одно решение — это значение входит в ответ.`, `$a = ${c}$ болгондо $t = ${c} - a = 0$ тамыры туура келбейт ($t > 0$), жана бир чыгарылыш калат — бул маани жоопко кирет.`) },
    ];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: FIND(equation, ROOTS.unique),
        intuition: {
            essence: L(`Замена $t = ${b}^{x} > 0$ превращает уравнение в квадратное, которое раскладывается на множители.`, `$t = ${b}^{x} > 0$ алмаштыруусу теңдемени көбөйтүүчүлөргө ажыраган квадраттык теңдемеге айлантат.`),
            focus: L(`$t^2 + (a - ${c})t - (${d} + ${k}|a|)t - (a - ${c})(${k}|a| + ${d}) = (t + a - ${c})(t - ${k}|a| - ${d}) = 0$.`, `$t^2 + (a - ${c})t - (${d} + ${k}|a|)t - (a - ${c})(${k}|a| + ${d}) = (t + a - ${c})(t - ${k}|a| - ${d}) = 0$.`),
            attention: L(`Корень $t = ${k}|a| + ${d}$ всегда положителен. Решение единственно, если второй корень не положителен или совпадает с первым.`, `$t = ${k}|a| + ${d}$ тамыры дайыма оң. Эгер экинчи тамыр оң эмес болсо же биринчиси менен дал келсе, чыгарылыш жалгыз.`),
            solution: L(
                `$t = ${c} - a$ или $t = ${k}|a| + ${d}$. Решение единственно, если $${c} - a \\le 0$, то есть $a \\ge ${c}$, или если $${c} - a = ${k}|a| + ${d}$: при $a \\ge 0$ это $a = ${t(aPos)}$, при $a < 0$ — $a = ${t(aNeg)}$. Ответ: $${setTex(truth)}$.`,
                `$t = ${c} - a$ же $t = ${k}|a| + ${d}$. Эгер $${c} - a \\le 0$, башкача айтканда $a \\ge ${c}$ болсо, же $${c} - a = ${k}|a| + ${d}$ болсо, чыгарылыш жалгыз: $a \\ge 0$ болгондо бул $a = ${t(aPos)}$, $a < 0$ болгондо — $a = ${t(aNeg)}$. Жообу: $${setTex(truth)}$.`,
            ),
        },
        answer: options(rng, setOption(truth), wrong),
        problem: { solver: "param-count", counts: [1] },
    });
};


export const ege18 = {
    "ege18-fraction": { title: L("Параметр в дроби: выпадающие корни", "Бөлчөктөгү параметр: түшүп калган тамырлар"), make: fractionRoots },
    "ege18-abs-parabola": { title: L("Параметр и график с модулем", "Параметр жана модулу бар график"), make: absParabola },
    "ege18-exponential-abs": { title: L("Показательное уравнение с |a|", "|a| бар көрсөткүчтүү теңдеме"), make: exponentialAbs },
} satisfies Record<string, { title: Localized; make: Generator }>;
