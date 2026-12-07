import type { Localized } from "../../model/types";
import { createRng, int, pick } from "../random";
import { gcd, L, num, t, task, type Generator } from "./common";
import { DEGREE, fieldsAnswer, isWhole, surd, TRIPLES, triple, until, wrong } from "./geometry";

/**
 * ОГЭ, task 23: a geometry problem with a short calculation. The verifier builds each
 * figure in coordinates from the numbers in the statement and measures the answer.
 */

/* ───────────── Height of a rhombus ───────────── */

const rhombusHeight: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [dh, h, side] = triple(rng, 100);
    const ch = side - dh;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Высота $AH$ ромба $ABCD$ делит сторону $CD$ на отрезки $DH = ${dh}$ и $CH = ${ch}$. Найдите высоту ромба.`,
            `$ABCD$ ромбунун $AH$ бийиктиги $CD$ жагын $DH = ${dh}$ жана $CH = ${ch}$ кесиндилерине бөлөт. Ромбдун бийиктигин табыңыз.`,
        ),
        intuition: {
            essence: L("У ромба все стороны равны, поэтому сторона $AD$ равна всей стороне $CD$.", "Ромбдун бардык жактары барабар, ошондуктан $AD$ жагы бүт $CD$ жагына барабар."),
            focus: L("Треугольник $ADH$ прямоугольный: известны гипотенуза $AD$ и катет $DH$, высота — второй катет.", "$ADH$ үч бурчтугу тик бурчтуу: $AD$ гипотенузасы жана $DH$ катети белгилүү, бийиктик — экинчи катет."),
            attention: L("Катет, прилежащий к вершине $D$, — это $DH$, а не $CH$.", "$D$ чокусуна жанаша жаткан катет — $DH$, $CH$ эмес."),
            solution: L(
                `$AD = CD = ${dh} + ${ch} = ${side}$. В прямоугольном треугольнике $ADH$: $AH = \\sqrt{AD^2 - DH^2} = \\sqrt{${side}^2 - ${dh}^2} = ${h}$. Ответ: ${h}.`,
                `$AD = CD = ${dh} + ${ch} = ${side}$. $ADH$ тик бурчтуу үч бурчтугунда: $AH = \\sqrt{AD^2 - DH^2} = \\sqrt{${side}^2 - ${dh}^2} = ${h}$. Жообу: ${h}.`,
            ),
        },
        answer: fieldsAnswer([{ value: h }], [
            wrong([Math.sqrt(side * side - ch * ch)], "В треугольнике $ADH$ катет — это $DH$, а не $CH$.", "$ADH$ үч бурчтугунда катет — $DH$, $CH$ эмес."),
            wrong([side], "Это сторона ромба, а спрашивают высоту.", "Бул ромбдун жагы, ал эми бийиктик суралат."),
        ]),
        problem: { solver: "oge23-rhombus-height", given: { dh, ch } },
    });
};

/* ───────────── Segments on parallel lines ───────────── */

const parallelSegments: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { p, q, c } = until(rng, (r) => {
        const p = int(r, 4, 40);
        const q = int(r, 4, 40);
        const unit = (p + q) / gcd(q, p + q);
        return { p, q, c: unit * int(r, 1, Math.max(1, Math.floor(60 / unit))) };
    }, (v) => v.p !== v.q && v.c >= 6 && v.c <= 80);
    const mc = (c * q) / (p + q);
    const am = c - mc;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Отрезки $AB$ и $DC$ лежат на параллельных прямых, а отрезки $AC$ и $BD$ пересекаются в точке $M$. Найдите $MC$, если $AB = ${p}$, $DC = ${q}$, $AC = ${c}$.`,
            `$AB$ жана $DC$ кесиндилери параллель түз сызыктарда жатат, ал эми $AC$ жана $BD$ кесиндилери $M$ чекитинде кесилишет. Эгер $AB = ${p}$, $DC = ${q}$, $AC = ${c}$ болсо, $MC$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Треугольники $AMB$ и $CMD$ подобны: у них вертикальные углы при $M$ и накрест лежащие углы при параллельных прямых.", "$AMB$ жана $CMD$ үч бурчтуктары окшош: $M$ дагы бурчтары вертикалдык, ал эми параллель түз сызыктардагы бурчтары кайчылаш жаткан."),
            focus: L(`Коэффициент подобия $\\dfrac{AB}{DC} = \\dfrac{${p}}{${q}}$, поэтому $AM : MC = ${p} : ${q}$.`, `Окшоштук коэффициенти $\\dfrac{AB}{DC} = \\dfrac{${p}}{${q}}$, ошондуктан $AM : MC = ${p} : ${q}$.`),
            attention: L("$MC$ лежит напротив $DC$: делите $AC$ в отношении $AB : DC$ и берите часть, прилежащую к $C$.", "$MC$ $DC$ га карама-каршы жатат: $AC$ ны $AB : DC$ катышында бөлүп, $C$ га жанаша бөлүгүн алыңыз."),
            solution: L(
                `$\\triangle AMB \\sim \\triangle CMD$, $\\dfrac{AM}{MC} = \\dfrac{${p}}{${q}}$. Тогда $MC = AC\\cdot\\dfrac{${q}}{${p} + ${q}} = ${c}\\cdot\\dfrac{${q}}{${p + q}} = ${t(mc)}$. Ответ: ${num(mc)}.`,
                `$\\triangle AMB \\sim \\triangle CMD$, $\\dfrac{AM}{MC} = \\dfrac{${p}}{${q}}$. Анда $MC = AC\\cdot\\dfrac{${q}}{${p} + ${q}} = ${c}\\cdot\\dfrac{${q}}{${p + q}} = ${t(mc)}$. Жообу: ${num(mc)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: mc }], [
            wrong([am], `Это $AM$. Отрезок $MC$ прилежит к $DC$: $MC = ${c}\\cdot\\dfrac{${q}}{${p + q}}$.`, `Бул $AM$. $MC$ кесиндиси $DC$ га жанаша: $MC = ${c}\\cdot\\dfrac{${q}}{${p + q}}$.`),
        ]),
        problem: { solver: "oge23-parallel-segments", given: { ab: p, dc: q, ac: c } },
    });
};

/* ───────────── Circle on the altitude as a diameter ───────────── */

