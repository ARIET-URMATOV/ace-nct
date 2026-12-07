import type { Localized } from "../../model/types";
import { createRng, int, pick } from "../random";
import { L, num, t, task, type Generator } from "./common";
import { exactRoot, fieldsAnswer, isWhole, TRIPLES, until, wrong } from "./geometry";

/**
 * ЕГЭ профильного уровня, task 17: plane geometry with a proof in part а) and a calculation in б).
 * The site checks part б); the verifier rebuilds the figure and checks the claim of part а) too.
 */

const FORMAT = L("Ответ к пункту б). Корни можно писать так: 4√3, 5√3/4.", "б) пунктунун жообу. Тамырларды мындай жазууга болот: 4√3, 5√3/4.");

/* ───────────── A circle tangent to the sides of an angle ───────────── */

const tangentAngle: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { s, tt, r } = until(rng, (g) => {
        const [a, b, c] = pick(g, TRIPLES.slice(0, 6));
        const k = int(g, 1, 4);
        return g() < 0.5 ? { s: a * k, tt: b * k, r: c * k } : { s: b * k, tt: a * k, r: c * k };
    }, (v) => isWhole(((v.r * v.r) / v.s) * 100) && v.r <= 60);
    const ac = 2 * s, ab = 2 * tt;
    const no = (r * r) / s;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Окружность с центром в точке $O$ касается сторон угла с вершиной $N$ в точках $A$ и $B$. Отрезок $BC$ — диаметр этой окружности.\nа) Докажите, что прямая $AC$ параллельна биссектрисе угла $ANB$.\nб) Найдите длину отрезка $NO$, если известно, что $AC = ${ac}$ и $AB = ${ab}$.`,
            `Борбору $O$ чекитинде болгон айлана чокусу $N$ болгон бурчтун жактарына $A$ жана $B$ чекиттеринде жанат. $BC$ кесиндиси — бул айлананын диаметри.\nа) $AC$ түз сызыгы $ANB$ бурчунун биссектрисасына параллель экенин далилдеңиз.\nб) Эгер $AC = ${ac}$ жана $AB = ${ab}$ экени белгилүү болсо, $NO$ кесиндисинин узундугун табыңыз.`,
        ),
        intuition: {
            essence: L("$NO$ — биссектриса угла $ANB$, и она перпендикулярна хорде $AB$ (отрезки касательных $NA$ и $NB$ равны).", "$NO$ — $ANB$ бурчунун биссектрисасы, жана ал $AB$ хордасына перпендикуляр (жанымалардын $NA$ жана $NB$ кесиндилери барабар)."),
            focus: L("$\\angle BAC = 90^\\circ$, так как опирается на диаметр. Значит, $AC \\perp AB$, и $AC \\parallel NO$.", "$\\angle BAC = 90^\\circ$, анткени диаметрге таянат. Демек, $AC \\perp AB$, жана $AC \\parallel NO$."),
            attention: L("Пусть $M$ — точка пересечения $AB$ и $NO$. $OM$ — средняя линия треугольника $ABC$, а в прямоугольном треугольнике $NBO$ работает формула $OB^2 = OM\\cdot ON$.", "$M$ — $AB$ менен $NO$ нун кесилишкен чекити болсун. $OM$ — $ABC$ үч бурчтугунун орто сызыгы, ал эми $NBO$ тик бурчтуу үч бурчтугунда $OB^2 = OM\\cdot ON$ формуласы иштейт."),
            solution: L(
                `а) $NA = NB$ и $OA = OB$, поэтому $NO$ — серединный перпендикуляр к $AB$ и биссектриса угла $ANB$. $\\angle BAC = 90^\\circ$ (опирается на диаметр), значит, $AC \\perp AB$, и $AC \\parallel NO$. б) $BC = \\sqrt{${ac}^2 + ${ab}^2} = ${2 * r}$, $OB = ${r}$. $OM = \\dfrac{AC}{2} = ${s}$ (средняя линия). В прямоугольном треугольнике $NBO$ с высотой $BM$: $OB^2 = OM\\cdot ON$, $ON = \\dfrac{${r * r}}{${s}} = ${t(no)}$. Ответ: ${num(no)}.`,
                `а) $NA = NB$ жана $OA = OB$, ошондуктан $NO$ — $AB$ га орто перпендикуляр жана $ANB$ бурчунун биссектрисасы. $\\angle BAC = 90^\\circ$ (диаметрге таянат), демек $AC \\perp AB$, жана $AC \\parallel NO$. б) $BC = \\sqrt{${ac}^2 + ${ab}^2} = ${2 * r}$, $OB = ${r}$. $OM = \\dfrac{AC}{2} = ${s}$ (орто сызык). $BM$ бийиктиги бар $NBO$ тик бурчтуу үч бурчтугунда: $OB^2 = OM\\cdot ON$, $ON = \\dfrac{${r * r}}{${s}} = ${t(no)}$. Жообу: ${num(no)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: no }], [
            wrong([r], "Это радиус окружности, а $N$ лежит вне её.", "Бул айлананын радиусу, ал эми $N$ андан тышкары жатат."),
            wrong([(r * r) / tt], "Высота $BM$ опущена на $NO$, поэтому в формуле $OB^2 = OM\\cdot ON$ стоит $OM = \\dfrac{AC}{2}$, а не $\\dfrac{AB}{2}$.", "$BM$ бийиктиги $NO$ го түшүрүлгөн, ошондуктан $OB^2 = OM\\cdot ON$ формуласында $\\dfrac{AB}{2}$ эмес, $OM = \\dfrac{AC}{2}$ турат."),
        ]),
        problem: { solver: "ege17-tangent-angle", given: { ac, ab } },
    });
};

