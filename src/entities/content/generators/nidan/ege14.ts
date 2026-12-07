import type { Localized } from "../../model/types";
import { createRng, int, pick } from "../random";
import { L, task, type Generator } from "./common";
import { exactRoot, fieldsAnswer, until, wrong } from "./geometry";

/**
 * ЕГЭ профильного уровня, task 14: solid geometry. Part а) is a proof, part б) a calculation;
 * the site checks part б). Answers are computed in coordinates and written exactly; the verifier
 * rebuilds each solid in 3D and also checks the claim of part а).
 */

type V = [number, number, number];
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const norm2 = (a: V) => dot(a, a);
/** Squared distance from P to the plane ABC. */
const planeDist2 = (P: V, A: V, B: V, C: V) => {
    const n = cross(sub(B, A), sub(C, A));
    return dot(n, sub(P, A)) ** 2 / norm2(n);
};
/** Squared distance from P to the line AB. */
const lineDist2 = (P: V, A: V, B: V) => norm2(cross(sub(P, A), sub(B, A))) / norm2(sub(B, A));

const FORMAT = L(
    "Ответ к пункту б). Корни и π можно писать так: 4√6/3, 8√2π.",
    "б) пунктунун жообу. Тамырларды жана π ни мындай жазууга болот: 4√6/3, 8√2π.",
);

const exact = (square: number) => exactRoot(square)!;

const answer = (value: number, mistakes: ReturnType<typeof wrong>[] = []) => ({ ...fieldsAnswer([{ value }], mistakes, true), answerFormat: FORMAT });

/* ───────────── A cylinder: the angle between skew lines and a distance ───────────── */

const CYLINDER: { theta: number; phi: number; kappa2: number }[] = [
    { theta: 30, phi: 60, kappa2: 2 },
    { theta: 45, phi: 60, kappa2: 1 },
    { theta: 30, phi: 45, kappa2: 0.5 },
];