const circleOnAltitude: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const h = rng() < 0.7 ? int(rng, 5, 40) : int(rng, 11, 79) / 2;
    return task({
        taskTypeId: id, seed, difficulty: 1,
        prompt: L(
            `Точка $H$ является основанием высоты $BH$, проведённой из вершины прямого угла $B$ прямоугольного треугольника $ABC$. Окружность с диаметром $BH$ пересекает стороны $AB$ и $CB$ в точках $P$ и $K$ соответственно. Найдите $PK$, если $BH = ${t(h)}$.`,
            `$H$ чекити $ABC$ тик бурчтуу үч бурчтугунун $B$ тик бурчунун чокусунан түшүрүлгөн $BH$ бийиктигинин негизи. Диаметри $BH$ болгон айлана $AB$ жана $CB$ жактарын тиешелүү түрдө $P$ жана $K$ чекиттеринде кесет. Эгер $BH = ${t(h)}$ болсо, $PK$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Вписанный угол, опирающийся на диаметр, — прямой.", "Диаметрге таянган ичтен сызылган бурч — тик бурч."),
            focus: L("Углы $BPH$ и $BKH$ опираются на диаметр $BH$, угол $B$ прямой по условию: $PBKH$ — прямоугольник.", "$BPH$ жана $BKH$ бурчтары $BH$ диаметрине таянат, $B$ бурчу шарт боюнча тик: $PBKH$ — тик бурчтук."),
            attention: L("Диагонали прямоугольника равны: $PK = BH$. Длины катетов не нужны.", "Тик бурчтуктун диагоналдары барабар: $PK = BH$. Катеттердин узундуктары керек эмес."),
            solution: L(
                `$\\angle BPH = \\angle BKH = 90^\\circ$ (опираются на диаметр), $\\angle PBK = 90^\\circ$. Значит, $PBKH$ — прямоугольник и $PK = BH = ${t(h)}$. Ответ: ${num(h)}.`,
                `$\\angle BPH = \\angle BKH = 90^\\circ$ (диаметрге таянат), $\\angle PBK = 90^\\circ$. Демек, $PBKH$ — тик бурчтук жана $PK = BH = ${t(h)}$. Жообу: ${num(h)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: h }], [
            wrong([h / 2], "Это радиус окружности. $PK$ — диагональ прямоугольника $PBKH$, она равна диаметру $BH$.", "Бул айлананын радиусу. $PK$ — $PBKH$ тик бурчтугунун диагоналы, ал $BH$ диаметрине барабар."),
        ]),
        problem: { solver: "oge23-altitude-circle", given: { bh: h } },
    });
};

/* ───────────── Bisectors at a lateral side of a trapezoid ───────────── */