/* ───────────── A trapezoid cut into two isosceles triangles ───────────── */

const isoscelesSplit: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { cd, ac, bd } = until(rng, (g) => {
        const [x, y, z] = pick(g, TRIPLES.slice(0, 7));
        const k = int(g, 1, 4);
        const [cd, ac] = g() < 0.5 ? [x * k, y * k] : [y * k, x * k];
        return { cd, ac, bd: (z * k) / 2 };
    }, (v) => v.ac * v.ac > 2 * v.bd * v.bd + 1e-9);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Дана трапеция $ABCD$ с основаниями $AD$ и $BC$. Диагональ $BD$ разбивает её на два равнобедренных треугольника с основаниями $AD$ и $CD$.\nа) Докажите, что луч $AC$ — биссектриса угла $BAD$.\nб) Найдите $CD$, если известны диагонали трапеции: $AC = ${ac}$ и $BD = ${t(bd)}$.`,
            `Негиздери $AD$ жана $BC$ болгон $ABCD$ трапециясы берилген. $BD$ диагоналы аны негиздери $AD$ жана $CD$ болгон эки тең капталдуу үч бурчтукка бөлөт.\nа) $AC$ шооласы — $BAD$ бурчунун биссектрисасы экенин далилдеңиз.\nб) Эгер трапециянын диагоналдары белгилүү болсо: $AC = ${ac}$ жана $BD = ${t(bd)}$, $CD$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Из условия $AB = BD$ и $BC = BD$. Значит, $AB = BC$, и точки $A$, $C$, $D$ лежат на окружности с центром $B$ радиуса $BD$.", "Шарт боюнча $AB = BD$ жана $BC = BD$. Демек, $AB = BC$, жана $A$, $C$, $D$ чекиттери борбору $B$, радиусу $BD$ болгон айланада жатат."),
            focus: L("Продолжите $CB$ за точку $B$ до точки $E$ на этой окружности: $CE$ — диаметр, и $\\angle CDE = 90^\\circ$.", "$CB$ ны $B$ чекитинен ары бул айланадагы $E$ чекитине чейин улантыңыз: $CE$ — диаметр, жана $\\angle CDE = 90^\\circ$."),
            attention: L("Хорды $AD$ и $CE$ параллельны, а дуги между параллельными хордами равны: $DE = AC$.", "$AD$ жана $CE$ хордалары параллель, ал эми параллель хордалардын ортосундагы жаалар барабар: $DE = AC$."),
            solution: L(
                `а) $AB = BD = BC$, поэтому $\\angle BAC = \\angle BCA = \\angle CAD$ (накрест лежащие при $BC \\parallel AD$): $AC$ — биссектриса угла $BAD$. б) Точки $A$, $C$, $D$ лежат на окружности с центром $B$ и радиусом $${t(bd)}$. Пусть $CE$ — её диаметр по прямой $CB$. Так как $AD \\parallel CE$, $DE = AC = ${ac}$, а $\\angle CDE = 90^\\circ$. $CD = \\sqrt{CE^2 - DE^2} = \\sqrt{${t(2 * bd)}^2 - ${ac}^2} = ${cd}$. Ответ: ${cd}.`,
                `а) $AB = BD = BC$, ошондуктан $\\angle BAC = \\angle BCA = \\angle CAD$ ($BC \\parallel AD$ болгондо кайчылаш жаткан): $AC$ — $BAD$ бурчунун биссектрисасы. б) $A$, $C$, $D$ чекиттери борбору $B$, радиусу $${t(bd)}$ болгон айланада жатат. $CE$ — анын $CB$ түз сызыгы боюнча диаметри болсун. $AD \\parallel CE$ болгондуктан, $DE = AC = ${ac}$, ал эми $\\angle CDE = 90^\\circ$. $CD = \\sqrt{CE^2 - DE^2} = \\sqrt{${t(2 * bd)}^2 - ${ac}^2} = ${cd}$. Жообу: ${cd}.`,
            ),
        },
        answer: fieldsAnswer([{ value: cd }], [
            wrong([Math.sqrt(Math.abs(ac * ac - bd * bd))], "Это не прямоугольный треугольник: гипотенуза — диаметр $CE = 2BD$, а не $BD$.", "Бул тик бурчтуу үч бурчтук эмес: гипотенуза — $BD$ эмес, $CE = 2BD$ диаметри."),
        ]),
        problem: { solver: "ege17-isosceles-split", given: { ac, bd } },
    });
};