const cylinder: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { theta, phi, kappa2 } = pick(rng, CYLINDER);
    const k = int(rng, 1, 6);
    const d = 2 * k; // AC, the diameter
    const rad = (deg: number) => (deg * Math.PI) / 180;
    const bc = d * Math.cos(rad(theta));
    const h = exact(d * d * kappa2);
    const ab = exact((d * Math.sin(rad(theta))) ** 2);
    const A: V = [d, 0, 0];
    const B: V = [bc * Math.cos(rad(theta)), bc * Math.sin(rad(theta)), 0];
    const C1: V = [0, 0, h.value];
    const askDistance = rng() < 0.6;
    const dist = exact(lineDist2(B, A, C1));
    const area = exact(d * d * h.value * h.value); // π·d·h without π
    const value = askDistance ? dist.value : area.value * Math.PI;
    const shown = askDistance ? dist.text : `${area.text}π`;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В цилиндре образующая перпендикулярна плоскости основания. На окружности одного из оснований цилиндра выбраны точки $A$, $B$ и $C$, а на окружности другого основания — точка $C_1$, причём $CC_1$ — образующая цилиндра, а $AC$ — диаметр основания. Известно, что $\\angle ACB = ${theta}^\\circ$, $AB = ${ab.tex}$, $CC_1 = ${h.tex}$.\nа) Докажите, что угол между прямыми $AC_1$ и $BC$ равен $${phi}^\\circ$.\nб) Найдите ${askDistance ? "расстояние от точки $B$ до прямой $AC_1$" : "площадь боковой поверхности цилиндра"}.`,
            `Цилиндрде түзүүчү негиздин тегиздигине перпендикуляр. Цилиндрдин бир негизинин айланасында $A$, $B$ жана $C$ чекиттери, ал эми экинчи негизинин айланасында $C_1$ чекити тандалган, мында $CC_1$ — цилиндрдин түзүүчүсү, ал эми $AC$ — негиздин диаметри. $\\angle ACB = ${theta}^\\circ$, $AB = ${ab.tex}$, $CC_1 = ${h.tex}$ экени белгилүү.\nа) $AC_1$ жана $BC$ түз сызыктарынын ортосундагы бурч $${phi}^\\circ$ ка барабар экенин далилдеңиз.\nб) ${askDistance ? "$B$ чекитинен $AC_1$ түз сызыгына чейинки аралыкты" : "цилиндрдин каптал бетинин аянтын"} табыңыз.`,
        ),
        intuition: {
            essence: L("$AC$ — диаметр, поэтому $\\angle ABC = 90^\\circ$. Прямая $AB$ перпендикулярна $BC$ и образующей $CC_1$, а значит, и всей плоскости $BCC_1$.", "$AC$ — диаметр, ошондуктан $\\angle ABC = 90^\\circ$. $AB$ түз сызыгы $BC$ га жана $CC_1$ түзүүчүсүнө перпендикуляр, демек бүт $BCC_1$ тегиздигине да перпендикуляр."),
            focus: L("Удобно ввести координаты: $C$ в начале, $CA$ по оси $Ox$, $CC_1$ по оси $Oz$.", "Координаттарды киргизүү ыңгайлуу: $C$ башталышта, $CA$ — $Ox$ огу боюнча, $CC_1$ — $Oz$ огу боюнча."),
            attention: L(askDistance ? "Расстояние от точки до прямой: высота треугольника $ABC_1$, опущенная из $B$, или формула $\\dfrac{|\\vec{AB} \\times \\vec{AC_1}|}{|\\vec{AC_1}|}$." : "Боковая поверхность: $S = 2\\pi R\\cdot h$, где $2R = AC$.", askDistance ? "Чекиттен түз сызыкка чейинки аралык: $ABC_1$ үч бурчтугунун $B$ дан түшүрүлгөн бийиктиги, же $\\dfrac{|\\vec{AB} \\times \\vec{AC_1}|}{|\\vec{AC_1}|}$ формуласы." : "Каптал бет: $S = 2\\pi R\\cdot h$, мында $2R = AC$."),
            solution: L(
                `$AC = \\dfrac{AB}{\\sin ${theta}^\\circ} = ${d}$, $BC = ${d}\\cos ${theta}^\\circ$. а) $\\cos\\angle(AC_1, BC) = \\dfrac{|\\vec{CA}\\cdot\\vec{CB}|}{AC_1\\cdot BC} = \\dfrac{AC\\cos ${theta}^\\circ}{\\sqrt{AC^2 + CC_1^2}} = \\cos ${phi}^\\circ$. б) ${askDistance ? `В треугольнике $ABC_1$ угол $B$ прямой ($AB \\perp BC$, $AB \\perp CC_1$ — значит, $AB \\perp BC_1$), поэтому искомое расстояние $= \\dfrac{AB\\cdot BC_1}{AC_1} = ${dist.tex}$` : `$S = \\pi\\cdot AC\\cdot CC_1 = \\pi\\cdot ${d}\\cdot ${h.tex} = ${area.tex}\\pi$`}. Ответ: ${shown}.`,
                `$AC = \\dfrac{AB}{\\sin ${theta}^\\circ} = ${d}$, $BC = ${d}\\cos ${theta}^\\circ$. а) $\\cos\\angle(AC_1, BC) = \\dfrac{|\\vec{CA}\\cdot\\vec{CB}|}{AC_1\\cdot BC} = \\dfrac{AC\\cos ${theta}^\\circ}{\\sqrt{AC^2 + CC_1^2}} = \\cos ${phi}^\\circ$. б) ${askDistance ? `$ABC_1$ үч бурчтугунда $B$ бурчу тик ($AB \\perp BC$, $AB \\perp CC_1$ — демек, $AB \\perp BC_1$), ошондуктан изделген аралык $= \\dfrac{AB\\cdot BC_1}{AC_1} = ${dist.tex}$` : `$S = \\pi\\cdot AC\\cdot CC_1 = \\pi\\cdot ${d}\\cdot ${h.tex} = ${area.tex}\\pi$`}. Жообу: ${shown}.`,
            ),
        },
        answer: answer(value, askDistance ? [wrong([Math.sqrt(norm2(sub(B, C1)))], "Это длина $BC_1$, а нужна высота треугольника $ABC_1$ из вершины $B$.", "Бул $BC_1$ дин узундугу, ал эми $ABC_1$ үч бурчтугунун $B$ чокусунан түшүрүлгөн бийиктиги керек.")]
            : [wrong([2 * Math.PI * d * h.value], "Радиус — половина диаметра $AC$: $S = 2\\pi R h = \\pi\\cdot AC\\cdot h$.", "Радиус — $AC$ диаметринин жарымы: $S = 2\\pi R h = \\pi\\cdot AC\\cdot h$.")]),
        problem: { solver: "ege14-cylinder", given: { theta, phi }, ab: ab.value, h: h.value, ask: askDistance ? "distance" : "area" },
    });
};

/* ───────────── A regular quadrilateral pyramid ───────────── */

const pyramid: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { a, b } = until(rng, (g) => ({ a: 2 * int(g, 1, 6), b: int(g, 2, 14) }), (v) => v.b * v.b > (v.a * v.a) / 2 + 0.5);
    const h = Math.sqrt(b * b - (a * a) / 2);
    const A: V = [-a / 2, -a / 2, 0], C: V = [a / 2, a / 2, 0], D: V = [-a / 2, a / 2, 0], S: V = [0, 0, h];
    const askDistance = rng() < 0.6;
    const apothem2 = b * b - (a * a) / 4;
    const dist = exact(planeDist2(A, S, C, D));
    const cos = exact((a * a) / 4 / apothem2);
    const r = askDistance ? dist : cos;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В правильной четырёхугольной пирамиде $SABCD$ сторона основания $AB$ равна ${a}, а боковое ребро $SA$ равно ${b}.\nа) Докажите, что прямая $AB$ параллельна плоскости $SCD$.\nб) Найдите ${askDistance ? "расстояние от точки $A$ до плоскости $SCD$" : "косинус угла между боковой гранью и плоскостью основания"}.`,
            `$SABCD$ туура төрт бурчтуу пирамидасында негиздин $AB$ жагы ${a} ке, ал эми $SA$ каптал кыры ${b} ге барабар.\nа) $AB$ түз сызыгы $SCD$ тегиздигине параллель экенин далилдеңиз.\nб) ${askDistance ? "$A$ чекитинен $SCD$ тегиздигине чейинки аралыкты" : "каптал грань менен негиздин тегиздигинин ортосундагы бурчтун косинусун"} табыңыз.`,
        ),
        intuition: {
            essence: L("$AB \\parallel CD$, а $CD$ лежит в плоскости $SCD$. Поэтому все точки прямой $AB$ одинаково удалены от этой плоскости.", "$AB \\parallel CD$, ал эми $CD$ $SCD$ тегиздигинде жатат. Ошондуктан $AB$ түз сызыгынын бардык чекиттери бул тегиздиктен бирдей аралыкта."),
            focus: L("Возьмите середины $M$ и $K$ рёбер $AB$ и $CD$: треугольник $SMK$ перпендикулярен ребру $CD$ и содержит нужные высоты и углы.", "$AB$ жана $CD$ кырларынын ортолору $M$ менен $K$ ны алыңыз: $SMK$ үч бурчтугу $CD$ кырына перпендикуляр жана керектүү бийиктиктерди, бурчтарды камтыйт."),
            attention: L("Высота пирамиды $SO = \\sqrt{SA^2 - OA^2}$, апофема $SK = \\sqrt{SA^2 - \\left(\\dfrac{AB}{2}\\right)^2}$.", "Пирамиданын бийиктиги $SO = \\sqrt{SA^2 - OA^2}$, апофема $SK = \\sqrt{SA^2 - \\left(\\dfrac{AB}{2}\\right)^2}$."),
            solution: L(
                `а) $AB \\parallel CD$, $CD \\subset (SCD)$, значит, $AB \\parallel (SCD)$. б) $SO^2 = ${b * b} - ${(a * a) / 2} = ${b * b - (a * a) / 2}$, $SK^2 = ${b * b} - ${(a * a) / 4} = ${apothem2}$. ${askDistance ? `Расстояние от $A$ до $(SCD)$ равно расстоянию от $M$ до прямой $SK$, то есть высоте треугольника $SMK$: $\\dfrac{MK\\cdot SO}{SK} = ${r.tex}$` : `$\\cos\\angle SKO = \\dfrac{OK}{SK} = \\dfrac{${a / 2}}{\\sqrt{${apothem2}}} = ${r.tex}$`}. Ответ: ${r.text}.`,
                `а) $AB \\parallel CD$, $CD \\subset (SCD)$, демек $AB \\parallel (SCD)$. б) $SO^2 = ${b * b} - ${(a * a) / 2} = ${b * b - (a * a) / 2}$, $SK^2 = ${b * b} - ${(a * a) / 4} = ${apothem2}$. ${askDistance ? `$A$ дан $(SCD)$ га чейинки аралык $M$ ден $SK$ түз сызыгына чейинки аралыкка, башкача айтканда $SMK$ үч бурчтугунун бийиктигине барабар: $\\dfrac{MK\\cdot SO}{SK} = ${r.tex}$` : `$\\cos\\angle SKO = \\dfrac{OK}{SK} = \\dfrac{${a / 2}}{\\sqrt{${apothem2}}} = ${r.tex}$`}. Жообу: ${r.text}.`,
            ),
        },
        answer: answer(r.value, askDistance ? [wrong([Math.sqrt(planeDist2([0, 0, 0], S, C, D))], "Это расстояние от центра $O$, оно вдвое меньше: точка $A$ дальше от плоскости $SCD$.", "Бул $O$ борборунан аралык, ал эки эсе кичине: $A$ чекити $SCD$ тегиздигинен алысыраак.")] : []),
        problem: { solver: "ege14-pyramid", given: { a, b }, ask: askDistance ? "distance" : "cos" },
    });
};