const trapezoidBisectors: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [af, bf, ab] = triple(rng, 100);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Биссектрисы углов $A$ и $B$ при боковой стороне $AB$ трапеции $ABCD$ пересекаются в точке $F$. Найдите $AB$, если $AF = ${af}$, $BF = ${bf}$.`,
            `$ABCD$ трапециясынын $AB$ каптал жагындагы $A$ жана $B$ бурчтарынын биссектрисалары $F$ чекитинде кесилишет. Эгер $AF = ${af}$, $BF = ${bf}$ болсо, $AB$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Углы $A$ и $B$ при боковой стороне трапеции в сумме дают $180^\\circ$ (односторонние при параллельных основаниях).", "Трапециянын каптал жагындагы $A$ жана $B$ бурчтарынын суммасы $180^\\circ$ (параллель негиздердеги бир жактуу бурчтар)."),
            focus: L("Половины этих углов дают $90^\\circ$, поэтому в треугольнике $ABF$ угол $F$ прямой.", "Бул бурчтардын жарымдары $90^\\circ$ берет, ошондуктан $ABF$ үч бурчтугунда $F$ бурчу тик."),
            attention: L("$AB$ — гипотенуза: складывать $AF$ и $BF$ нельзя, нужна теорема Пифагора.", "$AB$ — гипотенуза: $AF$ менен $BF$ ти кошууга болбойт, Пифагор теоремасы керек."),
            solution: L(
                `$\\angle A + \\angle B = 180^\\circ$, значит, $\\angle FAB + \\angle FBA = 90^\\circ$ и $\\angle AFB = 90^\\circ$. $AB = \\sqrt{${af}^2 + ${bf}^2} = ${ab}$. Ответ: ${ab}.`,
                `$\\angle A + \\angle B = 180^\\circ$, демек $\\angle FAB + \\angle FBA = 90^\\circ$ жана $\\angle AFB = 90^\\circ$. $AB = \\sqrt{${af}^2 + ${bf}^2} = ${ab}$. Жообу: ${ab}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ab }], [
            wrong([af + bf], "Стороны треугольника не складываются: угол $F$ прямой, $AB$ находится по теореме Пифагора.", "Үч бурчтуктун жактары кошулбайт: $F$ бурчу тик, $AB$ Пифагор теоремасы боюнча табылат."),
        ]),
        problem: { solver: "oge23-trapezoid-bisectors", given: { af, bf } },
    });
};

/* ───────────── A line parallel to the bases of a trapezoid ───────────── */

const parallelToBases: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ad, bc, cf, df } = until(rng, (r) => {
        const cf = int(r, 1, 7);
        const df = int(r, 1, 7);
        const bc = int(r, 2, 30);
        return { ad: bc + (cf + df) * int(r, 1, 8), bc, cf, df };
    }, (v) => gcd(v.cf, v.df) === 1 && v.cf !== v.df && v.ad <= 90);
    const ef = bc + ((ad - bc) * cf) / (cf + df);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Прямая, параллельная основаниям трапеции $ABCD$, пересекает её боковые стороны $AB$ и $CD$ в точках $E$ и $F$ соответственно. Найдите длину отрезка $EF$, если $AD = ${ad}$, $BC = ${bc}$, $CF : DF = ${cf} : ${df}$.`,
            `$ABCD$ трапециясынын негиздерине параллель түз сызык анын $AB$ жана $CD$ каптал жактарын тиешелүү түрдө $E$ жана $F$ чекиттеринде кесет. Эгер $AD = ${ad}$, $BC = ${bc}$, $CF : DF = ${cf} : ${df}$ болсо, $EF$ кесиндисинин узундугун табыңыз.`,
        ),
        intuition: {
            essence: L("Проведите через $C$ прямую, параллельную $AB$: трапеция разобьётся на параллелограмм и треугольник.", "$C$ аркылуу $AB$ га параллель түз сызык жүргүзүңүз: трапеция параллелограммга жана үч бурчтукка бөлүнөт."),
            focus: L("В параллелограмме часть $EF$ равна $BC$. Оставшаяся часть $EF$ — отрезок в треугольнике, параллельный его основанию $AD - BC$.", "Параллелограммда $EF$ тин бөлүгү $BC$ га барабар. $EF$ тин калган бөлүгү — үч бурчтуктагы анын $AD - BC$ негизине параллель кесинди."),
            attention: L(`Этот треугольник подобен меньшему с коэффициентом $\\dfrac{CF}{CD} = \\dfrac{${cf}}{${cf + df}}$: считайте от вершины $C$.`, `Бул үч бурчтук кичинесине $\\dfrac{CF}{CD} = \\dfrac{${cf}}{${cf + df}}$ коэффициенти менен окшош: $C$ чокусунан баштап эсептеңиз.`),
            solution: L(
                `Проведём $CK \\parallel AB$, $K$ на $AD$; $CK$ пересекает $EF$ в точке $L$. $EL = BC = ${bc}$, $KD = ${ad} - ${bc} = ${ad - bc}$. $\\triangle CLF \\sim \\triangle CKD$: $LF = ${ad - bc}\\cdot\\dfrac{${cf}}{${cf + df}} = ${t(ef - bc)}$. $EF = ${bc} + ${t(ef - bc)} = ${t(ef)}$. Ответ: ${num(ef)}.`,
                `$CK \\parallel AB$ жүргүзөбүз, $K$ — $AD$ да; $CK$ $EF$ ти $L$ чекитинде кесет. $EL = BC = ${bc}$, $KD = ${ad} - ${bc} = ${ad - bc}$. $\\triangle CLF \\sim \\triangle CKD$: $LF = ${ad - bc}\\cdot\\dfrac{${cf}}{${cf + df}} = ${t(ef - bc)}$. $EF = ${bc} + ${t(ef - bc)} = ${t(ef)}$. Жообу: ${num(ef)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ef }], [
            wrong([bc + ((ad - bc) * df) / (cf + df)], "Отношение взято не с той стороны: долю $\\dfrac{CF}{CD}$ отсчитывают от меньшего основания $BC$.", "Катыш тескери тараптан алынган: $\\dfrac{CF}{CD}$ үлүшү кичине $BC$ негизинен баштап эсептелет."),
            wrong([(ad + bc) / 2], "Это средняя линия: она получилась бы только при $CF = DF$.", "Бул орто сызык: ал $CF = DF$ болгондо гана чыкмак."),
        ]),
        problem: { solver: "oge23-parallel-to-bases", given: { ad, bc, cf, df } },
    });
};

/* ───────────── Bisector in a parallelogram ───────────── */

const parallelogramBisector: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const bk = int(rng, 3, 30);
    const ck = until(rng, (r) => int(r, 2, 30), (v) => v !== bk);
    const perimeter = 2 * (bk + bk + ck);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Биссектриса угла $A$ параллелограмма $ABCD$ пересекает сторону $BC$ в точке $K$. Найдите периметр параллелограмма, если $BK = ${bk}$, $CK = ${ck}$.`,
            `$ABCD$ параллелограммынын $A$ бурчунун биссектрисасы $BC$ жагын $K$ чекитинде кесет. Эгер $BK = ${bk}$, $CK = ${ck}$ болсо, параллелограммдын периметрин табыңыз.`,
        ),
        intuition: {
            essence: L("Биссектриса угла параллелограмма отсекает от него равнобедренный треугольник.", "Параллелограммдын бурчунун биссектрисасы андан тең капталдуу үч бурчтукту кесип алат."),
            focus: L("$\\angle BKA = \\angle KAD$ (накрест лежащие), а $\\angle KAD = \\angle BAK$: треугольник $ABK$ равнобедренный, $AB = BK$.", "$\\angle BKA = \\angle KAD$ (кайчылаш жаткан), ал эми $\\angle KAD = \\angle BAK$: $ABK$ үч бурчтугу тең капталдуу, $AB = BK$."),
            attention: L("Сторона $BC$ — это $BK + CK$, а равна биссектрисе отрезанная сторона $AB$ — только $BK$.", "$BC$ жагы — $BK + CK$, ал эми $AB$ жагы $BK$ га гана барабар."),
            solution: L(
                `$AB = BK = ${bk}$, $BC = ${bk} + ${ck} = ${bk + ck}$. Периметр: $2(${bk} + ${bk + ck}) = ${perimeter}$. Ответ: ${perimeter}.`,
                `$AB = BK = ${bk}$, $BC = ${bk} + ${ck} = ${bk + ck}$. Периметр: $2(${bk} + ${bk + ck}) = ${perimeter}$. Жообу: ${perimeter}.`,
            ),
        },
        answer: fieldsAnswer([{ value: perimeter }], [
            wrong([2 * (ck + bk + ck)], "Равнобедренный треугольник — $ABK$, поэтому $AB = BK$, а не $CK$.", "Тең капталдуу үч бурчтук — $ABK$, ошондуктан $AB = BK$, $CK$ эмес."),
            wrong([2 * (bk + ck)], "Это удвоенная сторона $BC$. Периметр — сумма всех четырёх сторон.", "Бул эки эселенген $BC$ жагы. Периметр — бардык төрт жактын суммасы."),
            wrong([bk + bk + ck], "Это полупериметр: сторон у параллелограмма четыре.", "Бул жарым периметр: параллелограммдын төрт жагы бар."),
        ]),
        problem: { solver: "oge23-parallelogram-bisector", given: { bk, ck } },
    });
};

/* ───────────── A lateral side of a trapezoid from two angles ───────────── */

