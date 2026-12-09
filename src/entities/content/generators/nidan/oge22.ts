import type { Localized } from "../../model/types";
import { createRng, int, pick, type Rng } from "../random";
import { options, setOption, setTex, shifted, texPoly, type Piece, type WrongOption } from "./algebra";
import { frac, gcd, L, t, task, type Generator } from "./common";
import { countPhrase, decimal, graphDrawing, hyp, maxCount, poly, setWhere, type Graph } from "./graphs";

/**
 * ОГЭ, task 22: build the graph of a function and find the values of a parameter for
 * which a line meets it a given number of times. Answers are offered as choices; the
 * verifier reads the function from the statement and counts the common points itself.
 */

const until = <T,>(rng: Rng, make: (rng: Rng) => T, ok: (value: T) => boolean): T => {
    for (;;) {
        const value = make(rng);
        if (ok(value)) return value;
    }
};

type Count = 0 | 1 | 2 | 3 | 4 | "one-or-two";
const wants = (count: Count) => (n: number) => (count === "one-or-two" ? n === 1 || n === 2 : n === count);
const countsOf = (count: Count) => (count === "one-or-two" ? [1, 2] : [count]);

const prompt = (fn: string, count: Count, line: "m" | "kx" = "m") => {
    const phrase = countPhrase(count);
    const name = line === "m" ? "m" : "k";
    const eq = line === "m" ? "y = m" : "y = kx";
    return L(
        `Постройте график функции $y = ${fn}$ и определите, при каких значениях $${name}$ прямая $${eq}$ ${phrase.ru}.`,
        `$y = ${fn}$ функциясынын графигин түзүп, $${name}$ параметринин кандай маанилеринде $${eq}$ түз сызыгы ${phrase.ky}, аныктаңыз.`,
    );
};

const cases = (rows: [string, string][]) => `\\begin{cases} ${rows.map(([f, c]) => `${f}, & ${c}`).join(", \\\\ ")} \\end{cases}`;

/** "m = −2; m = 6,25" or "m ∈ (−1; 6)" in LaTeX. */
const answerTex = (pieces: Piece[], name = "m") => {
    if (pieces.length === 0) return "\\varnothing";
    if (pieces.every((p) => "point" in p)) return pieces.map((p) => `${name} = ${"point" in p ? p.point.tex : ""}`).join("; ");
    return `${name} \\in ${setTex(pieces)}`;
};

/** Wrong options from the same graph: other numbers of common points, and the ends flipped. */
const countDistractors = (g: Graph, count: Count): WrongOption[] => {
    const target = countsOf(count);
    const others = [0, 1, 2, 3, 4].filter((n) => !target.includes(n));
    const out: WrongOption[] = others.map((n) => ({
        text: setOption(setWhere(g, (c) => c === n)),
        explanation: L(
            `При этих значениях общих точек ${n}, а нужно ${target.join(" или ")}. Проверьте подсчёт, двигая прямую снизу вверх.`,
            `Бул маанилерде жалпы чекиттер ${n}, ал эми ${target.join(" же ")} керек. Түз сызыкты төмөндөн жогору жылдырып, эсептөөнү текшериңиз.`,
        ),
    }));
    return out.filter((o) => o.text.ru !== "$\\varnothing$");
};

/** The correct set with its ends switched between included and not: a common slip. */
const flippedEnds = (pieces: Piece[]): WrongOption | undefined => {
    if (!pieces.some((p) => !("point" in p))) return undefined;
    const flipped = pieces.map((p) => ("point" in p ? p : { ...p, fromClosed: p.from ? !p.fromClosed : false, toClosed: p.to ? !p.toClosed : false }));
    return {
        text: setOption(flipped),
        explanation: L(
            "Проверьте концы промежутков: прямая, проходящая через вершину или через конец куска графика, даёт другое число общих точек.",
            "Аралыктардын учтарын текшериңиз: чоку же графиктин бөлүгүнүн учу аркылуу өткөн түз сызык жалпы чекиттердин башка санын берет.",
        ),
    };
};

const graphOptions = (rng: Rng, g: Graph, count: Count, extra: WrongOption[] = []) => {
    const truth = setWhere(g, wants(count));
    const flipped = flippedEnds(truth);
    const wrong = [...extra, ...(flipped ? [flipped] : []), ...countDistractors(g, count)];
    return { truth, answer: options(rng, setOption(truth), wrong) };
};

const reading = (truth: Piece[], count: Count) => L(
    `Двигая прямую $y = m$ снизу вверх и считая точки пересечения с графиком, получаем: прямая ${countPhrase(count).ru} при $${answerTex(truth)}$.`,
    `$y = m$ түз сызыгын төмөндөн жогору жылдырып, график менен кесилишкен чекиттерди санап, табабыз: $${answerTex(truth)}$ болгондо түз сызык ${countPhrase(count).ky}.`,
);

const pickCount = (rng: Rng, main: Count, others: Count[]) => (rng() < 0.6 ? main : pick(rng, others));

/* ───────────── x|x| + p|x| + qx: two half-parabolas ───────────── */