/* ───────────── A rectangular box: the distance to a diagonal plane ───────────── */

const box: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { p, q, r } = until(rng, (g) => ({ p: int(g, 1, 12), q: int(g, 1, 12), r: int(g, 1, 12) }), (v) => new Set([v.p, v.q, v.r]).size >= 2);
    const A: V = [0, 0, 0], B: V = [p, 0, 0], D: V = [0, q, 0], A1: V = [0, 0, r];
    const d = exact(planeDist2(A, A1, B, D));
    const s2 = p * p * q * q + q * q * r * r + r * r * p * p;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В прямоугольном параллелепипеде $ABCDA_1B_1C_1D_1$ известны длины рёбер: $AB = ${p}$, $AD = ${q}$, $AA_1 = ${r}$.\nа) Докажите, что объём пирамиды $AA_1BD$ составляет шестую часть объёма параллелепипеда.\nб) Найдите расстояние от точки $A$ до плоскости $A_1BD$.`,
            `$ABCDA_1B_1C_1D_1$ тик бурчтуу параллелепипединде кырлардын узундуктары белгилүү: $AB = ${p}$, $AD = ${q}$, $AA_1 = ${r}$.\nа) $AA_1BD$ пирамидасынын көлөмү параллелепипеддин көлөмүнүн алтыдан бирин түзөрүн далилдеңиз.\nб) $A$ чекитинен $A_1BD$ тегиздигине чейинки аралыкты табыңыз.`,
        ),
        intuition: {
            essence: L("Пирамида $AA_1BD$ — прямоугольный тетраэдр: три ребра из вершины $A$ попарно перпендикулярны.", "$AA_1BD$ пирамидасы — тик бурчтуу тетраэдр: $A$ чокусунан чыккан үч кыр өз ара перпендикуляр."),
            focus: L("Объём этой пирамиды можно посчитать двумя способами: с основанием $ABD$ и с основанием $A_1BD$. Высота ко второму основанию — искомое расстояние.", "Бул пирамиданын көлөмүн эки жол менен эсептөөгө болот: $ABD$ негизи менен жана $A_1BD$ негизи менен. Экинчи негизге түшүрүлгөн бийиктик — изделген аралык."),
            attention: L("Площадь треугольника $A_1BD$ удобно найти через векторное произведение или по формуле $S^2 = S_{ABD}^2 + S_{AA_1B}^2 + S_{AA_1D}^2$.", "$A_1BD$ үч бурчтугунун аянтын вектордук көбөйтүндү аркылуу же $S^2 = S_{ABD}^2 + S_{AA_1B}^2 + S_{AA_1D}^2$ формуласы боюнча табуу ыңгайлуу."),
            solution: L(
                `а) $V_{AA_1BD} = \\dfrac{1}{3}\\cdot\\dfrac{${p}\\cdot ${q}}{2}\\cdot ${r} = \\dfrac{1}{6}\\cdot ${p * q * r}$. б) $S_{A_1BD} = \\dfrac{1}{2}\\sqrt{${p * p}\\cdot ${q * q} + ${q * q}\\cdot ${r * r} + ${r * r}\\cdot ${p * p}} = \\dfrac{\\sqrt{${s2}}}{2}$. Из $V = \\dfrac{1}{3}S_{A_1BD}\\cdot d$: $d = \\dfrac{${p * q * r}}{\\sqrt{${s2}}} = ${d.tex}$. Ответ: ${d.text}.`,
                `а) $V_{AA_1BD} = \\dfrac{1}{3}\\cdot\\dfrac{${p}\\cdot ${q}}{2}\\cdot ${r} = \\dfrac{1}{6}\\cdot ${p * q * r}$. б) $S_{A_1BD} = \\dfrac{1}{2}\\sqrt{${p * p}\\cdot ${q * q} + ${q * q}\\cdot ${r * r} + ${r * r}\\cdot ${p * p}} = \\dfrac{\\sqrt{${s2}}}{2}$. $V = \\dfrac{1}{3}S_{A_1BD}\\cdot d$ дан: $d = \\dfrac{${p * q * r}}{\\sqrt{${s2}}} = ${d.tex}$. Жообу: ${d.text}.`,
            ),
        },
        answer: answer(d.value, [wrong([(p * q * r) / Math.sqrt(p * p + q * q + r * r)], "Знаменатель — не длина диагонали: в формуле стоит удвоенная площадь треугольника $A_1BD$.", "Бөлүм — диагоналдын узундугу эмес: формулада $A_1BD$ үч бурчтугунун эки эселенген аянты турат.")]),
        problem: { solver: "ege14-box", given: { p, q, r } },
    });
};

/* ───────────── A regular triangular prism: a section and a distance ───────────── */

const prism: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { a, c, d } = until(rng, (g) => {
        const a = 2 * int(g, 1, 5);
        const c = g() < 0.5 ? a : int(g, 2, 10);
        const A: V = [0, 0, 0], C: V = [a / 2, (a * Math.sqrt(3)) / 2, 0], K: V = [a / 2, 0, c], B: V = [a, 0, 0];
        return { a, c, d: exactRoot(planeDist2(B, A, K, C)) };
    }, (v) => v.d !== null);
    const allEqual = a === c;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `${allEqual ? `В правильной треугольной призме $ABCA_1B_1C_1$ все рёбра равны ${a}.` : `В правильной треугольной призме $ABCA_1B_1C_1$ сторона основания равна ${a}, а боковое ребро равно ${c}.`} Точка $K$ — середина ребра $A_1B_1$.\nа) Докажите, что сечение призмы плоскостью $AKC$ является равнобедренной трапецией.\nб) Найдите расстояние от точки $B$ до плоскости $AKC$.`,
            `${allEqual ? `$ABCA_1B_1C_1$ туура үч бурчтуу призмасынын бардык кырлары ${a} кө барабар.` : `$ABCA_1B_1C_1$ туура үч бурчтуу призмасында негиздин жагы ${a} кө, ал эми каптал кыры ${c} гө барабар.`} $K$ чекити — $A_1B_1$ кырынын ортосу.\nа) Призманын $AKC$ тегиздиги менен кесилиши тең капталдуу трапеция экенин далилдеңиз.\nб) $B$ чекитинен $AKC$ тегиздигине чейинки аралыкты табыңыз.`,
        ),
        intuition: {
            essence: L("Плоскость пересекает параллельные основания по параллельным прямым: в верхнем основании сечение идёт через $K$ параллельно $AC$.", "Тегиздик параллель негиздерди параллель түз сызыктар боюнча кесет: жогорку негизде кесилиш $K$ аркылуу $AC$ га параллель өтөт."),
            focus: L("Прямая через $K$ параллельно $A_1C_1$ проходит через середину $L$ ребра $B_1C_1$: $KL = \\dfrac{AC}{2}$, а $AK = CL$ по симметрии.", "$K$ аркылуу $A_1C_1$ ге параллель түз сызык $B_1C_1$ кырынын ортосу $L$ аркылуу өтөт: $KL = \\dfrac{AC}{2}$, ал эми симметрия боюнча $AK = CL$."),
            attention: L("Для пункта б) удобны координаты: $A$ в начале, $AB$ по оси $Ox$. Расстояние до плоскости — по формуле через нормальный вектор.", "б) пункту үчүн координаталар ыңгайлуу: $A$ башталышта, $AB$ — $Ox$ огу боюнча. Тегиздикке чейинки аралык — нормаль вектор аркылуу формула менен."),
            solution: L(
                `а) Сечение $AKLC$: $KL \\parallel AC$, $KL = \\dfrac{1}{2}AC$, $AK = CL$ — равнобедренная трапеция. б) $A(0; 0; 0)$, $B(${a}; 0; 0)$, $C\\left(${a / 2}; ${a / 2}\\sqrt{3}; 0\\right)$, $K(${a / 2}; 0; ${c})$. Нормаль к плоскости $AKC$: $\\vec{n} = \\vec{AK} \\times \\vec{AC}$. Расстояние $\\dfrac{|\\vec{n}\\cdot\\vec{AB}|}{|\\vec{n}|} = ${d!.tex}$. Ответ: ${d!.text}.`,
                `а) Кесилиш $AKLC$: $KL \\parallel AC$, $KL = \\dfrac{1}{2}AC$, $AK = CL$ — тең капталдуу трапеция. б) $A(0; 0; 0)$, $B(${a}; 0; 0)$, $C\\left(${a / 2}; ${a / 2}\\sqrt{3}; 0\\right)$, $K(${a / 2}; 0; ${c})$. $AKC$ тегиздигине нормаль: $\\vec{n} = \\vec{AK} \\times \\vec{AC}$. Аралык $\\dfrac{|\\vec{n}\\cdot\\vec{AB}|}{|\\vec{n}|} = ${d!.tex}$. Жообу: ${d!.text}.`,
            ),
        },
        answer: answer(d!.value),
        problem: { solver: "ege14-prism", given: allEqual ? { a } : { a, c }, c },
    });
};

export const ege14 = {
    "ege14-cylinder": { title: L("Цилиндр: угол между прямыми и расстояние", "Цилиндр: түз сызыктардын ортосундагы бурч жана аралык"), make: cylinder },
    "ege14-pyramid": { title: L("Правильная четырёхугольная пирамида", "Туура төрт бурчтуу пирамида"), make: pyramid },
    "ege14-box": { title: L("Прямоугольный параллелепипед: расстояние до плоскости", "Тик бурчтуу параллелепипед: тегиздикке чейинки аралык"), make: box },
    "ege14-prism": { title: L("Правильная треугольная призма: сечение и расстояние", "Туура үч бурчтуу призма: кесилиш жана аралык"), make: prism },
} satisfies Record<string, { title: Localized; make: Generator }>;