const trapezoidAngles: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    // sin 30° = √1/2, sin 45° = √2/2, sin 60° = √3/2, and the same for the supplements.
    const sines: Record<number, { r: number; text: string }> = {
        30: { r: 1, text: "\\dfrac{1}{2}" }, 150: { r: 1, text: "\\dfrac{1}{2}" },
        45: { r: 2, text: "\\dfrac{\\sqrt{2}}{2}" }, 135: { r: 2, text: "\\dfrac{\\sqrt{2}}{2}" },
        60: { r: 3, text: "\\dfrac{\\sqrt{3}}{2}" }, 120: { r: 3, text: "\\dfrac{\\sqrt{3}}{2}" },
    };
    const angles = [30, 45, 60, 120, 135, 150];
    const { beta, gamma } = until(rng, (r) => ({ beta: pick(r, angles), gamma: pick(r, angles) }), (v) => sines[v.beta].r !== sines[v.gamma].r);
    const rb = sines[beta].r;
    const rg = sines[gamma].r;
    const d = rb * int(rng, 2, Math.floor(40 / rb));
    // AB = CD·sin γ / sin β = d·√(rγ/rβ) = (d/rβ)·√(rβ·rγ).
    const ab = surd(d / rb, rb * rg);
    const h = surd(d / 2, rg);
    const ratio = rg / rb;

    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Найдите боковую сторону $AB$ трапеции $ABCD$, если углы $ABC$ и $BCD$ равны соответственно $${beta}^\\circ$ и $${gamma}^\\circ$, а $CD = ${d}$.`,
            `Эгер $ABC$ жана $BCD$ бурчтары тиешелүү түрдө $${beta}^\\circ$ жана $${gamma}^\\circ$, ал эми $CD = ${d}$ болсо, $ABCD$ трапециясынын $AB$ каптал жагын табыңыз.`,
        ),
        intuition: {
            essence: L("Обе боковые стороны связаны через высоту трапеции: она одна и та же для обеих.", "Эки каптал жагы тең трапециянын бийиктиги аркылуу байланышкан: ал экөө үчүн тең бирдей."),
            focus: L(`Опустите высоты из $B$ и $C$ на прямую $AD$. Угол между $CD$ и основанием равен $${180 - gamma}^\\circ$, между $AB$ и основанием — $${180 - beta}^\\circ$.`, `$B$ жана $C$ дан $AD$ түз сызыгына бийиктиктерди түшүрүңүз. $CD$ менен негиздин ортосундагы бурч $${180 - gamma}^\\circ$, $AB$ менен негиздин ортосундагы — $${180 - beta}^\\circ$.`),
            attention: L("Высота $h = CD\\cdot\\sin\\angle D = AB\\cdot\\sin\\angle A$. Синусы смежных углов равны.", "Бийиктик $h = CD\\cdot\\sin\\angle D = AB\\cdot\\sin\\angle A$. Жандаш бурчтардын синустары барабар."),
            solution: L(
                `$\\angle D = 180^\\circ - ${gamma}^\\circ = ${180 - gamma}^\\circ$, $h = ${d}\\cdot ${sines[gamma].text} = ${h.tex}$. $\\angle A = ${180 - beta}^\\circ$, $AB = \\dfrac{h}{\\sin ${180 - beta}^\\circ} = ${h.tex} : ${sines[beta].text} = ${ab.tex}$. Ответ: ${ab.text}.`,
                `$\\angle D = 180^\\circ - ${gamma}^\\circ = ${180 - gamma}^\\circ$, $h = ${d}\\cdot ${sines[gamma].text} = ${h.tex}$. $\\angle A = ${180 - beta}^\\circ$, $AB = \\dfrac{h}{\\sin ${180 - beta}^\\circ} = ${h.tex} : ${sines[beta].text} = ${ab.tex}$. Жообу: ${ab.text}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ab.value }], [
            wrong([d], "Трапеция не обязательно равнобедренная: боковые стороны связаны через высоту.", "Трапеция сөзсүз тең капталдуу эмес: каптал жактары бийиктик аркылуу байланышкан."),
            wrong([d / Math.sqrt(ratio)], "Отношение перевёрнуто: $AB\\cdot\\sin A = CD\\cdot\\sin D$.", "Катыш тескери: $AB\\cdot\\sin A = CD\\cdot\\sin D$."),
        ], true),
        problem: { solver: "oge23-trapezoid-angles", given: { beta, gamma, cd: d } },
    });
};

/* ───────────── A leg from the altitude to the hypotenuse ───────────── */