const absParabolas: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { p, q } = until(rng, (g) => ({ p: int(g, -4, 4), q: int(g, -9, -1) }), (v) => v.p !== 0 && v.q < -Math.abs(v.p));
    const styleA = rng() < 0.5;
    const fn = styleA ? `|x|\\cdot(${shifted(-p)}) ${q < 0 ? "-" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}x` : `x|x| ${p < 0 ? "-" : "+"} ${Math.abs(p) === 1 ? "" : Math.abs(p)}|x| ${q < 0 ? "-" : "+"} ${Math.abs(q) === 1 ? "" : Math.abs(q)}x`;
    const right = texPoly([1, p + q, 0]);
    const left = texPoly([-1, q - p, 0]);
    const g: Graph = { segments: [
        { from: -Infinity, to: 0, fromClosed: false, toClosed: false, fn: poly(-1, q - p, 0) },
        { from: 0, to: Infinity, fromClosed: true, toClosed: false, fn: poly(1, p + q, 0) },
    ], holes: [] };
    const count = pickCount(rng, 2, [1, 3]);
    const top = ((q - p) * (q - p)) / 4;
    const bottom = -((p + q) * (p + q)) / 4;
    const { truth, answer } = graphOptions(rng, g, count, [{
        text: setOption([{ point: decimal((q - p) / 2) }, { point: decimal(-(p + q) / 2) }]),
        explanation: L("Это абсциссы вершин. Прямая $y = m$ задаётся ординатой: нужны значения функции в вершинах.", "Булар чокулардын абсциссалары. $y = m$ түз сызыгы ордината менен берилет: функциянын чокулардагы маанилери керек."),
    }]);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, count),
        intuition: {
            essence: L("Модуль раскрывается по-разному при $x \\ge 0$ и при $x < 0$: график склеен из двух кусков парабол.", "Модуль $x \\ge 0$ жана $x < 0$ болгондо ар башкача ачылат: график эки парабола бөлүгүнөн куралат."),
            focus: L(`При $x \\ge 0$: $y = ${right}$; при $x < 0$: $y = ${left}$. Найдите вершины обеих парабол.`, `$x \\ge 0$ болгондо: $y = ${right}$; $x < 0$ болгондо: $y = ${left}$. Эки параболанын тең чокуларын табыңыз.`),
            attention: L("Число общих точек меняется, когда прямая проходит через вершину. Именно значения в вершинах — кандидаты в ответ.", "Түз сызык чоку аркылуу өткөндө жалпы чекиттердин саны өзгөрөт. Ошондуктан чокулардагы маанилер — жоопко талапкерлер."),
            solution: L(
                `При $x \\ge 0$ график — часть параболы $y = ${right}$ с вершиной $(${t(-(p + q) / 2)}; ${t(bottom)})$, при $x < 0$ — часть параболы $y = ${left}$ с вершиной $(${t((q - p) / 2)}; ${t(top)})$. ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `$x \\ge 0$ болгондо график — $y = ${right}$ параболасынын бөлүгү, чокусу $(${t(-(p + q) / 2)}; ${t(bottom)})$; $x < 0$ болгондо — $y = ${left}$ параболасынын бөлүгү, чокусу $(${t((q - p) / 2)}; ${t(top)})$. ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── A parabola and a line glued at a point ───────────── */

const parabolaAndLine: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const count = pickCount(rng, 2, [1, 3]);
    const v = until(rng, (r) => {
        const x0 = int(r, -5, 3);
        const s = pick(r, [1, -1]);
        const xv = x0 + int(r, 1, 3);
        const yv = int(r, -6, 6);
        const k = pick(r, [1, -1, 2, -2, 0.5, -0.5]);
        const l0 = int(r, -8, 8);
        return { x0, s, xv, yv, k, l0 };
    }, (x) => {
        const p0 = x.s * (x.x0 - x.xv) ** 2 + x.yv;
        return p0 !== x.l0 && Number.isInteger(x.l0 - x.k * x.x0) ;
    });
    const { x0, s, xv, yv, k, l0 } = v;
    const a = s, b = -2 * s * xv, c = s * xv * xv + yv;
    const l = l0 - k * x0;
    const g: Graph = { segments: [
        { from: -Infinity, to: x0, fromClosed: false, toClosed: false, fn: poly(0, k, l) },
        { from: x0, to: Infinity, fromClosed: true, toClosed: false, fn: poly(a, b, c) },
    ], holes: [] };
    const fn = cases([[texPoly([a, b, c]), `x \\ge ${x0}`], [texPoly([k, l]), `x < ${x0}`]]);
    const { truth, answer } = graphOptions(rng, g, count);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, count),
        intuition: {
            essence: L(`График состоит из двух частей: куска параболы при $x \\ge ${x0}$ и луча прямой при $x < ${x0}$.`, `График эки бөлүктөн турат: $x \\ge ${x0}$ болгондо параболанын бөлүгү жана $x < ${x0}$ болгондо түз сызыктын шооласы.`),
            focus: L(`Найдите вершину параболы и значения обеих частей в точке $x = ${x0}$: у прямой этот конец «выколот».`, `Параболанын чокусун жана эки бөлүктүн $x = ${x0}$ чекитиндеги маанилерин табыңыз: түз сызыктын бул учу «тешик».`),
            attention: L("Важные значения $m$: ордината вершины и значения на стыке. При этих $m$ число общих точек меняется.", "Маанилүү $m$ маанилери: чокунун ординатасы жана улануу чекитиндеги маанилер. Ушул $m$ де жалпы чекиттердин саны өзгөрөт."),
            solution: L(
                `Парабола $y = ${texPoly([a, b, c])}$: вершина $(${xv}; ${yv})$, при $x = ${x0}$ значение $${s * (x0 - xv) ** 2 + yv}$. Прямая $y = ${texPoly([k, l])}$ при $x \\to ${x0}$ подходит к значению $${t(l0)}$ (точка не входит). ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `$y = ${texPoly([a, b, c])}$ параболасы: чокусу $(${xv}; ${yv})$, $x = ${x0}$ болгондо мааниси $${s * (x0 - xv) ** 2 + yv}$. $y = ${texPoly([k, l])}$ түз сызыгы $x \\to ${x0}$ болгондо $${t(l0)}$ маанисине жакындайт (чекит кирбейт). ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── x² + bx − c|x + d| + e ───────────── */

const parabolaWithModulus: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const count = pickCount(rng, 3, [2, 4]);
    const v = until(rng, (r) => ({ d: int(r, -9, 9), c: int(r, 1, 5), b: int(r, -16, 16), e: int(r, -20, 60) }),
        (x) => 2 * x.d - x.c < x.b && x.b < 2 * x.d + x.c && x.b !== 0 && x.e !== 0);
    const { d, c, b, e } = v;
    // Either x² + bx − c|x + d| + e, or its mirror image c|x + d| − x² − bx − e, as in the ФИПИ bank.
    const s = rng() < 0.6 ? 1 : -1;
    const right = [s, s * (b - c), s * (e - c * d)] as const; // x ≥ −d
    const left = [s, s * (b + c), s * (e + c * d)] as const;
    const g: Graph = { segments: [
        { from: -Infinity, to: -d, fromClosed: false, toClosed: false, fn: poly(...left) },
        { from: -d, to: Infinity, fromClosed: true, toClosed: false, fn: poly(...right) },
    ], holes: [] };
    const fn = s > 0
        ? `${texPoly([1, b, 0])} - ${c === 1 ? "" : c}|${shifted(-d)}| ${e < 0 ? "-" : "+"} ${Math.abs(e)}`
        : `${c === 1 ? "" : c}|${shifted(-d)}| ${texPoly([-1, -b, -e]).replace(/^-/, "- ")}`;
    const { truth, answer } = graphOptions(rng, g, count);
    const junction = right[0] * d * d - right[1] * d + right[2];

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, count),
        intuition: {
            essence: L(`Модуль $|${shifted(-d)}|$ раскрывается по-разному при $x \\ge ${-d}$ и при $x < ${-d}$: получаются две параболы.`, `$|${shifted(-d)}|$ модулу $x \\ge ${-d}$ жана $x < ${-d}$ болгондо ар башкача ачылат: эки парабола чыгат.`),
            focus: L(`При $x \\ge ${-d}$: $y = ${texPoly([...right])}$, при $x < ${-d}$: $y = ${texPoly([...left])}$. Обе вершины попадают в свою часть, на стыке — излом.`, `$x \\ge ${-d}$ болгондо: $y = ${texPoly([...right])}$, $x < ${-d}$ болгондо: $y = ${texPoly([...left])}$. Эки чоку тең өз бөлүгүнө түшөт, улануу чекитинде — сынык.`),
            attention: L("Число общих точек меняется на уровнях вершин и на уровне точки излома.", "Жалпы чекиттердин саны чокулардын жана сынык чекитинин деңгээлдеринде өзгөрөт."),
            solution: L(
                `Вершины: $(${t(-(b - c) / 2)}; ${t(right[2] - (right[1] * right[1]) / 4)})$ и $(${t(-(b + c) / 2)}; ${t(left[2] - (left[1] * left[1]) / 4)})$, точка излома $(${-d}; ${t(junction)})$. ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `Чокулар: $(${t(-(b - c) / 2)}; ${t(right[2] - (right[1] * right[1]) / 4)})$ жана $(${t(-(b + c) / 2)}; ${t(left[2] - (left[1] * left[1]) / 4)})$, сынык чекити $(${-d}; ${t(junction)})$. ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── |x² + bx + c| ───────────── */

const modulusOfParabola: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { r1, r2 } = until(rng, (g) => ({ r1: int(g, -7, 5), r2: int(g, -5, 7) }), (v) => v.r2 > v.r1);
    const b = -(r1 + r2), c = r1 * r2;
    const inner = texPoly([1, b, c]);
    const g: Graph = { segments: [
        { from: -Infinity, to: r1, fromClosed: false, toClosed: true, fn: poly(1, b, c) },
        { from: r1, to: r2, fromClosed: false, toClosed: false, fn: poly(-1, -b, -c) },
        { from: r2, to: Infinity, fromClosed: true, toClosed: false, fn: poly(1, b, c) },
    ], holes: [] };
    const top = ((r2 - r1) * (r2 - r1)) / 4;
    const intuition = {
        essence: L("График модуля: часть параболы ниже оси абсцисс отражается наверх.", "Модулдун графиги: параболанын абсцисса огунан төмөнкү бөлүгү жогору чагылдырылат."),
        focus: L(`Корни $${inner}$: $x = ${r1}$ и $x = ${r2}$. Между ними отражённая часть образует «горб» высотой $${t(top)}$.`, `$${inner}$ туюнтмасынын тамырлары: $x = ${r1}$ жана $x = ${r2}$. Алардын ортосунда чагылдырылган бөлүк $${t(top)}$ бийиктиктеги «өркөчтү» түзөт.`),
        attention: L("Горизонтальная прямая между осью и вершиной горба пересекает обе ветви и горб — это самый «богатый» уровень.", "Огу менен өркөчтүн чокусунун ортосундагы горизонталдык түз сызык эки бутакты жана өркөчтү кесет — бул эң «бай» деңгээл."),
    };

    if (rng() < 0.45) {
        const most = maxCount(g);
        return task({
            taskTypeId: id, seed, difficulty: 2,
            prompt: L(
                `Постройте график функции $y = |${inner}|$. Какое наибольшее число общих точек может иметь график данной функции с прямой, параллельной оси абсцисс?`,
                `$y = |${inner}|$ функциясынын графигин түзүңүз. Бул функциянын графиги абсцисса огуна параллель түз сызык менен эң көп дегенде канча жалпы чекитке ээ боло алат?`,
            ),
            intuition: {
                ...intuition,
                solution: L(
                    `При $0 < m < ${t(top)}$ прямая $y = m$ пересекает левую ветвь, правую ветвь и дважды горб — ${most} точки. При других $m$ точек меньше. Ответ: ${most}.`,
                    `$0 < m < ${t(top)}$ болгондо $y = m$ түз сызыгы сол бутакты, оң бутакты жана өркөчтү эки жолу кесет — ${most} чекит. Башка $m$ де чекиттер азыраак. Жообу: ${most}.`,
                ),
            },
            answer: {
                kind: "fields",
                fields: [{ value: most }],
                mistakes: [
                    { values: [3], explanation: L(`Три точки — только при $m = ${t(top)}$, когда прямая касается вершины горба. Чуть ниже точек четыре.`, `Үч чекит $m = ${t(top)}$ болгондо гана, түз сызык өркөчтүн чокусуна тийгенде. Бир аз төмөн — төрт чекит.`) },
                    { values: [2], explanation: L("Не учтена отражённая часть: между корнями график поднимается над осью и тоже пересекается прямой.", "Чагылдырылган бөлүк эске алынган жок: тамырлардын ортосунда график октон жогору көтөрүлүп, ал да түз сызык менен кесилет.") },
                ],
            },
            problem: { solver: "graph", line: "m", ask: "max" },
            drawing: graphDrawing(g), drawingIn: "aside",
        });
    }

    const count = pick(rng, [2, 3, 4] as Count[]);
    const { truth, answer } = graphOptions(rng, g, count);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: prompt(`|${inner}|`, count),
        intuition: {
            ...intuition,
            solution: L(
                `Горб между $x = ${r1}$ и $x = ${r2}$ имеет вершину $(${t((r1 + r2) / 2)}; ${t(top)})$. ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `$x = ${r1}$ менен $x = ${r2}$ ортосундагы өркөчтүн чокусу $(${t((r1 + r2) / 2)}; ${t(top)})$. ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── (Ax² + Abx)|x|/(x + b): A·x|x| with a hole ───────────── */

const cancelledModulus: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const A = pick(rng, [0.25, 0.5, 0.75, 1, 1.5, 2]);
    const b = until(rng, (g) => int(g, -4, 4), (v) => v !== 0);
    const g: Graph = { segments: [
        { from: -Infinity, to: 0, fromClosed: false, toClosed: false, fn: poly(-A, 0, 0) },
        { from: 0, to: Infinity, fromClosed: true, toClosed: false, fn: poly(A, 0, 0) },
    ], holes: [-b] };
    const fn = `\\dfrac{(${texPoly([A, A * b, 0])})\\cdot|x|}{${shifted(-b)}}`;
    const At = A === 1 ? "" : t(A);
    const hole = -A * b * Math.abs(b);
    const { answer } = graphOptions(rng, g, 0, [
        { text: setOption([{ point: decimal(-hole) }]), explanation: L("Ошибка в знаке значения функции в выколотой точке: подставьте её абсциссу в $Ax|x|$.", "Тешик чекиттеги функциянын маанисинин белгисинде ката: анын абсциссасын $Ax|x|$ ке коюңуз.") },
        { text: setOption([{ point: decimal(-b) }]), explanation: L(`$${-b}$ — абсцисса выколотой точки. Прямая $y = m$ задаётся ординатой.`, `$${-b}$ — тешик чекиттин абсциссасы. $y = m$ түз сызыгы ордината менен берилет.`) },
        { text: setOption([{ point: decimal(0) }]), explanation: L("Точка $(0; 0)$ принадлежит графику: прямая $y = 0$ имеет с ним общую точку.", "$(0; 0)$ чекити графикке таандык: $y = 0$ түз сызыгы аны менен жалпы чекитке ээ.") },
    ]);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, 0),
        intuition: {
            essence: L(`Числитель раскладывается: $${texPoly([A, A * b, 0])} = ${At}x(${shifted(-b)})$. Дробь сокращается, но при $x = ${-b}$ функция не определена.`, `Алым ажырайт: $${texPoly([A, A * b, 0])} = ${At}x(${shifted(-b)})$. Бөлчөк кыскарат, бирок $x = ${-b}$ болгондо функция аныкталган эмес.`),
            focus: L(`После сокращения $y = ${At}x|x|$: при $x \\ge 0$ это $${At}x^2$, при $x < 0$ — $-${At}x^2$. Такая функция принимает каждое значение ровно один раз.`, `Кыскартуудан кийин $y = ${At}x|x|$: $x \\ge 0$ болгондо бул $${At}x^2$, $x < 0$ болгондо — $-${At}x^2$. Мындай функция ар бир маанини так бир жолу кабыл алат.`),
            attention: L("Единственное значение, которого функция не принимает, — значение в выколотой точке.", "Функция кабыл албаган жалгыз маани — тешик чекиттеги маани."),
            solution: L(
                `$y = ${At}x|x|$, $x \\ne ${-b}$. В выколотой точке $y = ${t(A)}\\cdot(${-b})\\cdot|${-b}| = ${t(hole)}$. Прямая $y = m$ не имеет с графиком общих точек только при $m = ${t(hole)}$. Ответ: $m = ${t(hole)}$.`,
                `$y = ${At}x|x|$, $x \\ne ${-b}$. Тешик чекитте $y = ${t(A)}\\cdot(${-b})\\cdot|${-b}| = ${t(hole)}$. $y = m$ түз сызыгы $m = ${t(hole)}$ болгондо гана график менен жалпы чекитке ээ болбойт. Жообу: $m = ${t(hole)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: [0] },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── y = 1/x with a hole; lines y = kx ───────────── */

const hyperbolaWithHole: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { P, Q } = until(rng, (g) => ({ P: int(g, 2, 9), Q: pick(g, [1, 2, 4, 5, 8, 10]) }), (v) => v.P !== v.Q && gcd(v.P, v.Q) === 1);
    const plus = rng() < 0.4;
    const s = plus ? 1 : -1;
    // (Px ∓ Q)/(Px² ∓ Qx) = 1/x, hole at x = ±Q/P
    const fn = `\\dfrac{${texPoly([P, s * Q])}}{${texPoly([P, s * Q, 0])}}`;
    const k = (P * P) / (Q * Q);
    const correct = setOption([{ point: decimal(k) }]);
    const wrong: WrongOption[] = [
        { text: setOption([{ point: decimal(P / Q) }]), explanation: L(`Прямая проходит через выколотую точку $\\left(${frac(-s * Q, P)}; ${frac(-s * P, Q)}\\right)$, когда $k = \\dfrac{y}{x} = ${t(k)}$, а не $\\dfrac{1}{x}$.`, `Түз сызык тешик чекит аркылуу $k = \\dfrac{y}{x} = ${t(k)}$ болгондо өтөт, $\\dfrac{1}{x}$ эмес.`) },
        { text: setOption([{ from: decimal(0) }]), explanation: L("При $k > 0$ прямая обычно пересекает гиперболу в двух точках. Одна точка остаётся, только если вторая выколота.", "$k > 0$ болгондо түз сызык гиперболаны адатта эки чекитте кесет. Экинчиси тешик болгондо гана бир чекит калат.") },
        { text: setOption([{ point: decimal(0) }]), explanation: L("Прямая $y = 0$ — асимптота: общих точек с гиперболой у неё нет.", "$y = 0$ түз сызыгы — асимптота: анын гипербола менен жалпы чекиттери жок.") },
        { text: setOption([{ to: decimal(0), toClosed: true }]), explanation: L("При $k \\le 0$ общих точек нет: прямая проходит через II и IV четверти, а гипербола $y = \\dfrac{1}{x}$ — через I и III.", "$k \\le 0$ болгондо жалпы чекиттер жок: түз сызык II жана IV чейректерден, ал эми $y = \\dfrac{1}{x}$ гиперболасы I жана III чейректерден өтөт.") },
    ];
    const holeX = (-s * Q) / P;

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, 1, "kx"),
        intuition: {
            essence: L(`Знаменатель равен $x(${texPoly([P, s * Q])})$: дробь сокращается до $\\dfrac{1}{x}$, но с выколотой точкой при $x = ${frac(-s * Q, P)}$.`, `Бөлүм $x(${texPoly([P, s * Q])})$ ке барабар: бөлчөк $\\dfrac{1}{x}$ ке чейин кыскарат, бирок $x = ${frac(-s * Q, P)}$ болгондо тешик чекит менен.`),
            focus: L("Прямая $y = kx$ при $k > 0$ пересекает гиперболу $y = \\dfrac{1}{x}$ в двух симметричных точках, при $k \\le 0$ — ни в одной.", "$k > 0$ болгондо $y = kx$ түз сызыгы $y = \\dfrac{1}{x}$ гиперболасын эки симметриялуу чекитте кесет, $k \\le 0$ болгондо — бир да чекитте кеспейт."),
            attention: L("Ровно одна общая точка остаётся, когда вторая точка пересечения попадает в выколотую.", "Экинчи кесилишүү чекити тешик чекитке туура келгенде так бир жалпы чекит калат."),
            solution: L(
                `$y = \\dfrac{1}{x}$, $x \\ne ${frac(-s * Q, P)}$. Выколотая точка: $\\left(${frac(-s * Q, P)}; ${frac(-s * P, Q)}\\right)$. Прямая $y = kx$ проходит через неё при $k = ${frac(-s * P, Q)} : \\left(${frac(-s * Q, P)}\\right) = ${t(k)}$; тогда из двух точек пересечения остаётся одна. Ответ: $k = ${t(k)}$.`,
                `$y = \\dfrac{1}{x}$, $x \\ne ${frac(-s * Q, P)}$. Тешик чекит: $\\left(${frac(-s * Q, P)}; ${frac(-s * P, Q)}\\right)$. $y = kx$ түз сызыгы $k = ${frac(-s * P, Q)} : \\left(${frac(-s * Q, P)}\\right) = ${t(k)}$ болгондо андан өтөт; анда эки кесилишүү чекитинен бирөө калат. Жообу: $k = ${t(k)}$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "graph", line: "kx", counts: [1], holeX },
    });
};

/* ───────────── −x² − C with a hole; lines y = kx ───────────── */

const parabolaWithHoleKx: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const r = pick(rng, [0.5, 1.5, 2, 2.5, 3, 3.5, 4, 4.5]);
    const C = r * r;
    const h = pick(rng, [1, -1]);
    const fn = `\\dfrac{(x^2 + ${t(C)})(${shifted(h)})}{${h > 0 ? "1 - x" : "-1 - x"}}`;
    const through = -(1 + C) / h;
    const truth = [-2 * r, 2 * r, through].sort((a, b) => a - b);
    const correct = setOption(truth.map((v) => ({ point: decimal(v) })));
    const wrong: WrongOption[] = [
        { text: setOption([{ point: decimal(-2 * r) }, { point: decimal(2 * r) }]), explanation: L(`Найдены касательные, но не учтена прямая через выколотую точку $(${h}; ${t(-1 - C)})$: из двух её точек пересечения одна выколота.`, `Жаныма түз сызыктар табылды, бирок тешик чекит $(${h}; ${t(-1 - C)})$ аркылуу өткөн түз сызык эсепке алынган жок: анын эки кесилишүү чекитинин бири тешик.`) },
        { text: setOption([{ point: decimal(through) }]), explanation: L(`Потеряны касательные: при $k = \\pm ${t(2 * r)}$ дискриминант уравнения $x^2 + kx + ${t(C)} = 0$ равен нулю, и общая точка одна.`, `Жанымалар жоголгон: $k = \\pm ${t(2 * r)}$ болгондо $x^2 + kx + ${t(C)} = 0$ теңдемесинин дискриминанты нөлгө барабар жана жалпы чекит бирөө.`) },
        { text: setOption([-r, r, through].sort((a, b) => a - b).map((v) => ({ point: decimal(v) }))), explanation: L(`Условие касания: $k^2 - 4\\cdot ${t(C)} = 0$, то есть $k = \\pm ${t(2 * r)}$, а не $\\pm ${t(r)}$.`, `Жанышуу шарты: $k^2 - 4\\cdot ${t(C)} = 0$, башкача айтканда $k = \\pm ${t(2 * r)}$, $\\pm ${t(r)}$ эмес.`) },
        { text: setOption([-2 * r, 2 * r, -through].sort((a, b) => a - b).map((v) => ({ point: decimal(v) }))), explanation: L(`Выколотая точка — $(${h}; ${t(-1 - C)})$, через неё проходит прямая с $k = ${t(through)}$.`, `Тешик чекит — $(${h}; ${t(-1 - C)})$, андан $k = ${t(through)}$ болгон түз сызык өтөт.`) },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, 1, "kx"),
        intuition: {
            essence: L(`$\\dfrac{${shifted(h)}}{${h > 0 ? "1 - x" : "-1 - x"}} = -1$ при $x \\ne ${h}$, поэтому $y = -x^2 - ${t(C)}$ с выколотой точкой при $x = ${h}$.`, `$x \\ne ${h}$ болгондо $\\dfrac{${shifted(h)}}{${h > 0 ? "1 - x" : "-1 - x"}} = -1$, ошондуктан $y = -x^2 - ${t(C)}$, $x = ${h}$ болгондо тешик чекит менен.`),
            focus: L(`Общие точки с $y = kx$: $-x^2 - ${t(C)} = kx$, то есть $x^2 + kx + ${t(C)} = 0$. Одна точка — когда корень один (касание) или когда один из двух корней выколот.`, `$y = kx$ менен жалпы чекиттер: $-x^2 - ${t(C)} = kx$, башкача айтканда $x^2 + kx + ${t(C)} = 0$. Бир чекит — тамыр бирөө болгондо (жанышуу) же эки тамырдын бири тешик болгондо.`),
            attention: L("Не забудьте прямую через выколотую точку: её часто теряют.", "Тешик чекит аркылуу өткөн түз сызыкты унутпаңыз: аны көп жоготушат."),
            solution: L(
                `Касание: $D = k^2 - ${t(4 * C)} = 0$, $k = \\pm ${t(2 * r)}$; точки касания $x = \\mp ${t(r)}$ не выколоты. Через выколотую точку $(${h}; ${t(-1 - C)})$: $k = ${t(-1 - C)} : (${h}) = ${t(through)}$. Ответ: $k = ${truth.map(t).join("; k = ")}$.`,
                `Жанышуу: $D = k^2 - ${t(4 * C)} = 0$, $k = \\pm ${t(2 * r)}$; жанышуу чекиттери $x = \\mp ${t(r)}$ тешик эмес. Тешик чекит $(${h}; ${t(-1 - C)})$ аркылуу: $k = ${t(-1 - C)} : (${h}) = ${t(through)}$. Жообу: $k = ${truth.map(t).join("; k = ")}$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "graph", line: "kx", counts: [1] },
    });
};

/* ───────────── s − 1/x with a hole ───────────── */

const shiftedHyperbola: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const a = pick(rng, [-5, -4, -2, -1, 1, 2, 4, 5]);
    const s = int(rng, -5, 5);
    const fn = `${s === 0 ? "" : `${s} `}- \\dfrac{${shifted(-a)}}{${texPoly([1, a, 0])}}`;
    const g: Graph = { segments: [
        { from: -Infinity, to: 0, fromClosed: false, toClosed: false, fn: hyp(-1, s) },
        { from: 0, to: Infinity, fromClosed: false, toClosed: false, fn: hyp(-1, s) },
    ], holes: [-a] };
    const holeY = s + 1 / a;
    const { truth, answer } = graphOptions(rng, g, 0, [
        { text: setOption([{ point: decimal(s) }]), explanation: L(`Потеряно значение в выколотой точке $x = ${-a}$: там $y = ${t(holeY)}$, и прямая $y = ${t(holeY)}$ тоже не имеет общих точек с графиком.`, `$x = ${-a}$ тешик чекиттеги маани жоголгон: ал жерде $y = ${t(holeY)}$, жана $y = ${t(holeY)}$ түз сызыгынын да график менен жалпы чекиттери жок.`) },
        { text: setOption([{ point: decimal(holeY) }]), explanation: L(`Потеряна асимптота: функция $${s} - \\dfrac{1}{x}$ никогда не принимает значение $${s}$.`, `Асимптота жоголгон: $${s} - \\dfrac{1}{x}$ функциясы эч качан $${s}$ маанисин кабыл албайт.`) },
        { text: setOption([s, s - 1 / a].sort((x, y) => x - y).map((v) => ({ point: decimal(v) }))), explanation: L(`Значение в выколотой точке: $${s} - \\dfrac{1}{${-a}} = ${t(holeY)}$.`, `Тешик чекиттеги маани: $${s} - \\dfrac{1}{${-a}} = ${t(holeY)}$.`) },
    ]);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, 0),
        intuition: {
            essence: L(`$${texPoly([1, a, 0])} = x(${shifted(-a)})$: дробь сокращается до $\\dfrac{1}{x}$, и $y = ${s === 0 ? "" : s} - \\dfrac{1}{x}$ с выколотой точкой при $x = ${-a}$.`, `$${texPoly([1, a, 0])} = x(${shifted(-a)})$: бөлчөк $\\dfrac{1}{x}$ ке чейин кыскарат, жана $y = ${s === 0 ? "" : s} - \\dfrac{1}{x}$, $x = ${-a}$ болгондо тешик чекит менен.`),
            focus: L(`Гипербола принимает все значения, кроме $${s}$ (горизонтальная асимптота). Ещё одно значение пропадает из-за выколотой точки.`, `Гипербола $${s}$ тен (горизонталдык асимптота) башка бардык маанилерди кабыл алат. Тешик чекиттин айынан дагы бир маани жоголот.`),
            attention: L("Ответов два: асимптота и значение в выколотой точке.", "Жооп экөө: асимптота жана тешик чекиттеги маани."),
            solution: L(
                `$y = ${s === 0 ? "" : s} - \\dfrac{1}{x}$, $x \\ne 0$, $x \\ne ${-a}$. Значение $${s}$ не принимается никогда; в выколотой точке было бы $y = ${t(holeY)}$. ${reading(truth, 0).ru} Ответ: $${answerTex(truth)}$.`,
                `$y = ${s === 0 ? "" : s} - \\dfrac{1}{x}$, $x \\ne 0$, $x \\ne ${-a}$. $${s}$ мааниси эч качан кабыл алынбайт; тешик чекитте $y = ${t(holeY)}$ болмок. ${reading(truth, 0).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: [0] },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── Three linear pieces ───────────── */

const brokenLine: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const count = pickCount(rng, 2, [1, 3]);
    const v = until(rng, (r) => {
        const x1 = int(r, -4, 3);
        const x2 = x1 + int(r, 1, 3);
        const k1 = pick(r, [0.5, 1, 1.5, 2, 2.5]);
        const k3 = pick(r, [0.5, 1, 1.5, 2, 2.5]);
        const B = int(r, -4, 8) / 2; // f at x1 (middle piece)
        const C = int(r, -8, 4) / 2; // f at x2
        const A = B + int(r, -2, 2) / 2; // left piece approaching x1
        const D = C + int(r, -2, 2) / 2; // right piece leaving x2
        return { x1, x2, k1, k3, A, B, C, D };
    }, (x) => x.C < x.B && Number.isInteger(((x.C - x.B) / (x.x2 - x.x1)) * 2));
    const { x1, x2, k1, k3, A, B, C, D } = v;
    const k2 = (C - B) / (x2 - x1);
    const l1 = A - k1 * x1, l2 = B - k2 * x1, l3 = D - k3 * x2;
    const g: Graph = { segments: [
        { from: -Infinity, to: x1, fromClosed: false, toClosed: false, fn: poly(0, k1, l1) },
        { from: x1, to: x2, fromClosed: true, toClosed: true, fn: poly(0, k2, l2) },
        { from: x2, to: Infinity, fromClosed: false, toClosed: false, fn: poly(0, k3, l3) },
    ], holes: [] };
    const fn = cases([[texPoly([k1, l1]), `x < ${x1}`], [texPoly([k2, l2]), `${x1} \\le x \\le ${x2}`], [texPoly([k3, l3]), `x > ${x2}`]]);
    const { truth, answer } = graphOptions(rng, g, count);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, count),
        intuition: {
            essence: L("График — ломаная из трёх кусков прямых. Каждый кусок строится по двум точкам.", "График — түз сызыктардын үч бөлүгүнөн турган сынык сызык. Ар бир бөлүк эки чекит боюнча түзүлөт."),
            focus: L(`Вычислите значения на концах кусков: при $x = ${x1}$ и $x = ${x2}$ для каждого из соседних кусков. Отметьте, какие концы входят, а какие выколоты.`, `Бөлүктөрдүн учтарындагы маанилерди эсептеңиз: ар бир коңшу бөлүк үчүн $x = ${x1}$ жана $x = ${x2}$ болгондо. Кайсы учтар кирерин, кайсылары тешик экенин белгилеңиз.`),
            attention: L("Число общих точек меняется на уровнях концов кусков. Выколотый конец сам точкой графика не является.", "Жалпы чекиттердин саны бөлүктөрдүн учтарынын деңгээлдеринде өзгөрөт. Тешик уч графиктин чекити болуп саналбайт."),
            solution: L(
                `Левый луч подходит к точке $(${x1}; ${t(A)})$${A === B ? "" : " (не входит)"}, средний отрезок идёт от $(${x1}; ${t(B)})$ до $(${x2}; ${t(C)})$, правый луч начинается в $(${x2}; ${t(D)})$${C === D ? "" : " (не входит)"}. ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `Сол шоола $(${x1}; ${t(A)})$ чекитине жакындайт${A === B ? "" : " (кирбейт)"}, ортоңку кесинди $(${x1}; ${t(B)})$ дан $(${x2}; ${t(C)})$ га чейин барат, оң шоола $(${x2}; ${t(D)})$ дан башталат${C === D ? "" : " (кирбейт)"}. ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── A parabola glued to a hyperbola ───────────── */

const parabolaAndHyperbola: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const h = int(rng, -6, -2);
    const v = h + int(rng, 1, 4);
    const p = h * (h - v) * (h - v); // continuous at x = h
    const count = rng() < 0.6 ? "one-or-two" : pick(rng, [1, 3] as Count[]);
    const g: Graph = { segments: [
        { from: -Infinity, to: h, fromClosed: false, toClosed: false, fn: hyp(p, 0) },
        { from: h, to: Infinity, fromClosed: true, toClosed: false, fn: poly(1, -2 * v, v * v) },
    ], holes: [] };
    const fn = cases([[texPoly([1, -2 * v, v * v]), `x \\ge ${h}`], [`-\\dfrac{${-p}}{x}`, `x < ${h}`]]);
    const { truth, answer } = graphOptions(rng, g, count);
    const joint = (h - v) * (h - v);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, count),
        intuition: {
            essence: L(`При $x \\ge ${h}$ график — часть параболы $y = (${shifted(v)})^2$, при $x < ${h}$ — ветвь гиперболы.`, `$x \\ge ${h}$ болгондо график — $y = (${shifted(v)})^2$ параболасынын бөлүгү, $x < ${h}$ болгондо — гиперболанын бутагы.`),
            focus: L(`Обе части сходятся в точке $(${h}; ${joint})$. Гипербола при $x \\to -\\infty$ прижимается к оси абсцисс, оставаясь выше неё.`, `Эки бөлүк тең $(${h}; ${joint})$ чекитинде жолугат. $x \\to -\\infty$ болгондо гипербола абсцисса огуна жабышат, андан жогору калып.`),
            attention: L("Ключевые уровни: $0$ (вершина параболы и асимптота гиперболы) и ордината точки стыка.", "Негизги деңгээлдер: $0$ (параболанын чокусу жана гиперболанын асимптотасы) жана улануу чекитинин ординатасы."),
            solution: L(
                `Вершина параболы $(${v}; 0)$, стык в $(${h}; ${joint})$; гипербола принимает значения от $0$ до $${joint}$, не достигая их. ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `Параболанын чокусу $(${v}; 0)$, улануу $(${h}; ${joint})$ чекитинде; гипербола $0$дөн $${joint}$гө чейинки маанилерди аларга жетпей кабыл алат. ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── ½(|x/a − a/x| + x/a + a/x) = max(x/a, a/x) ───────────── */

const maxOfTwo: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const a = pick(rng, [0.5, 1.5, 2, 2.5, 3, 4, 4.5, 5]);
    const count = pickCount(rng, 1, [2, 0]);
    const A = t(a);
    const fn = `\\dfrac{1}{2}\\left(\\left|\\dfrac{x}{${A}} - \\dfrac{${A}}{x}\\right| + \\dfrac{x}{${A}} + \\dfrac{${A}}{x}\\right)`;
    const g: Graph = { segments: [
        { from: -Infinity, to: -a, fromClosed: false, toClosed: true, fn: hyp(a, 0) },
        { from: -a, to: 0, fromClosed: true, toClosed: false, fn: poly(0, 1 / a, 0) },
        { from: 0, to: a, fromClosed: false, toClosed: true, fn: hyp(a, 0) },
        { from: a, to: Infinity, fromClosed: true, toClosed: false, fn: poly(0, 1 / a, 0) },
    ], holes: [] };
    const { truth, answer } = graphOptions(rng, g, count);

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, count),
        intuition: {
            essence: L("Выражение $\\dfrac{1}{2}(|u - v| + u + v)$ равно большему из чисел $u$ и $v$. Значит, $y = \\max\\left(\\dfrac{x}{a}; \\dfrac{a}{x}\\right)$.", "$\\dfrac{1}{2}(|u - v| + u + v)$ туюнтмасы $u$ жана $v$ сандарынын чоңуна барабар. Демек, $y = \\max\\left(\\dfrac{x}{a}; \\dfrac{a}{x}\\right)$."),
            focus: L(`Сравните $\\dfrac{x}{${A}}$ и $\\dfrac{${A}}{x}$: они равны при $x = \\pm ${A}$. На каждом промежутке график — либо кусок прямой, либо кусок гиперболы.`, `$\\dfrac{x}{${A}}$ жана $\\dfrac{${A}}{x}$ ти салыштырыңыз: алар $x = \\pm ${A}$ болгондо барабар. Ар бир аралыкта график же түз сызыктын бөлүгү, же гиперболанын бөлүгү.`),
            attention: L("При $x > 0$ наименьшее значение $1$ (в точке $x = a$), при $x < 0$ все значения лежат в $[-1; 0)$, минимум $-1$ в точке $x = -a$. И $x = 0$ не входит в область определения.", "$x > 0$ болгондо эң кичине маани $1$ ($x = a$ чекитинде), $x < 0$ болгондо бардык маанилер $[-1; 0)$ аралыгында, минимуму $-1$ $x = -a$ чекитинде. $x = 0$ аныкталуу областына кирбейт."),
            solution: L(
                `При $x > 0$: $y = \\dfrac{${A}}{x}$ на $(0; ${A}]$ и $y = \\dfrac{x}{${A}}$ на $[${A}; +\\infty)$, наименьшее значение $1$. При $x < 0$: $y = \\dfrac{${A}}{x}$ на $(-\\infty; -${A}]$ и $y = \\dfrac{x}{${A}}$ на $[-${A}; 0)$, значения от $-1$ до $0$, не достигая нуля. ${reading(truth, count).ru} Ответ: $${answerTex(truth)}$.`,
                `$x > 0$ болгондо: $(0; ${A}]$ аралыгында $y = \\dfrac{${A}}{x}$, $[${A}; +\\infty)$ аралыгында $y = \\dfrac{x}{${A}}$, эң кичине маани $1$. $x < 0$ болгондо: $(-\\infty; -${A}]$ аралыгында $y = \\dfrac{${A}}{x}$, $[-${A}; 0)$ аралыгында $y = \\dfrac{x}{${A}}$, маанилери $-1$ден $0$гө чейин, нөлгө жетпейт. ${reading(truth, count).ky} Жообу: $${answerTex(truth)}$.`,
            ),
        },
        answer,
        problem: { solver: "graph", line: "m", counts: countsOf(count) },
        drawing: graphDrawing(g), drawingIn: "aside",
    });
};

/* ───────────── −1/|x| with two holes; lines y = kx ───────────── */

const reciprocalModulusKx: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const q = pick(rng, [0.5, 1, 2, 2.5, 4, 5]);
    const Q = t(q);
    const fn = `\\dfrac{${q === 1 ? "" : Q}|x| - 1}{|x| - ${q === 1 ? "" : Q}x^2}`;
    const k = q * q;
    const correct = setOption([{ point: decimal(-k) }, { point: decimal(0) }, { point: decimal(k) }]);
    const wrong: WrongOption[] = [
        { text: setOption([{ point: decimal(0) }]), explanation: L(`Не учтены выколотые точки $(\\pm ${t(1 / q)}; ${t(-q)})$: прямые через них тоже не имеют общих точек с графиком.`, `Тешик чекиттер $(\\pm ${t(1 / q)}; ${t(-q)})$ эсепке алынган жок: алар аркылуу өткөн түз сызыктардын да график менен жалпы чекиттери жок.`) },
        { text: setOption([{ point: decimal(-k) }, { point: decimal(k) }]), explanation: L("Прямая $y = 0$ — асимптота: при $k = 0$ общих точек тоже нет.", "$y = 0$ түз сызыгы — асимптота: $k = 0$ болгондо да жалпы чекиттер жок.") },
        { text: setOption([{ point: decimal(-q) }, { point: decimal(0) }, { point: decimal(q) }]), explanation: L(`Угловой коэффициент прямой через точку $(${t(1 / q)}; ${t(-q)})$ — это $\\dfrac{y}{x} = ${t(-k)}$, а не ордината.`, `$(${t(1 / q)}; ${t(-q)})$ чекити аркылуу өткөн түз сызыктын бурчтук коэффициенти — $\\dfrac{y}{x} = ${t(-k)}$, ордината эмес.`) },
    ];

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: prompt(fn, 0, "kx"),
        intuition: {
            essence: L(`Знаменатель: $|x|(1 - ${q === 1 ? "" : Q}|x|)$, числитель: $-(1 - ${q === 1 ? "" : Q}|x|)$. После сокращения $y = -\\dfrac{1}{|x|}$, но при $|x| = ${t(1 / q)}$ точки выколоты.`, `Бөлүм: $|x|(1 - ${q === 1 ? "" : Q}|x|)$, алым: $-(1 - ${q === 1 ? "" : Q}|x|)$. Кыскартуудан кийин $y = -\\dfrac{1}{|x|}$, бирок $|x| = ${t(1 / q)}$ болгондо чекиттер тешик.`),
            focus: L("График $y = -\\dfrac{1}{|x|}$ — две ветви под осью абсцисс. Любая прямая $y = kx$ с $k \\ne 0$ пересекает ровно одну из них ровно в одной точке.", "$y = -\\dfrac{1}{|x|}$ графиги — абсцисса огунан төмөн эки бутак. $k \\ne 0$ болгон каалаган $y = kx$ түз сызыгы алардын бирин так бир чекитте кесет."),
            attention: L("Общих точек нет, если $k = 0$ или если единственная точка пересечения выколота.", "Эгер $k = 0$ болсо же жалгыз кесилишүү чекити тешик болсо, жалпы чекиттер жок."),
            solution: L(
                `$y = -\\dfrac{1}{|x|}$, $x \\ne 0$, $x \\ne \\pm ${t(1 / q)}$. Выколотые точки $(${t(1 / q)}; ${t(-q)})$ и $(${t(-1 / q)}; ${t(-q)})$; прямые через них: $k = ${t(-q)} : ${t(1 / q)} = ${t(-k)}$ и $k = ${t(-q)} : (${t(-1 / q)}) = ${t(k)}$. Ещё $k = 0$ — асимптота. Ответ: $k = ${t(-k)}; k = 0; k = ${t(k)}$.`,
                `$y = -\\dfrac{1}{|x|}$, $x \\ne 0$, $x \\ne \\pm ${t(1 / q)}$. Тешик чекиттер $(${t(1 / q)}; ${t(-q)})$ жана $(${t(-1 / q)}; ${t(-q)})$; алар аркылуу өткөн түз сызыктар: $k = ${t(-q)} : ${t(1 / q)} = ${t(-k)}$ жана $k = ${t(-q)} : (${t(-1 / q)}) = ${t(k)}$. Дагы $k = 0$ — асимптота. Жообу: $k = ${t(-k)}; k = 0; k = ${t(k)}$.`,
            ),
        },
        answer: options(rng, correct, wrong),
        problem: { solver: "graph", line: "kx", counts: [0] },
    });
};