/* ───────────── AH = AO and the area of AHO ───────────── */

const ANGLES = [[120, 45, 15], [120, 15, 45], [60, 75, 45], [60, 45, 75], [60, 105, 15], [60, 15, 105]] as const;

const orthocentreCircumcentre: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [A, B, C] = pick(rng, ANGLES);
    const delta = Math.abs(B - C);
    const n = until(rng, (g) => int(g, 2, 60), (v) => v !== 0);
    const bcSquareFree = rng() < 0.5;
    const bc = bcSquareFree ? exactRoot(n)! : exactRoot(int(rng, 2, 12) ** 2)!;
    const bc2 = bc.value ** 2;
    // R² = BC²/3; S = ½·R²·sin δ.
    const sinText = { 30: "\\dfrac{1}{2}", 90: "1" }[delta as 30 | 90];
    const areaSquare = delta === 30 ? (bc2 / 12) ** 2 : (bc2 / 6) ** 2;
    const area = exactRoot(areaSquare)!;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В треугольнике $ABC$ угол $A$ равен $${A}^\\circ$. Прямые, содержащие высоты $BM$ и $CN$ треугольника $ABC$, пересекаются в точке $H$. Точка $O$ — центр окружности, описанной около треугольника $ABC$.\nа) Докажите, что $AH = AO$.\nб) Найдите площадь треугольника $AHO$, если $BC = ${bc.tex}$, $\\angle ABC = ${B}^\\circ$.`,
            `$ABC$ үч бурчтугунда $A$ бурчу $${A}^\\circ$ ка барабар. $ABC$ үч бурчтугунун $BM$ жана $CN$ бийиктиктерин камтыган түз сызыктар $H$ чекитинде кесилишет. $O$ чекити — $ABC$ үч бурчтугуна сырттан сызылган айлананын борбору.\nа) $AH = AO$ экенин далилдеңиз.\nб) Эгер $BC = ${bc.tex}$, $\\angle ABC = ${B}^\\circ$ болсо, $AHO$ үч бурчтугунун аянтын табыңыз.`,
        ),
        intuition: {
            essence: L("Расстояние от вершины до ортоцентра: $AH = 2R|\\cos A|$. При $|\\cos A| = \\dfrac{1}{2}$ это ровно $R = AO$.", "Чокудан ортоборборго чейинки аралык: $AH = 2R|\\cos A|$. $|\\cos A| = \\dfrac{1}{2}$ болгондо бул так $R = AO$."),
            focus: L("Прямые $AH$ и $AO$ симметричны относительно биссектрисы угла $A$; угол между ними равен $|\\angle B - \\angle C|$.", "$AH$ жана $AO$ түз сызыктары $A$ бурчунун биссектрисасына карата симметриялуу; алардын ортосундагы бурч $|\\angle B - \\angle C|$ га барабар."),
            attention: L("Радиус находится по теореме синусов: $R = \\dfrac{BC}{2\\sin A}$.", "Радиус синустар теоремасы боюнча табылат: $R = \\dfrac{BC}{2\\sin A}$."),
            solution: L(
                `а) $AH = 2R|\\cos ${A}^\\circ| = R = AO$. б) $R^2 = \\dfrac{BC^2}{4\\sin^2 ${A}^\\circ} = \\dfrac{${num(bc2)}}{3}$. $\\angle C = ${C}^\\circ$, угол между $AH$ и $AO$ равен $|${B}^\\circ - ${C}^\\circ| = ${delta}^\\circ$. $S_{AHO} = \\dfrac{1}{2}R^2\\sin ${delta}^\\circ = \\dfrac{1}{2}\\cdot\\dfrac{${num(bc2)}}{3}\\cdot ${sinText} = ${area.tex}$. Ответ: ${area.text}.`,
                `а) $AH = 2R|\\cos ${A}^\\circ| = R = AO$. б) $R^2 = \\dfrac{BC^2}{4\\sin^2 ${A}^\\circ} = \\dfrac{${num(bc2)}}{3}$. $\\angle C = ${C}^\\circ$, $AH$ менен $AO$ нун ортосундагы бурч $|${B}^\\circ - ${C}^\\circ| = ${delta}^\\circ$. $S_{AHO} = \\dfrac{1}{2}R^2\\sin ${delta}^\\circ = \\dfrac{1}{2}\\cdot\\dfrac{${num(bc2)}}{3}\\cdot ${sinText} = ${area.tex}$. Жообу: ${area.text}.`,
            ),
        },
        answer: { ...fieldsAnswer([{ value: area.value }], [wrong([area.value * 2], "Площадь треугольника — половина произведения сторон на синус угла между ними.", "Үч бурчтуктун аянты — жактардын көбөйтүндүсүнүн жарымы, алардын ортосундагы бурчтун синусуна көбөйтүлгөн.")], true), answerFormat: FORMAT },
        problem: { solver: "ege17-orthocentre", given: { a: A, b: B }, bc: bc.value },
    });
};

export const ege17 = {
    "ege17-tangent-angle": { title: L("Окружность, вписанная в угол, и диаметр", "Бурчка ичтен сызылган айлана жана диаметр"), make: tangentAngle },
    "ege17-isosceles-split": { title: L("Трапеция из двух равнобедренных треугольников", "Эки тең капталдуу үч бурчтуктан турган трапеция"), make: isoscelesSplit },
    "ege17-orthocentre": { title: L("Ортоцентр и центр описанной окружности", "Ортоборбор жана сырттан сызылган айлананын борбору"), make: orthocentreCircumcentre },
} satisfies Record<string, { title: Localized; make: Generator }>;