const legFromProjection: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ah, ac } = until(rng, (r) => {
        const k = int(r, 1, 6);
        const m = int(r, 1, 5);
        const n = int(r, m + 1, 9);
        return { ah: k * m * m, ac: k * n * n };
    }, (v) => v.ac <= 120 && v.ah >= 2);
    const ab = Math.sqrt(ah * ac);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Точка $H$ является основанием высоты, проведённой из вершины прямого угла $B$ треугольника $ABC$ к гипотенузе $AC$. Найдите $AB$, если $AH = ${ah}$, $AC = ${ac}$.`,
            `$H$ чекити $ABC$ үч бурчтугунун $B$ тик бурчунун чокусунан $AC$ гипотенузасына түшүрүлгөн бийиктиктин негизи. Эгер $AH = ${ah}$, $AC = ${ac}$ болсо, $AB$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Высота из прямого угла делит треугольник на два, подобных исходному.", "Тик бурчтан түшүрүлгөн бийиктик үч бурчтукту баштапкыга окшош экиге бөлөт."),
            focus: L("Треугольники $ABH$ и $ACB$ подобны (общий угол $A$, прямые углы): $\\dfrac{AB}{AC} = \\dfrac{AH}{AB}$.", "$ABH$ жана $ACB$ үч бурчтуктары окшош (жалпы $A$ бурчу, тик бурчтар): $\\dfrac{AB}{AC} = \\dfrac{AH}{AB}$."),
            attention: L("Получается $AB^2 = AH\\cdot AC$: катет — среднее пропорциональное гипотенузы и своей проекции.", "$AB^2 = AH\\cdot AC$ чыгат: катет — гипотенуза менен өзүнүн проекциясынын орто пропорционалы."),
            solution: L(
                `$AB^2 = AH\\cdot AC = ${ah}\\cdot ${ac} = ${ah * ac}$, $AB = ${ab}$. Ответ: ${ab}.`,
                `$AB^2 = AH\\cdot AC = ${ah}\\cdot ${ac} = ${ah * ac}$, $AB = ${ab}$. Жообу: ${ab}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ab }], [
            wrong([Math.sqrt(ah * (ac - ah))], "Это высота $BH = \\sqrt{AH\\cdot HC}$. Катет $AB$ — среднее пропорциональное $AH$ и $AC$.", "Бул $BH = \\sqrt{AH\\cdot HC}$ бийиктиги. $AB$ катети — $AH$ жана $AC$ нын орто пропорционалы."),
            wrong([Math.sqrt(ac * (ac - ah))], "Это катет $BC$: он связан с проекцией $HC$, а не $AH$.", "Бул $BC$ катети: ал $AH$ эмес, $HC$ проекциясы менен байланышкан."),
        ], !isWhole(ab)),
        problem: { solver: "oge23-leg-projection", given: { ah, ac } },
    });
};

/* ───────────── A circle through two vertices ───────────── */

const circleThroughTwoVertices: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ratio, ak } = until(rng, (r) => ({ ratio: pick(r, [1.2, 1.25, 1.5, 2, 2.5, 3, 4]), ak: int(r, 3, 60) }), (v) => isWhole(v.ak / v.ratio) && v.ak / v.ratio >= 2);
    const kp = ak / ratio;
    const times = isWhole(ratio) ? `${ratio} ${ratio < 5 ? "раза" : "раз"}` : `${num(ratio)} раза`;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Окружность пересекает стороны $AB$ и $AC$ треугольника $ABC$ в точках $K$ и $P$ соответственно и проходит через вершины $B$ и $C$. Найдите длину отрезка $KP$, если $AK = ${ak}$, а сторона $AC$ в ${times} больше стороны $BC$.`,
            `Айлана $ABC$ үч бурчтугунун $AB$ жана $AC$ жактарын тиешелүү түрдө $K$ жана $P$ чекиттеринде кесет жана $B$, $C$ чокулары аркылуу өтөт. Эгер $AK = ${ak}$, ал эми $AC$ жагы $BC$ жагынан ${num(ratio)} эсе чоң болсо, $KP$ кесиндисинин узундугун табыңыз.`,
        ),
        intuition: {
            essence: L("Четырёхугольник $BKPC$ вписан в окружность, поэтому его противоположные углы в сумме дают $180^\\circ$.", "$BKPC$ төрт бурчтугу айланага ичтен сызылган, ошондуктан анын карама-каршы бурчтарынын суммасы $180^\\circ$."),
            focus: L("Отсюда $\\angle AKP = \\angle ACB$: треугольники $AKP$ и $ACB$ подобны (угол $A$ общий).", "Мындан $\\angle AKP = \\angle ACB$: $AKP$ жана $ACB$ үч бурчтуктары окшош ($A$ бурчу жалпы)."),
            attention: L("Соответствуют друг другу $AK$ и $AC$ (против равных углов), $KP$ и $CB$. Не перепутайте пары.", "$AK$ менен $AC$ (барабар бурчтарга каршы), $KP$ менен $CB$ тиешелеш. Жуптарды чаташтырбаңыз."),
            solution: L(
                `$\\triangle AKP \\sim \\triangle ACB$, $\\dfrac{KP}{CB} = \\dfrac{AK}{AC}$, откуда $KP = AK\\cdot\\dfrac{BC}{AC} = \\dfrac{${ak}}{${t(ratio)}} = ${t(kp)}$. Ответ: ${num(kp)}.`,
                `$\\triangle AKP \\sim \\triangle ACB$, $\\dfrac{KP}{CB} = \\dfrac{AK}{AC}$, мындан $KP = AK\\cdot\\dfrac{BC}{AC} = \\dfrac{${ak}}{${t(ratio)}} = ${t(kp)}$. Жообу: ${num(kp)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: kp }], [
            wrong([ak * ratio], "Отношение перевёрнуто: $KP$ меньше $BC$ во столько же раз, во сколько $AK$ меньше $AC$.", "Катыш тескери: $KP$ $BC$ дан $AK$ $AC$ дан канча эсе кичине болсо, ошончо эсе кичине."),
        ]),
        problem: { solver: "oge23-circle-two-vertices", given: { ak, ratio } },
    });
};

/* ───────────── A line parallel to a side ───────────── */

const parallelLine: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { mn, ac, nc } = until(rng, (r) => {
        const mn = int(r, 3, 40);
        const ac = int(r, mn + 2, 80);
        return { mn, ac, nc: int(r, 3, 60) };
    }, (v) => isWhole((v.mn * v.nc) / (v.ac - v.mn)));
    const bn = (mn * nc) / (ac - mn);
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Прямая, параллельная стороне $AC$ треугольника $ABC$, пересекает стороны $AB$ и $BC$ в точках $M$ и $N$ соответственно. Найдите $BN$, если $MN = ${mn}$, $AC = ${ac}$, $NC = ${nc}$.`,
            `$ABC$ үч бурчтугунун $AC$ жагына параллель түз сызык $AB$ жана $BC$ жактарын тиешелүү түрдө $M$ жана $N$ чекиттеринде кесет. Эгер $MN = ${mn}$, $AC = ${ac}$, $NC = ${nc}$ болсо, $BN$ ди табыңыз.`,
        ),
        intuition: {
            essence: L("Прямая, параллельная стороне, отсекает треугольник, подобный исходному: $\\triangle MBN \\sim \\triangle ABC$.", "Жагына параллель түз сызык баштапкыга окшош үч бурчтукту кесип алат: $\\triangle MBN \\sim \\triangle ABC$."),
            focus: L("$\\dfrac{BN}{BC} = \\dfrac{MN}{AC}$, где $BC = BN + NC$. Обозначьте $BN = x$.", "$\\dfrac{BN}{BC} = \\dfrac{MN}{AC}$, мында $BC = BN + NC$. $BN = x$ деп белгилеңиз."),
            attention: L("В пропорции участвует вся сторона $BC$, а не отрезок $NC$.", "Пропорцияга $NC$ кесиндиси эмес, бүт $BC$ жагы катышат."),
            solution: L(
                `$\\dfrac{x}{x + ${nc}} = \\dfrac{${mn}}{${ac}}$, $${ac}x = ${mn}x + ${mn * nc}$, $${ac - mn}x = ${mn * nc}$, $x = ${bn}$. Ответ: ${bn}.`,
                `$\\dfrac{x}{x + ${nc}} = \\dfrac{${mn}}{${ac}}$, $${ac}x = ${mn}x + ${mn * nc}$, $${ac - mn}x = ${mn * nc}$, $x = ${bn}$. Жообу: ${bn}.`,
            ),
        },
        answer: fieldsAnswer([{ value: bn }], [
            wrong([(nc * mn) / ac], "В пропорции $\\dfrac{BN}{BC} = \\dfrac{MN}{AC}$ стоит вся сторона $BC = BN + NC$, а не $NC$.", "$\\dfrac{BN}{BC} = \\dfrac{MN}{AC}$ пропорциясында $NC$ эмес, бүт $BC = BN + NC$ жагы турат."),
            wrong([bn + nc], "Это вся сторона $BC$, а спрашивают $BN$.", "Бул бүт $BC$ жагы, ал эми $BN$ суралат."),
        ]),
        problem: { solver: "oge23-parallel-line", given: { mn, ac, nc } },
    });
};

/* ───────────── Angles of a rhombus ───────────── */