export const oge22 = {
    "oge22-abs-parabolas": { title: L("Функция с x|x|: две половины парабол", "x|x| бар функция: эки жарым парабола"), make: absParabolas },
    "oge22-parabola-line": { title: L("Кусочная функция: парабола и прямая", "Бөлүктүү функция: парабола жана түз сызык"), make: parabolaAndLine },
    "oge22-parabola-modulus": { title: L("Парабола с модулем линейного выражения", "Сызыктуу туюнтманын модулу бар парабола"), make: parabolaWithModulus },
    "oge22-modulus-parabola": { title: L("Модуль квадратного трёхчлена", "Квадраттык үч мүчөнүн модулу"), make: modulusOfParabola },
    "oge22-cancelled-modulus": { title: L("Сокращение дроби с модулем: выколотая точка", "Модулу бар бөлчөктү кыскартуу: тешик чекит"), make: cancelledModulus },
    "oge22-hyperbola-kx": { title: L("Гипербола с выколотой точкой и прямая y = kx", "Тешик чекити бар гипербола жана y = kx түз сызыгы"), make: hyperbolaWithHole },
    "oge22-parabola-kx": { title: L("Парабола с выколотой точкой и прямая y = kx", "Тешик чекити бар парабола жана y = kx түз сызыгы"), make: parabolaWithHoleKx },
    "oge22-shifted-hyperbola": { title: L("Сдвинутая гипербола: асимптота и выколотая точка", "Жылдырылган гипербола: асимптота жана тешик чекит"), make: shiftedHyperbola },
    "oge22-broken-line": { title: L("Кусочно-линейная функция", "Бөлүктүү-сызыктуу функция"), make: brokenLine },
    "oge22-parabola-hyperbola": { title: L("Кусочная функция: парабола и гипербола", "Бөлүктүү функция: парабола жана гипербола"), make: parabolaAndHyperbola },
    "oge22-max": { title: L("Функция-максимум с модулем", "Модулу бар максимум-функция"), make: maxOfTwo },
    "oge22-reciprocal-modulus": { title: L("−1/|x| с выколотыми точками и прямая y = kx", "Тешик чекиттери бар −1/|x| жана y = kx түз сызыгы"), make: reciprocalModulusKx },
} satisfies Record<string, { title: Localized; make: Generator }>;