const rhombusAngles: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const d = int(rng, 3, 30);
    const diag = 4 * d;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Расстояние от точки пересечения диагоналей ромба до одной из его сторон равно ${d}, а одна из диагоналей ромба равна ${diag}. Найдите углы ромба.`,
            `Ромбдун диагоналдарынын кесилишкен чекитинен анын бир жагына чейинки аралык ${d} ге барабар, ал эми ромбдун бир диагоналы ${diag} ге барабар. Ромбдун бурчтарын табыңыз.`,
        ),
        intuition: {
            essence: L("Диагонали ромба делятся пополам и перпендикулярны. Перпендикуляр к стороне из точки их пересечения — высота прямоугольного треугольника.", "Ромбдун диагоналдары тең экиге бөлүнөт жана перпендикуляр. Алардын кесилишкен чекитинен жагына түшүрүлгөн перпендикуляр — тик бурчтуу үч бурчтуктун бийиктиги."),
            focus: L(`Половина диагонали равна $${diag / 2} = 2\\cdot ${d}$: в прямоугольном треугольнике катет, равный половине гипотенузы, лежит против угла $30^\\circ$.`, `Диагоналдын жарымы $${diag / 2} = 2\\cdot ${d}$: тик бурчтуу үч бурчтукта гипотенузанын жарымына барабар катет $30^\\circ$ бурчка каршы жатат.`),
            attention: L("Найденный угол — между диагональю и стороной. Диагональ ромба — биссектриса его угла, поэтому угол ромба вдвое больше.", "Табылган бурч — диагональ менен жагынын ортосундагы бурч. Ромбдун диагоналы анын бурчунун биссектрисасы, ошондуктан ромбдун бурчу эки эсе чоң."),
            solution: L(
                `Пусть $O$ — точка пересечения диагоналей, $OH \\perp AB$, $OH = ${d}$, $AO = ${diag} : 2 = ${diag / 2}$. В прямоугольном треугольнике $AOH$ катет $OH$ равен половине гипотенузы $AO$, поэтому $\\angle OAH = 30^\\circ$, $\\angle A = 60^\\circ$, а соседний угол $180^\\circ - 60^\\circ = 120^\\circ$. Ответ: $60^\\circ$ и $120^\\circ$.`,
                `$O$ — диагоналдардын кесилишкен чекити, $OH \\perp AB$, $OH = ${d}$, $AO = ${diag} : 2 = ${diag / 2}$ болсун. $AOH$ тик бурчтуу үч бурчтугунда $OH$ катети $AO$ гипотенузасынын жарымына барабар, ошондуктан $\\angle OAH = 30^\\circ$, $\\angle A = 60^\\circ$, ал эми коңшу бурч $180^\\circ - 60^\\circ = 120^\\circ$. Жообу: $60^\\circ$ жана $120^\\circ$.`,
            ),
        },
        answer: fieldsAnswer([
            { value: 60, label: L("Острый угол", "Тар бурч"), suffix: DEGREE },
            { value: 120, label: L("Тупой угол", "Кең бурч"), suffix: DEGREE },
        ], [
            wrong([30, 150], "$30^\\circ$ — угол между диагональю и стороной. Угол ромба вдвое больше: диагональ — биссектриса.", "$30^\\circ$ — диагональ менен жагынын ортосундагы бурч. Ромбдун бурчу эки эсе чоң: диагональ — биссектриса."),
        ]),
        problem: { solver: "oge23-rhombus-angles", given: { d, diag } },
    });
};

/* ───────────── Centre on a side, tangent at a vertex ───────────── */

const centreOnSide: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ab, r, ao } = until(rng, (g) => {
        const [a, b, c] = pick(g, TRIPLES.slice(0, 6));
        const k = pick(g, [0.2, 0.4, 0.5, 0.6, 1, 2, 3]);
        const swap = g() < 0.5;
        const round = (v: number) => Math.round(v * 100) / 100;
        return { ab: round((swap ? b : a) * k), r: round((swap ? a : b) * k), ao: round(c * k) };
    }, (v) => v.ao <= 60 && v.ab >= 1);
    const ac = Math.round((ao + r) * 100) / 100;
    const diameter = Math.round(2 * r * 100) / 100;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Окружность с центром на стороне $AC$ треугольника $ABC$ проходит через вершину $C$ и касается прямой $AB$ в точке $B$. Найдите $AC$, если диаметр окружности равен ${num(diameter)}, а $AB = ${t(ab)}$.`,
            `Борбору $ABC$ үч бурчтугунун $AC$ жагында жаткан айлана $C$ чокусу аркылуу өтөт жана $AB$ түз сызыгына $B$ чекитинде жанат. Эгер айлананын диаметри ${num(diameter)} ге, ал эми $AB = ${t(ab)}$ болсо, $AC$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Радиус, проведённый в точку касания, перпендикулярен касательной: $OB \\perp AB$.", "Жанышуу чекитине жүргүзүлгөн радиус жанымага перпендикуляр: $OB \\perp AB$."),
            focus: L("В прямоугольном треугольнике $ABO$ известны катеты $AB$ и $OB = r$, гипотенуза $AO$ — по теореме Пифагора.", "$ABO$ тик бурчтуу үч бурчтугунда $AB$ жана $OB = r$ катеттери белгилүү, $AO$ гипотенузасы — Пифагор теоремасы боюнча."),
            attention: L("$AC = AO + OC$, и $OC$ — тоже радиус. Не забудьте прибавить его.", "$AC = AO + OC$, жана $OC$ — да радиус. Аны кошууну унутпаңыз."),
            solution: L(
                `$r = ${t(r)}$. $AO = \\sqrt{AB^2 + OB^2} = \\sqrt{${t(ab)}^2 + ${t(r)}^2} = ${t(ao)}$. $AC = AO + OC = ${t(ao)} + ${t(r)} = ${t(ac)}$. Ответ: ${num(ac)}.`,
                `$r = ${t(r)}$. $AO = \\sqrt{AB^2 + OB^2} = \\sqrt{${t(ab)}^2 + ${t(r)}^2} = ${t(ao)}$. $AC = AO + OC = ${t(ao)} + ${t(r)} = ${t(ac)}$. Жообу: ${num(ac)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ac }], [
            wrong([ao], "Это $AO$. До точки $C$ нужно пройти ещё радиус $OC$.", "Бул $AO$. $C$ чекитине чейин дагы $OC$ радиусун өтүү керек."),
            wrong([Math.sqrt(ab * ab + 4 * r * r) + 2 * r], "Радиус — половина диаметра.", "Радиус — диаметрдин жарымы."),
        ]),
        problem: { solver: "oge23-centre-on-side", given: { diameter, ab } },
    });
};

/* ───────────── The law of sines ───────────── */

const lawOfSines: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const A = pick(rng, [30, 30, 45, 60, 120, 135, 150]);
    const B = 5 * int(rng, 2, (180 - A) / 5 - 2);
    const C = 180 - A - B;
    const R = int(rng, 3, 40);
    const factor = { 30: 1, 150: 1, 45: 2, 135: 2, 60: 3, 120: 3 }[A as 30]!;
    const bc = surd(R, factor);
    const sinText = { 1: "\\dfrac{1}{2}", 2: "\\dfrac{\\sqrt{2}}{2}", 3: "\\dfrac{\\sqrt{3}}{2}" }[factor as 1]!;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `Углы $B$ и $C$ треугольника $ABC$ равны соответственно $${B}^\\circ$ и $${C}^\\circ$. Найдите $BC$, если радиус окружности, описанной около треугольника $ABC$, равен ${R}.`,
            `$ABC$ үч бурчтугунун $B$ жана $C$ бурчтары тиешелүү түрдө $${B}^\\circ$ жана $${C}^\\circ$. Эгер $ABC$ үч бурчтугуна сырттан сызылган айлананын радиусу ${R} болсо, $BC$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Сторона и противолежащий угол связаны с радиусом описанной окружности: $\\dfrac{a}{\\sin A} = 2R$.", "Жагы жана ага каршы жаткан бурч сырттан сызылган айлананын радиусу менен байланышкан: $\\dfrac{a}{\\sin A} = 2R$."),
            focus: L(`Против $BC$ лежит угол $A = 180^\\circ - ${B}^\\circ - ${C}^\\circ = ${A}^\\circ$.`, `$BC$ га каршы $A = 180^\\circ - ${B}^\\circ - ${C}^\\circ = ${A}^\\circ$ бурчу жатат.`),
            attention: L("Нужен угол, противолежащий искомой стороне, — это не $B$ и не $C$.", "Изделген жагына каршы жаткан бурч керек — бул $B$ да, $C$ да эмес."),
            solution: L(
                `$\\angle A = ${A}^\\circ$. $BC = 2R\\sin A = 2\\cdot ${R}\\cdot ${sinText} = ${bc.tex}$. Ответ: ${bc.text}.`,
                `$\\angle A = ${A}^\\circ$. $BC = 2R\\sin A = 2\\cdot ${R}\\cdot ${sinText} = ${bc.tex}$. Жообу: ${bc.text}.`,
            ),
        },
        answer: fieldsAnswer([{ value: bc.value }], [
            wrong([2 * R], "$2R$ — это диаметр. Сторона равна $2R\\sin A$.", "$2R$ — бул диаметр. Жагы $2R\\sin A$ га барабар."),
            wrong([R * Math.sin((A * Math.PI) / 180)], "Теорема синусов: $\\dfrac{BC}{\\sin A} = 2R$, а не $R$.", "Синустар теоремасы: $\\dfrac{BC}{\\sin A} = 2R$, $R$ эмес."),
        ], factor !== 1),
        problem: { solver: "oge23-law-of-sines", given: { b: B, c: C, r: R } },
    });
};

/* ───────────── The height to the hypotenuse ───────────── */

const heightToHypotenuse: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [a, b, c] = until(rng, (r) => triple(r, 90), (v) => isWhole(((v[0] * v[1]) / v[2]) * 100));
    const h = (a * b) / c;
    const legs = rng() < 0.5;
    return task({
        taskTypeId: id, seed, difficulty: 1,
        prompt: legs
            ? L(`Катеты прямоугольного треугольника равны ${a} и ${b}. Найдите высоту, проведённую к гипотенузе.`, `Тик бурчтуу үч бурчтуктун катеттери ${a} жана ${b}. Гипотенузага түшүрүлгөн бийиктикти табыңыз.`)
            : L(`Катет и гипотенуза прямоугольного треугольника равны ${a} и ${c}. Найдите высоту, проведённую к гипотенузе.`, `Тик бурчтуу үч бурчтуктун катети жана гипотенузасы ${a} жана ${c}. Гипотенузага түшүрүлгөн бийиктикти табыңыз.`),
        intuition: {
            essence: L("Площадь прямоугольного треугольника можно найти двумя способами: через катеты и через гипотенузу с высотой.", "Тик бурчтуу үч бурчтуктун аянтын эки жол менен табууга болот: катеттер аркылуу жана гипотенуза менен бийиктик аркылуу."),
            focus: L("$\\dfrac{ab}{2} = \\dfrac{ch}{2}$, поэтому $h = \\dfrac{ab}{c}$.", "$\\dfrac{ab}{2} = \\dfrac{ch}{2}$, ошондуктан $h = \\dfrac{ab}{c}$."),
            attention: L(legs ? "Сначала найдите гипотенузу по теореме Пифагора." : "Сначала найдите второй катет по теореме Пифагора.", legs ? "Адегенде гипотенузаны Пифагор теоремасы боюнча табыңыз." : "Адегенде экинчи катетти Пифагор теоремасы боюнча табыңыз."),
            solution: L(
                `${legs ? `$c = \\sqrt{${a}^2 + ${b}^2} = ${c}$` : `$b = \\sqrt{${c}^2 - ${a}^2} = ${b}$`}. $h = \\dfrac{ab}{c} = \\dfrac{${a}\\cdot ${b}}{${c}} = ${t(h)}$. Ответ: ${num(h)}.`,
                `${legs ? `$c = \\sqrt{${a}^2 + ${b}^2} = ${c}$` : `$b = \\sqrt{${c}^2 - ${a}^2} = ${b}$`}. $h = \\dfrac{ab}{c} = \\dfrac{${a}\\cdot ${b}}{${c}} = ${t(h)}$. Жообу: ${num(h)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: h }], [
            wrong([c / 2], "Это медиана к гипотенузе (половина гипотенузы), а не высота.", "Бул гипотенузага жүргүзүлгөн медиана (гипотенузанын жарымы), бийиктик эмес."),
            ...(legs ? [] : [wrong([(a * c) / Math.sqrt(a * a + c * c)], "Данные стороны — катет и гипотенуза, а не два катета.", "Берилген жактар — эки катет эмес, катет жана гипотенуза.")]),
        ]),
        problem: { solver: "oge23-hypotenuse-height", given: legs ? { a, b } : { a, c }, legs },
    });
};

/* ───────────── Two chords ───────────── */

/** Hypotenuses with at least two different integer legs: chords at whole distances. */
const CHORD_RADII: Record<number, [number, number][]> = {
    25: [[7, 24], [15, 20], [24, 7], [20, 15]],
    50: [[14, 48], [30, 40], [48, 14], [40, 30]],
    65: [[16, 63], [25, 60], [33, 56], [39, 52], [63, 16], [60, 25], [56, 33], [52, 39]],
    13: [[5, 12], [12, 5]],
    17: [[8, 15], [15, 8]],
    85: [[13, 84], [36, 77], [40, 75], [51, 68], [84, 13], [77, 36], [75, 40], [68, 51]],
};

const chords: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const r = pick(rng, [25, 50, 65, 13, 17, 85]);
    const [[half1, d1], [half2, d2]] = until(rng, (g) => [pick(g, CHORD_RADII[r]), pick(g, CHORD_RADII[r])], (v) => v[0][0] !== v[1][0]);
    const ab = 2 * half1;
    const cd = 2 * half2;
    const findDistance = rng() < 0.5;
    const prompt = findDistance
        ? L(`Отрезки $AB$ и $CD$ являются хордами окружности. Найдите расстояние от центра окружности до хорды $CD$, если $AB = ${ab}$, $CD = ${cd}$, а расстояние от центра окружности до хорды $AB$ равно ${d1}.`,
            `$AB$ жана $CD$ кесиндилери айлананын хордалары. Эгер $AB = ${ab}$, $CD = ${cd}$, ал эми айлананын борборунан $AB$ хордасына чейинки аралык ${d1} болсо, борбордон $CD$ хордасына чейинки аралыкты табыңыз.`)
        : L(`Отрезки $AB$ и $CD$ являются хордами окружности. Найдите длину хорды $CD$, если $AB = ${ab}$, а расстояния от центра окружности до хорд $AB$ и $CD$ равны соответственно ${d1} и ${d2}.`,
            `$AB$ жана $CD$ кесиндилери айлананын хордалары. Эгер $AB = ${ab}$, ал эми айлананын борборунан $AB$ жана $CD$ хордаларына чейинки аралыктар тиешелүү түрдө ${d1} жана ${d2} болсо, $CD$ хордасынын узундугун табыңыз.`);
    const value = findDistance ? d2 : cd;
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt,
        intuition: {
            essence: L("Перпендикуляр из центра к хорде делит её пополам. Радиус, половина хорды и расстояние до неё образуют прямоугольный треугольник.", "Борбордон хордага түшүрүлгөн перпендикуляр аны тең экиге бөлөт. Радиус, хорданын жарымы жана ага чейинки аралык тик бурчтуу үч бурчтукту түзөт."),
            focus: L("По хорде $AB$ найдите радиус, затем по радиусу — неизвестную величину для хорды $CD$.", "$AB$ хордасы боюнча радиусту, андан кийин радиус боюнча $CD$ хордасы үчүн белгисиз чоңдукту табыңыз."),
            attention: L("В теореме Пифагора участвует половина хорды, а не вся хорда.", "Пифагор теоремасына бүт хорда эмес, анын жарымы катышат."),
            solution: L(
                `$R^2 = ${half1}^2 + ${d1}^2 = ${r * r}$, $R = ${r}$. ${findDistance ? `Расстояние до $CD$: $\\sqrt{${r}^2 - ${half2}^2} = ${d2}$` : `Половина $CD$: $\\sqrt{${r}^2 - ${d2}^2} = ${half2}$, $CD = ${cd}$`}. Ответ: ${value}.`,
                `$R^2 = ${half1}^2 + ${d1}^2 = ${r * r}$, $R = ${r}$. ${findDistance ? `$CD$ га чейинки аралык: $\\sqrt{${r}^2 - ${half2}^2} = ${d2}$` : `$CD$ нын жарымы: $\\sqrt{${r}^2 - ${d2}^2} = ${half2}$, $CD = ${cd}$`}. Жообу: ${value}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], findDistance
            ? [wrong([Math.sqrt(Math.max(0, ab * ab + d1 * d1 - cd * cd))], "В прямоугольном треугольнике катет — половина хорды, а не вся хорда.", "Тик бурчтуу үч бурчтукта катет — бүт хорда эмес, анын жарымы.")]
            : [wrong([half2], "Это половина хорды $CD$. Длина хорды вдвое больше.", "Бул $CD$ хордасынын жарымы. Хорданын узундугу эки эсе чоң.")]),
        problem: findDistance
            ? { solver: "oge23-chords", given: { ab, cd, d1 }, ask: "distance" }
            : { solver: "oge23-chords", given: { ab, d1, d2 }, ask: "chord" },
    });
};

export const oge23 = {
    "oge23-rhombus-height": { title: L("Высота ромба", "Ромбдун бийиктиги"), make: rhombusHeight },
    "oge23-parallel-segments": { title: L("Отрезки на параллельных прямых", "Параллель түз сызыктардагы кесиндилер"), make: parallelSegments },
    "oge23-altitude-circle": { title: L("Окружность на высоте как на диаметре", "Бийиктикке диаметр катары тургузулган айлана"), make: circleOnAltitude },
    "oge23-trapezoid-bisectors": { title: L("Биссектрисы углов трапеции", "Трапециянын бурчтарынын биссектрисалары"), make: trapezoidBisectors },
    "oge23-parallel-to-bases": { title: L("Отрезок, параллельный основаниям трапеции", "Трапециянын негиздерине параллель кесинди"), make: parallelToBases },
    "oge23-parallelogram-bisector": { title: L("Биссектриса в параллелограмме", "Параллелограммдагы биссектриса"), make: parallelogramBisector },
    "oge23-trapezoid-angles": { title: L("Боковая сторона трапеции по углам", "Бурчтар боюнча трапециянын каптал жагы"), make: trapezoidAngles },
    "oge23-leg-projection": { title: L("Катет и его проекция", "Катет жана анын проекциясы"), make: legFromProjection },
    "oge23-circle-two-vertices": { title: L("Окружность через две вершины", "Эки чоку аркылуу өткөн айлана"), make: circleThroughTwoVertices },
    "oge23-parallel-line": { title: L("Прямая, параллельная стороне", "Жагына параллель түз сызык"), make: parallelLine },
    "oge23-rhombus-angles": { title: L("Углы ромба", "Ромбдун бурчтары"), make: rhombusAngles },
    "oge23-centre-on-side": { title: L("Касательная и центр на стороне", "Жаныма жана жагындагы борбор"), make: centreOnSide },
    "oge23-law-of-sines": { title: L("Теорема синусов", "Синустар теоремасы"), make: lawOfSines },
    "oge23-hypotenuse-height": { title: L("Высота к гипотенузе", "Гипотенузага түшүрүлгөн бийиктик"), make: heightToHypotenuse },
    "oge23-chords": { title: L("Две хорды окружности", "Айлананын эки хордасы"), make: chords },
} satisfies Record<string, { title: Localized; make: Generator }>;
