import type { Localized } from "../../model/types";
import { createRng, int, pick } from "../random";
import { L, num, t, task, type Generator } from "./common";
import { fieldsAnswer, isWhole, surd, TRIPLES, until, wrong } from "./geometry";

/**
 * ОГЭ, task 25: the hardest geometry problem of the paper. As in task 23, the verifier
 * rebuilds every figure from the statement numbers and measures the answer.
 */

const short = (v: number) => isWhole(v * 100);

/* ───────────── An inscribed quadrilateral and the angle between its diagonals ───────────── */

const inscribedDiagonals: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const obtuse = rng() < 0.3;
    const { a, b, n } = until(rng, (r) => {
        const a = int(r, 3, 50);
        const b = int(r, 2, 40);
        return { a, b, n: a * a + b * b + (obtuse ? -a * b : a * b) };
    }, (v) => v.a !== v.b && v.n % 3 === 0);
    const phi = obtuse ? 120 : 60;
    const R = surd(1, n / 3);
    const sign = obtuse ? "-" : "+";
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Четырёхугольник $ABCD$ со сторонами $AB = ${a}$ и $CD = ${b}$ вписан в окружность. Диагонали $AC$ и $BD$ пересекаются в точке $K$, причём $\\angle AKB = ${phi}^\\circ$. Найдите радиус окружности, описанной около этого четырёхугольника.`,
            `$AB = ${a}$ жана $CD = ${b}$ жактары бар $ABCD$ төрт бурчтугу айланага ичтен сызылган. $AC$ жана $BD$ диагоналдары $K$ чекитинде кесилишет, мында $\\angle AKB = ${phi}^\\circ$. Бул төрт бурчтукка сырттан сызылган айлананын радиусун табыңыз.`,
        ),
        intuition: {
            essence: L(
                "Угол между хордами равен полусумме дуг, которые он и вертикальный ему угол высекают на окружности.",
                "Хордалардын ортосундагы бурч ал жана ага вертикалдык бурч айланадан кесип алган жааларынын жарым суммасына барабар.",
            ),
            focus: L(
                `Перенесите хорду: проведите $DE \\parallel AC$, $E$ на окружности. Тогда дуга $AE$ равна дуге $CD$, а $\\angle EDB$ — это угол между хордами. В треугольнике $BDE$ известны $BE$ и угол, а $BE$ — хорда с дугой $AB + CD$.`,
                `Хорданы которуңуз: $DE \\parallel AC$ жүргүзүңүз, $E$ айланада. Анда $AE$ жаасы $CD$ жаасына барабар, ал эми $\\angle EDB$ — хордалардын ортосундагы бурч. $BDE$ үч бурчтугунда $BE$ жана бурч белгилүү, ал эми $BE$ — жаасы $AB + CD$ болгон хорда.`,
            ),
            attention: L(
                `Удобнее так: хорды $AB$ и $CD$ стягивают дуги $2\\alpha$ и $2\\delta$ с $\\alpha + \\delta = ${phi}^\\circ$. Хорда, стягивающая дугу $2(\\alpha + \\delta)$, по теореме косинусов равна $\\sqrt{a^2 + b^2 ${sign} ab}$.`,
                `Мындай ыңгайлуу: $AB$ жана $CD$ хордалары $2\\alpha$ жана $2\\delta$ жааларын тартат, $\\alpha + \\delta = ${phi}^\\circ$. $2(\\alpha + \\delta)$ жаасын тарткан хорда косинустар теоремасы боюнча $\\sqrt{a^2 + b^2 ${sign} ab}$ ге барабар.`,
            ),
            solution: L(
                `Хорда $BE$ стягивает дугу $AB + CD$, её длина $\\sqrt{${a}^2 + ${b}^2 ${sign} ${a}\\cdot ${b}} = \\sqrt{${n}}$, а вписанный угол, опирающийся на неё, равен $${phi}^\\circ$. По теореме синусов $2R = \\dfrac{\\sqrt{${n}}}{\\sin ${phi}^\\circ}$, $R = \\sqrt{\\dfrac{${n}}{3}} = ${R.tex}$. Ответ: ${R.text}.`,
                `$BE$ хордасы $AB + CD$ жаасын тартат, анын узундугу $\\sqrt{${a}^2 + ${b}^2 ${sign} ${a}\\cdot ${b}} = \\sqrt{${n}}$, ал эми ага таянган ичтен сызылган бурч $${phi}^\\circ$. Синустар теоремасы боюнча $2R = \\dfrac{\\sqrt{${n}}}{\\sin ${phi}^\\circ}$, $R = \\sqrt{\\dfrac{${n}}{3}} = ${R.tex}$. Жообу: ${R.text}.`,
            ),
        },
        answer: fieldsAnswer([{ value: R.value }], [
            wrong([Math.sqrt(n)], "Это длина хорды $BE$, то есть $2R\\sin\\varphi$, а не радиус.", "Бул $BE$ хордасынын узундугу, башкача айтканда $2R\\sin\\varphi$, радиус эмес."),
            wrong([Math.sqrt((a * a + b * b + (obtuse ? a * b : -a * b)) / 3)], "Знак в теореме косинусов зависит от угла: проверьте, острый он или тупой.", "Косинустар теоремасындагы белги бурчка көз каранды: ал тар же кең экенин текшериңиз."),
        ], true),
        problem: { solver: "oge25-inscribed-diagonals", given: { ab: a, cd: b, angle: phi } },
    });
};

/* ───────────── The bisector divides an altitude ───────────── */

const bisectorAltitude: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [q, s, p] = until(rng, (r) => {
        const [x, y, z] = pick(r, TRIPLES.slice(0, 6));
        return (r() < 0.5 ? [x, y, z] : [y, x, z]) as [number, number, number];
    }, () => true);
    const m = int(rng, 1, 6);
    const bc = s * m * (rng() < 0.5 ? 2 : 1);
    const R = (bc * p) / (2 * s);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В треугольнике $ABC$ биссектриса угла $A$ делит высоту, проведённую из вершины $B$, в отношении $${p} : ${q}$, считая от точки $B$. Найдите радиус окружности, описанной около треугольника $ABC$, если $BC = ${bc}$.`,
            `$ABC$ үч бурчтугунда $A$ бурчунун биссектрисасы $B$ чокусунан жүргүзүлгөн бийиктикти $B$ чекитинен баштап эсептегенде $${p} : ${q}$ катышында бөлөт. Эгер $BC = ${bc}$ болсо, $ABC$ үч бурчтугуна сырттан сызылган айлананын радиусун табыңыз.`,
        ),
        intuition: {
            essence: L("Биссектриса треугольника делит противоположную сторону в отношении прилежащих сторон.", "Үч бурчтуктун биссектрисасы карама-каршы жагын жанаша жактардын катышындай бөлөт."),
            focus: L("Посмотрите на прямоугольный треугольник $ABH$ ($BH$ — высота): биссектриса угла $A$ делит его катет $BH$ в отношении $AB : AH$.", "$ABH$ тик бурчтуу үч бурчтугун караңыз ($BH$ — бийиктик): $A$ бурчунун биссектрисасы анын $BH$ катетин $AB : AH$ катышында бөлөт."),
            attention: L("Отношение $AH : AB$ — это $\\cos A$. Найдя $\\sin A$, примените теорему синусов к стороне $BC$.", "$AH : AB$ катышы — бул $\\cos A$. $\\sin A$ ны таап, синустар теоремасын $BC$ жагына колдонуңуз."),
            solution: L(
                `$\\dfrac{AB}{AH} = \\dfrac{${p}}{${q}}$, $\\cos A = \\dfrac{${q}}{${p}}$, $\\sin A = \\sqrt{1 - \\dfrac{${q * q}}{${p * p}}} = \\dfrac{${s}}{${p}}$. $R = \\dfrac{BC}{2\\sin A} = \\dfrac{${bc}\\cdot ${p}}{2\\cdot ${s}} = ${t(R)}$. Ответ: ${num(R)}.`,
                `$\\dfrac{AB}{AH} = \\dfrac{${p}}{${q}}$, $\\cos A = \\dfrac{${q}}{${p}}$, $\\sin A = \\sqrt{1 - \\dfrac{${q * q}}{${p * p}}} = \\dfrac{${s}}{${p}}$. $R = \\dfrac{BC}{2\\sin A} = \\dfrac{${bc}\\cdot ${p}}{2\\cdot ${s}} = ${t(R)}$. Жообу: ${num(R)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: R }], [
            wrong([(bc * p) / s], "По теореме синусов $\\dfrac{BC}{\\sin A} = 2R$: не забудьте разделить на 2.", "Синустар теоремасы боюнча $\\dfrac{BC}{\\sin A} = 2R$: 2ге бөлүүнү унутпаңыз."),
            wrong([(bc * p) / (2 * q)], `Отношение $${p} : ${q}$ даёт косинус угла $A$, а в теореме синусов нужен синус.`, `$${p} : ${q}$ катышы $A$ бурчунун косинусун берет, ал эми синустар теоремасында синус керек.`),
        ]),
        problem: { solver: "oge25-bisector-altitude", given: { p, q, bc } },
    });
};

/* ───────────── A right trapezoid and a tangent circle ───────────── */

const tangentInTrapezoid: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ad, bc } = until(rng, (r) => ({ ad: int(r, 3, 30), bc: int(r, 2, 25) }), (v) => v.ad !== v.bc);
    const answer = surd(1, ad * bc);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В трапеции $ABCD$ боковая сторона $AB$ перпендикулярна основанию $BC$. Окружность проходит через точки $C$ и $D$ и касается прямой $AB$ в точке $E$. Найдите расстояние от точки $E$ до прямой $CD$, если $AD = ${ad}$, $BC = ${bc}$.`,
            `$ABCD$ трапециясында $AB$ каптал жагы $BC$ негизине перпендикуляр. Айлана $C$ жана $D$ чекиттери аркылуу өтөт жана $AB$ түз сызыгына $E$ чекитинде жанат. Эгер $AD = ${ad}$, $BC = ${bc}$ болсо, $E$ чекитинен $CD$ түз сызыгына чейинки аралыкты табыңыз.`,
        ),
        intuition: {
            essence: L("Угол между касательной и хордой равен вписанному углу, опирающемуся на эту хорду.", "Жаныма менен хорданын ортосундагы бурч ошол хордага таянган ичтен сызылган бурчка барабар."),
            focus: L("Опустите перпендикуляр $EH$ на $CD$. По свойству угла между касательной и хордой $\\angle BEC = \\angle EDC$ и $\\angle AED = \\angle ECD$.", "$CD$ га $EH$ перпендикулярын түшүрүңүз. Жаныма менен хорданын ортосундагы бурчтун касиети боюнча $\\angle BEC = \\angle EDC$ жана $\\angle AED = \\angle ECD$."),
            attention: L("Из двух пар подобных прямоугольных треугольников получаются две пропорции с $EH$. Перемножьте их: высота трапеции не понадобится.", "Окшош тик бурчтуу үч бурчтуктардын эки жубунан $EH$ менен эки пропорция чыгат. Аларды көбөйтүңүз: трапециянын бийиктиги керек болбойт."),
            solution: L(
                `Пусть $EH \\perp CD$. Так как $\\angle BEC = \\angle EDC$, прямоугольные треугольники $EBC$ и $DHE$ подобны: $\\dfrac{EH}{ED} = \\dfrac{BC}{EC}$. Так как $\\angle AED = \\angle ECD$, подобны треугольники $EAD$ и $CHE$: $\\dfrac{EH}{EC} = \\dfrac{AD}{ED}$. Перемножив, получим $EH^2 = AD\\cdot BC = ${ad}\\cdot ${bc} = ${ad * bc}$, $EH = ${answer.tex}$. Ответ: ${answer.text}.`,
                `$EH \\perp CD$ болсун. $\\angle BEC = \\angle EDC$ болгондуктан, $EBC$ жана $DHE$ тик бурчтуу үч бурчтуктары окшош: $\\dfrac{EH}{ED} = \\dfrac{BC}{EC}$. $\\angle AED = \\angle ECD$ болгондуктан, $EAD$ жана $CHE$ үч бурчтуктары окшош: $\\dfrac{EH}{EC} = \\dfrac{AD}{ED}$. Көбөйтүп, $EH^2 = AD\\cdot BC = ${ad}\\cdot ${bc} = ${ad * bc}$, $EH = ${answer.tex}$ алабыз. Жообу: ${answer.text}.`,
            ),
        },
        answer: fieldsAnswer([{ value: answer.value }], [
            wrong([(ad + bc) / 2], "Это средняя линия трапеции. Искомое расстояние — среднее геометрическое оснований.", "Бул трапециянын орто сызыгы. Изделген аралык — негиздердин орто геометриялыгы."),
            wrong([ad * bc], "Это квадрат расстояния: $EH^2 = AD\\cdot BC$. Извлеките корень.", "Бул аралыктын квадраты: $EH^2 = AD\\cdot BC$. Тамыр чыгарыңыз."),
        ], true),
        problem: { solver: "oge25-tangent-trapezoid", given: { ad, bc } },
    });
};

/* ───────────── An isosceles trapezoid with an incircle ───────────── */

const tangentialTrapezoid: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { c, h, x } = until(rng, (r) => {
        const [p, q, hyp] = pick(r, TRIPLES.slice(0, 6));
        const k = int(r, 1, 8);
        const swap = r() < 0.5;
        return { c: hyp * k, h: (swap ? p : q) * k, x: (swap ? q : p) * k };
    }, (v) => v.c <= 80 && short((v.h * (v.c - v.x)) / (2 * v.c)) && short((v.h * (v.c + v.x)) / (2 * v.c)));
    const perimeter = 4 * c;
    const area = c * h;
    const toSmaller = rng() < 0.7;
    const big = c + x;
    const small = c - x;
    const value = toSmaller ? (h * small) / (2 * c) : (h * big) / (2 * c);
    const which = toSmaller ? L("меньшего", "кичине") : L("большего", "чоң");
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В равнобедренную трапецию, периметр которой равен ${perimeter}, а площадь равна ${area}, можно вписать окружность. Найдите расстояние от точки пересечения диагоналей трапеции до её ${which.ru} основания.`,
            `Периметри ${perimeter}, аянты ${area} болгон тең капталдуу трапецияга айлана ичтен сызууга болот. Трапециянын диагоналдарынын кесилишкен чекитинен анын ${which.ky} негизине чейинки аралыкты табыңыз.`,
        ),
        intuition: {
            essence: L("В четырёхугольник можно вписать окружность, только если суммы противоположных сторон равны.", "Төрт бурчтукка айлананы жактарынын карама-каршы суммалары барабар болгондо гана ичтен сызууга болот."),
            focus: L(`Сумма оснований равна сумме боковых сторон, то есть половине периметра: ${perimeter / 2}. Каждая боковая сторона ${c}, высота — из площади.`, `Негиздердин суммасы каптал жактарынын суммасына, башкача айтканда периметрдин жарымына барабар: ${perimeter / 2}. Ар бир каптал жагы ${c}, бийиктик — аянттан.`),
            attention: L("Точка пересечения диагоналей делит высоту в отношении оснований: треугольники при основаниях подобны.", "Диагоналдардын кесилишкен чекити бийиктикти негиздердин катышындай бөлөт: негиздердеги үч бурчтуктар окшош."),
            solution: L(
                `$a + b = ${perimeter / 2}$, боковая сторона ${c}. $h = \\dfrac{2S}{a + b} = \\dfrac{${2 * area}}{${2 * c}} = ${h}$. Проекция боковой стороны: $\\sqrt{${c}^2 - ${h}^2} = ${x} = \\dfrac{a - b}{2}$, откуда $a = ${big}$, $b = ${small}$. Расстояния от точки пересечения диагоналей до оснований относятся как $b : a$, поэтому до ${which.ru} основания $${h}\\cdot\\dfrac{${toSmaller ? small : big}}{${2 * c}} = ${t(value)}$. Ответ: ${num(value)}.`,
                `$a + b = ${perimeter / 2}$, каптал жагы ${c}. $h = \\dfrac{2S}{a + b} = \\dfrac{${2 * area}}{${2 * c}} = ${h}$. Каптал жагынын проекциясы: $\\sqrt{${c}^2 - ${h}^2} = ${x} = \\dfrac{a - b}{2}$, мындан $a = ${big}$, $b = ${small}$. Диагоналдардын кесилишкен чекитинен негиздерге чейинки аралыктар $b : a$ катышындай, ошондуктан ${which.ky} негизге чейин $${h}\\cdot\\dfrac{${toSmaller ? small : big}}{${2 * c}} = ${t(value)}$. Жообу: ${num(value)}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [
            wrong([toSmaller ? (h * big) / (2 * c) : (h * small) / (2 * c)], `Это расстояние до ${toSmaller ? "большего" : "меньшего"} основания: ближе точка пересечения к меньшему основанию.`, `Бул ${toSmaller ? "чоң" : "кичине"} негизге чейинки аралык: кесилишүү чекити кичине негизге жакыныраак.`),
            wrong([h / 2], "Точка пересечения диагоналей делит высоту не пополам, а в отношении оснований.", "Диагоналдардын кесилишкен чекити бийиктикти тең экиге эмес, негиздердин катышындай бөлөт."),
        ]),
        problem: { solver: "oge25-tangential-trapezoid", given: { perimeter, area }, to: toSmaller ? "smaller" : "larger" },
    });
};

/* ───────────── Bisectors of a parallelogram: the area ───────────── */

const parallelogramBisectorsArea: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const bc = rng() < 0.6 ? int(rng, 2, 20) : int(rng, 3, 39) / 2;
    const d = rng() < 0.6 ? int(rng, 1, 12) : int(rng, 1, 19) / 2;
    const area = 2 * bc * d;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Биссектрисы углов $A$ и $B$ параллелограмма $ABCD$ пересекаются в точке $K$. Найдите площадь параллелограмма, если $BC = ${t(bc)}$, а расстояние от точки $K$ до стороны $AB$ равно ${num(d)}.`,
            `$ABCD$ параллелограммынын $A$ жана $B$ бурчтарынын биссектрисалары $K$ чекитинде кесилишет. Эгер $BC = ${t(bc)}$, ал эми $K$ чекитинен $AB$ жагына чейинки аралык ${num(d)} болсо, параллелограммдын аянтын табыңыз.`,
        ),
        intuition: {
            essence: L("Каждая точка биссектрисы угла равноудалена от его сторон.", "Бурчтун биссектрисасынын ар бир чекити анын жактарынан бирдей аралыкта жатат."),
            focus: L("$K$ на биссектрисе $A$: расстояния до $AB$ и $AD$ равны. $K$ на биссектрисе $B$: расстояния до $AB$ и $BC$ равны. Значит, $K$ удалена от $AD$ и $BC$ на одно и то же расстояние.", "$K$ — $A$ нын биссектрисасында: $AB$ жана $AD$ га чейинки аралыктар барабар. $K$ — $B$ нын биссектрисасында: $AB$ жана $BC$ га чейинки аралыктар барабар. Демек, $K$ $AD$ жана $BC$ дан бирдей аралыкта."),
            attention: L("Расстояние между прямыми $AD$ и $BC$ — высота параллелограмма к стороне $BC$, и оно равно удвоенному расстоянию от $K$.", "$AD$ жана $BC$ түз сызыктарынын ортосундагы аралык — параллелограммдын $BC$ жагына түшүрүлгөн бийиктиги, ал $K$ дан аралыктын эки эселенгенине барабар."),
            solution: L(
                `Расстояния от $K$ до $AB$, $AD$ и $BC$ равны ${num(d)}, поэтому высота к стороне $BC$ равна $2\\cdot ${t(d)} = ${t(2 * d)}$. $S = BC\\cdot h = ${t(bc)}\\cdot ${t(2 * d)} = ${t(area)}$. Ответ: ${num(area)}.`,
                `$K$ дан $AB$, $AD$ жана $BC$ га чейинки аралыктар ${num(d)} ге барабар, ошондуктан $BC$ жагына түшүрүлгөн бийиктик $2\\cdot ${t(d)} = ${t(2 * d)}$. $S = BC\\cdot h = ${t(bc)}\\cdot ${t(2 * d)} = ${t(area)}$. Жообу: ${num(area)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: area }], [
            wrong([bc * d], `Высота параллелограмма — расстояние между $AD$ и $BC$, оно равно $2\\cdot ${t(d)}$, а не $${t(d)}$.`, `Параллелограммдын бийиктиги — $AD$ жана $BC$ ортосундагы аралык, ал $${t(d)}$ эмес, $2\\cdot ${t(d)}$ ге барабар.`),
        ]),
        problem: { solver: "oge25-parallelogram-bisectors", given: { bc, d } },
    });
};

/* ───────────── A bisector and a median, perpendicular and equal ───────────── */

const bisectorMedian: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const k = int(rng, 1, 15);
    const L_ = 4 * k;
    const ab = surd(k, 13);
    const bc = surd(2 * k, 13);
    const ac = surd(3 * k, 5);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В треугольнике $ABC$ биссектриса $BE$ и медиана $AD$ перпендикулярны и имеют одинаковую длину, равную ${L_}. Найдите стороны треугольника $ABC$.`,
            `$ABC$ үч бурчтугунда $BE$ биссектрисасы жана $AD$ медианасы перпендикуляр жана бирдей узундукка ээ, ал ${L_} ге барабар. $ABC$ үч бурчтугунун жактарын табыңыз.`,
        ),
        intuition: {
            essence: L("В треугольнике $ABD$ отрезок $BO$ — и биссектриса, и высота ($O$ — точка пересечения). Значит, треугольник $ABD$ равнобедренный.", "$ABD$ үч бурчтугунда $BO$ кесиндиси — биссектриса да, бийиктик да ($O$ — кесилишкен чекит). Демек, $ABD$ үч бурчтугу тең капталдуу."),
            focus: L("$AB = BD = \\dfrac{BC}{2}$ и $AO = OD = \\dfrac{AD}{2}$. По свойству биссектрисы $AE : EC = AB : BC = 1 : 2$.", "$AB = BD = \\dfrac{BC}{2}$ жана $AO = OD = \\dfrac{AD}{2}$. Биссектрисанын касиети боюнча $AE : EC = AB : BC = 1 : 2$."),
            attention: L("Найдите, в каком отношении $O$ делит $BE$: проведите через $D$ прямую, параллельную $AC$, или используйте координаты с началом в $B$.", "$O$ чекити $BE$ ни кандай катышта бөлөрүн табыңыз: $D$ аркылуу $AC$ га параллель түз сызык жүргүзүңүз же башталышы $B$ да болгон координаттарды колдонуңуз."),
            solution: L(
                `Пусть $B$ — начало координат, $BE$ — ось абсцисс. $A = (p; q)$, $D = (p; -q)$, $C = 2D = (2p; -2q)$. Точка $E$ делит $AC$ в отношении $1 : 2$: $E = \\left(\\dfrac{4p}{3}; 0\\right)$. Из $BE = ${L_}$: $p = ${3 * k}$; из $AD = 2q = ${L_}$: $q = ${2 * k}$. $AB = \\sqrt{${9 * k * k} + ${4 * k * k}} = ${ab.tex}$, $BC = 2AB = ${bc.tex}$, $AC = \\sqrt{p^2 + 9q^2} = ${ac.tex}$. Ответ: $AB = ${ab.tex}$, $BC = ${bc.tex}$, $AC = ${ac.tex}$.`,
                `$B$ — координаталардын башталышы, $BE$ — абсцисса огу болсун. $A = (p; q)$, $D = (p; -q)$, $C = 2D = (2p; -2q)$. $E$ чекити $AC$ ны $1 : 2$ катышында бөлөт: $E = \\left(\\dfrac{4p}{3}; 0\\right)$. $BE = ${L_}$ ден: $p = ${3 * k}$; $AD = 2q = ${L_}$ ден: $q = ${2 * k}$. $AB = \\sqrt{${9 * k * k} + ${4 * k * k}} = ${ab.tex}$, $BC = 2AB = ${bc.tex}$, $AC = \\sqrt{p^2 + 9q^2} = ${ac.tex}$. Жообу: $AB = ${ab.tex}$, $BC = ${bc.tex}$, $AC = ${ac.tex}$.`,
            ),
        },
        answer: fieldsAnswer([
            { value: ab.value, label: L("$AB =$", "$AB =$") },
            { value: bc.value, label: L("$BC =$", "$BC =$") },
            { value: ac.value, label: L("$AC =$", "$AC =$") },
        ], [], true),
        problem: { solver: "oge25-bisector-median", given: { length: L_ } },
    });
};

/* ───────────── A semicircle on a side and the orthocentre ───────────── */

const semicircleOrthocentre: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ad, md } = until(rng, (r) => {
        const ad = int(r, 3, 40);
        return { ad, md: int(r, 2, ad - 1) };
    }, (v) => isWhole((v.md * v.md) / v.ad) || short((v.md * v.md) / v.ad));
    const hd = (md * md) / ad;
    const ah = ad - hd;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `На стороне $BC$ остроугольного треугольника $ABC$ как на диаметре построена полуокружность, пересекающая высоту $AD$ в точке $M$, $AD = ${ad}$, $MD = ${md}$, $H$ — точка пересечения высот треугольника $ABC$. Найдите $AH$.`,
            `$ABC$ тар бурчтуу үч бурчтугунун $BC$ жагына диаметр катары жарым айлана тургузулган, ал $AD$ бийиктигин $M$ чекитинде кесет, $AD = ${ad}$, $MD = ${md}$, $H$ — $ABC$ үч бурчтугунун бийиктиктеринин кесилишкен чекити. $AH$ ты табыңыз.`,
        ),
        intuition: {
            essence: L("Точка $M$ на полуокружности с диаметром $BC$, поэтому $\\angle BMC = 90^\\circ$ и $MD^2 = BD\\cdot DC$.", "$M$ чекити диаметри $BC$ болгон жарым айланада, ошондуктан $\\angle BMC = 90^\\circ$ жана $MD^2 = BD\\cdot DC$."),
            focus: L("Для ортоцентра верно $HD\\cdot AD = BD\\cdot DC$: треугольники $BDH$ и $ADC$ подобны (углы $HBD$ и $DAC$ равны как дополняющие угол $C$ до $90^\\circ$).", "Ортоборбор үчүн $HD\\cdot AD = BD\\cdot DC$ туура: $BDH$ жана $ADC$ үч бурчтуктары окшош ($HBD$ жана $DAC$ бурчтары $C$ бурчун $90^\\circ$ ка чейин толуктагандыктан барабар)."),
            attention: L("Получается $HD = \\dfrac{MD^2}{AD}$; спрашивают не $HD$, а $AH = AD - HD$.", "$HD = \\dfrac{MD^2}{AD}$ чыгат; $HD$ эмес, $AH = AD - HD$ суралат."),
            solution: L(
                `$BD\\cdot DC = MD^2 = ${md * md}$. Из подобия $\\triangle BDH \\sim \\triangle ADC$: $HD\\cdot AD = BD\\cdot DC$, $HD = \\dfrac{${md * md}}{${ad}} = ${t(hd)}$. $AH = ${ad} - ${t(hd)} = ${t(ah)}$. Ответ: ${num(ah)}.`,
                `$BD\\cdot DC = MD^2 = ${md * md}$. $\\triangle BDH \\sim \\triangle ADC$ окшоштугунан: $HD\\cdot AD = BD\\cdot DC$, $HD = \\dfrac{${md * md}}{${ad}} = ${t(hd)}$. $AH = ${ad} - ${t(hd)} = ${t(ah)}$. Жообу: ${num(ah)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ah }], [
            wrong([hd], "Это $HD$. Спрашивают $AH = AD - HD$.", "Бул $HD$. $AH = AD - HD$ суралат."),
            wrong([ad - md], "Точки $H$ и $M$ различны: $M$ лежит на полуокружности, а $H$ — точка пересечения высот.", "$H$ жана $M$ чекиттери ар башка: $M$ жарым айланада жатат, ал эми $H$ — бийиктиктердин кесилишкен чекити."),
        ]),
        problem: { solver: "oge25-semicircle-orthocentre", given: { ad, md } },
    });
};

/* ───────────── A circle through two points of a side, tangent to a ray ───────────── */

const COSINES: [number, number, number][] = [[3, 2, 1], [5, 3, 2], [7, 4, 3], [11, 6, 5], [15, 4, 1], [19, 10, 9], [21, 5, 2]];

const tangentToRay: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (r) => {
        const [w, D, e] = pick(r, COSINES);
        const s = int(r, 1, 5);
        const tt = int(r, 1, 3);
        const first = s * s;
        const second = w * tt * tt;
        const [am, an] = first < second ? [first, second] : [second, first];
        const radius = ((am + an) * D - 2 * s * tt * w) / (2 * e);
        return { w, D, e, am, an, s, tt, radius };
    }, (x) => x.am !== x.an && x.radius > 0 && short(x.radius) && x.an <= 80);
    const { w, D, e, am, an, s, tt, radius } = v;
    const at = surd(s * tt, w);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Точки $M$ и $N$ лежат на стороне $AC$ треугольника $ABC$ на расстояниях соответственно ${am} и ${an} от вершины $A$. Найдите радиус окружности, проходящей через точки $M$ и $N$ и касающейся луча $AB$, если $\\cos\\angle BAC = \\dfrac{\\sqrt{${w}}}{${D}}$.`,
            `$M$ жана $N$ чекиттери $ABC$ үч бурчтугунун $AC$ жагында $A$ чокусунан тиешелүү түрдө ${am} жана ${an} аралыкта жатат. Эгер $\\cos\\angle BAC = \\dfrac{\\sqrt{${w}}}{${D}}$ болсо, $M$ жана $N$ чекиттери аркылуу өтүп, $AB$ шооласына жанган айлананын радиусун табыңыз.`,
        ),
        intuition: {
            essence: L("Квадрат касательной из точки равен произведению секущей на её внешнюю часть: $AT^2 = AM\\cdot AN$.", "Чекиттен жүргүзүлгөн жаныманын квадраты кесүүчү менен анын сырткы бөлүгүнүн көбөйтүндүсүнө барабар: $AT^2 = AM\\cdot AN$."),
            focus: L("Центр $O$ лежит на перпендикуляре к $AC$ через середину $MN$ и на перпендикуляре к $AB$ в точке касания $T$.", "$O$ борбору $MN$ дин ортосу аркылуу $AC$ га жүргүзүлгөн перпендикулярда жана $T$ жанышуу чекитинде $AB$ га жүргүзүлгөн перпендикулярда жатат."),
            attention: L("Удобно ввести координаты: $A$ в начале, $AC$ по оси абсцисс. Тогда абсцисса центра равна $\\dfrac{AM + AN}{2}$.", "Координаталарды киргизүү ыңгайлуу: $A$ башталышта, $AC$ абсцисса огу боюнча. Анда борбордун абсциссасы $\\dfrac{AM + AN}{2}$ ге барабар."),
            solution: L(
                `$AT = \\sqrt{${am}\\cdot ${an}} = ${at.tex}$. $\\sin\\angle A = \\sqrt{1 - \\dfrac{${w}}{${D * D}}} = \\dfrac{${e}}{${D}}$. Центр $O = T + r\\cdot(\\sin A; -\\cos A)$, его абсцисса $AT\\cos A + r\\sin A = \\dfrac{${am} + ${an}}{2}$: $${at.tex}\\cdot\\dfrac{\\sqrt{${w}}}{${D}} + r\\cdot\\dfrac{${e}}{${D}} = ${t((am + an) / 2)}$, откуда $r = ${t(radius)}$. Ответ: ${num(radius)}.`,
                `$AT = \\sqrt{${am}\\cdot ${an}} = ${at.tex}$. $\\sin\\angle A = \\sqrt{1 - \\dfrac{${w}}{${D * D}}} = \\dfrac{${e}}{${D}}$. Борбор $O = T + r\\cdot(\\sin A; -\\cos A)$, анын абсциссасы $AT\\cos A + r\\sin A = \\dfrac{${am} + ${an}}{2}$: $${at.tex}\\cdot\\dfrac{\\sqrt{${w}}}{${D}} + r\\cdot\\dfrac{${e}}{${D}} = ${t((am + an) / 2)}$, мындан $r = ${t(radius)}$. Жообу: ${num(radius)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: radius }], [
            wrong([at.value], "Это длина касательной $AT$, а не радиус.", "Бул $AT$ жанымасынын узундугу, радиус эмес."),
            wrong([(an - am) / 2], "Половина $MN$ меньше радиуса: центр не лежит на $AC$.", "$MN$ дин жарымы радиустан кичине: борбор $AC$ да жатпайт."),
        ]),
        problem: { solver: "oge25-tangent-to-ray", given: { am, an, w, D } },
    });
};

/* ───────────── Two tangent circles and their common tangents ───────────── */

const tangentCircles: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { r1, r2 } = until(rng, (g) => ({ r1: int(g, 2, 60), r2: int(g, 3, 120) }), (v) => v.r1 < v.r2 && isWhole((4 * v.r1 * v.r2) / (v.r1 + v.r2)));
    const value = (4 * r1 * r2) / (r1 + r2);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Окружности радиусов ${r1} и ${r2} касаются внешним образом. Точки $A$ и $B$ лежат на первой окружности, точки $C$ и $D$ — на второй. При этом $AC$ и $BD$ — общие касательные окружностей. Найдите расстояние между прямыми $AB$ и $CD$.`,
            `Радиустары ${r1} жана ${r2} болгон айланалар сырттан жанышат. $A$ жана $B$ чекиттери биринчи айланада, $C$ жана $D$ чекиттери экинчисинде жатат. Мында $AC$ жана $BD$ — айланалардын жалпы жанымалары. $AB$ жана $CD$ түз сызыктарынын ортосундагы аралыкты табыңыз.`,
        ),
        intuition: {
            essence: L("Обе прямые $AB$ и $CD$ перпендикулярны линии центров (по симметрии), поэтому расстояние между ними измеряется вдоль линии центров.", "$AB$ жана $CD$ түз сызыктарынын экөө тең борборлор сызыгына перпендикуляр (симметрия боюнча), ошондуктан алардын ортосундагы аралык борборлор сызыгы боюнча өлчөнөт."),
            focus: L(`Расстояние между центрами ${r1 + r2}. Касательная наклонена к линии центров под углом $\\varphi$ с $\\sin\\varphi = \\dfrac{${r2} - ${r1}}{${r1 + r2}}$.`, `Борборлордун ортосундагы аралык ${r1 + r2}. Жаныма борборлор сызыгына $\\varphi$ бурчу менен жантайган, $\\sin\\varphi = \\dfrac{${r2} - ${r1}}{${r1 + r2}}$.`),
            attention: L("Проекции радиусов $O_1A$ и $O_2C$ на линию центров равны $r_1\\sin\\varphi$ и $r_2\\sin\\varphi$ и направлены в одну сторону.", "$O_1A$ жана $O_2C$ радиустарынын борборлор сызыгына проекциялары $r_1\\sin\\varphi$ жана $r_2\\sin\\varphi$ ге барабар жана бир жакка багытталган."),
            solution: L(
                `$\\sin\\varphi = \\dfrac{${r2 - r1}}{${r1 + r2}}$. Расстояние: $${r1 + r2} - (${r2} - ${r1})\\sin\\varphi = ${r1 + r2} - \\dfrac{${(r2 - r1) ** 2}}{${r1 + r2}} = ${t(value)}$. Ответ: ${num(value)}.`,
                `$\\sin\\varphi = \\dfrac{${r2 - r1}}{${r1 + r2}}$. Аралык: $${r1 + r2} - (${r2} - ${r1})\\sin\\varphi = ${r1 + r2} - \\dfrac{${(r2 - r1) ** 2}}{${r1 + r2}} = ${t(value)}$. Жообу: ${num(value)}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [
            wrong([r1 + r2], "Это расстояние между центрами. Прямые $AB$ и $CD$ проходят не через центры.", "Бул борборлордун ортосундагы аралык. $AB$ жана $CD$ түз сызыктары борборлор аркылуу өтпөйт."),
            wrong([2 * Math.sqrt(r1 * r2)], "Это длина отрезка общей касательной $AC$, а не расстояние между прямыми.", "Бул жалпы жаныманын $AC$ кесиндисинин узундугу, түз сызыктардын ортосундагы аралык эмес."),
        ]),
        problem: { solver: "oge25-tangent-circles", given: { r1, r2 } },
    });
};

/* ───────────── A trapezoid with base angles adding to 90° ───────────── */

const trapezoidMidlines: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const alpha = int(rng, 20, 70);
    const { m, k } = until(rng, (r) => ({ m: int(r, 4, 40), k: int(r, 2, 38) }), (v) => v.k < v.m);
    const big = m + k;
    const small = m - k;
    const [first, second] = rng() < 0.5 ? [m, k] : [k, m];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Углы при одном из оснований трапеции равны $${alpha}^\\circ$ и $${90 - alpha}^\\circ$, а отрезки, соединяющие середины противоположных сторон трапеции, равны ${first} и ${second}. Найдите основания трапеции.`,
            `Трапециянын бир негизиндеги бурчтары $${alpha}^\\circ$ жана $${90 - alpha}^\\circ$, ал эми трапециянын карама-каршы жактарынын ортолорун туташтырган кесиндилер ${first} жана ${second} ге барабар. Трапециянын негиздерин табыңыз.`,
        ),
        intuition: {
            essence: L(`Углы при основании дают в сумме $90^\\circ$: продолжения боковых сторон пересекаются под прямым углом.`, `Негиздеги бурчтардын суммасы $90^\\circ$: каптал жактарынын уландылары тик бурч менен кесилишет.`),
            focus: L("Один из отрезков — средняя линия, $\\dfrac{a + b}{2}$. Другой соединяет середины оснований; он лежит на медиане прямоугольного треугольника и равен $\\dfrac{a - b}{2}$.", "Кесиндилердин бири — орто сызык, $\\dfrac{a + b}{2}$. Экинчиси негиздердин ортолорун туташтырат; ал тик бурчтуу үч бурчтуктун медианасында жатат жана $\\dfrac{a - b}{2}$ ге барабар."),
            attention: L("Медиана к гипотенузе равна её половине. Большее из двух чисел — средняя линия.", "Гипотенузага жүргүзүлгөн медиана анын жарымына барабар. Эки сандын чоңу — орто сызык."),
            solution: L(
                `Продолжим боковые стороны до пересечения в точке $E$: $\\angle E = 90^\\circ$. Медианы прямоугольных треугольников к основаниям равны половинам оснований, поэтому отрезок между серединами оснований равен $\\dfrac{a - b}{2} = ${k}$, а средняя линия $\\dfrac{a + b}{2} = ${m}$. $a = ${big}$, $b = ${small}$. Ответ: ${big} и ${small}.`,
                `Каптал жактарын $E$ чекитинде кесилишкенге чейин улантабыз: $\\angle E = 90^\\circ$. Тик бурчтуу үч бурчтуктардын негиздерге жүргүзүлгөн медианалары негиздердин жарымдарына барабар, ошондуктан негиздердин ортолорунун ортосундагы кесинди $\\dfrac{a - b}{2} = ${k}$, ал эми орто сызык $\\dfrac{a + b}{2} = ${m}$. $a = ${big}$, $b = ${small}$. Жообу: ${big} жана ${small}.`,
            ),
        },
        answer: fieldsAnswer([
            { value: big, label: L("Большее основание", "Чоң негиз") },
            { value: small, label: L("Меньшее основание", "Кичине негиз") },
        ], [
            wrong([2 * m, 2 * k], "Данные отрезки — не основания: средняя линия равна полусумме оснований, а другой отрезок — их полуразности.", "Берилген кесиндилер негиздер эмес: орто сызык негиздердин жарым суммасына, экинчи кесинди алардын жарым айырмасына барабар."),
        ]),
        problem: { solver: "oge25-trapezoid-midlines", given: { alpha, first, second } },
    });
};

/* ───────────── A bisector through the midpoint of a lateral side ───────────── */

/** Pythagorean triples with a common leg h: (projection, h, side). */
const commonLeg = (h: number) => {
    const out: [number, number][] = [[0, h]];
    for (let x = 1; x <= 60; x++) {
        const c = Math.sqrt(x * x + h * h);
        if (isWhole(c)) out.push([x, Math.round(c)]);
    }
    return out;
};

const bisectorThroughMidpoint: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (r) => {
        const h = pick(r, [4, 5, 6, 8, 9, 10, 12, 15, 16, 20, 24]);
        const legs = commonLeg(h);
        const [x, ab] = pick(r, legs);
        const [y, cd] = pick(r, legs);
        const bc = (cd - x - y) / 2;
        return { h, x, y, ab, cd, bc, ad: bc + x + y };
    }, (z) => z.bc > 0 && isWhole(z.bc * 2) && z.ab !== z.cd && z.ad > z.bc && z.cd <= 60);
    const { h, ab, cd, bc, ad } = v;
    const area = ((ad + bc) / 2) * h;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Боковые стороны $AB$ и $CD$ трапеции $ABCD$ равны соответственно ${ab} и ${cd}, а основание $BC$ равно ${num(bc)}. Биссектриса угла $ADC$ проходит через середину стороны $AB$. Найдите площадь трапеции.`,
            `$ABCD$ трапециясынын $AB$ жана $CD$ каптал жактары тиешелүү түрдө ${ab} жана ${cd}, ал эми $BC$ негизи ${num(bc)} ге барабар. $ADC$ бурчунун биссектрисасы $AB$ жагынын ортосу аркылуу өтөт. Трапециянын аянтын табыңыз.`,
        ),
        intuition: {
            essence: L("Продолжите биссектрису $DM$ ($M$ — середина $AB$) до пересечения с прямой $BC$ в точке $P$.", "$DM$ биссектрисасын ($M$ — $AB$ нын ортосу) $BC$ түз сызыгы менен $P$ чекитинде кесилишкенге чейин улантыңыз."),
            focus: L("$\\angle CPD = \\angle PDA = \\angle PDC$, значит, треугольник $CPD$ равнобедренный: $CP = CD$. А треугольники $AMD$ и $BMP$ равны, поэтому $AD = BP$.", "$\\angle CPD = \\angle PDA = \\angle PDC$, демек $CPD$ үч бурчтугу тең капталдуу: $CP = CD$. Ал эми $AMD$ жана $BMP$ үч бурчтуктары барабар, ошондуктан $AD = BP$."),
            attention: L("Зная оба основания и обе боковые стороны, найдите высоту: разность оснований делится на проекции боковых сторон.", "Эки негизди жана эки каптал жагын билип, бийиктикти табыңыз: негиздердин айырмасы каптал жактарынын проекцияларына бөлүнөт."),
            solution: L(
                `$CP = CD = ${cd}$, $BP = ${cd} - ${num(bc)} = ${num(ad)}$, $AD = BP = ${num(ad)}$. Пусть проекции боковых сторон на основание $x$ и $y$: $x + y = ${num(ad - bc)}$, $${cd}^2 - y^2 = ${ab}^2 - x^2$. Отсюда высота $h = ${h}$. $S = \\dfrac{${t(ad)} + ${t(bc)}}{2}\\cdot ${h} = ${t(area)}$. Ответ: ${num(area)}.`,
                `$CP = CD = ${cd}$, $BP = ${cd} - ${num(bc)} = ${num(ad)}$, $AD = BP = ${num(ad)}$. Каптал жактарынын негизге проекциялары $x$ жана $y$ болсун: $x + y = ${num(ad - bc)}$, $${cd}^2 - y^2 = ${ab}^2 - x^2$. Мындан бийиктик $h = ${h}$. $S = \\dfrac{${t(ad)} + ${t(bc)}}{2}\\cdot ${h} = ${t(area)}$. Жообу: ${num(area)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: area }], [
            wrong([((cd + bc) / 2) * h], `Большее основание равно $BP = CP - BC = ${num(ad)}$, а не $CD$.`, `Чоң негиз $BP = CP - BC = ${num(ad)}$ ге барабар, $CD$ га эмес.`),
        ]),
        problem: { solver: "oge25-bisector-midpoint", given: { ab, cd, bc } },
    });
};

/* ───────────── The circumcentre and a perpendicular ───────────── */

const circumcentrePerpendicular: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ab, ac } = until(rng, (r) => {
        const s = int(r, 1, 4);
        const n = int(r, 2, 6);
        const m = int(r, 1, n - 1);
        return { ab: s * n * m, ac: s * n * n };
    }, (v) => v.ac <= 100);
    const ad = (ab * ab) / ac;
    const cd = ac - ad;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В треугольнике $ABC$ известны длины сторон $AB = ${ab}$, $AC = ${ac}$, точка $O$ — центр окружности, описанной около треугольника $ABC$. Прямая $BD$, перпендикулярная прямой $AO$, пересекает сторону $AC$ в точке $D$. Найдите $CD$.`,
            `$ABC$ үч бурчтугунда жактардын узундуктары белгилүү: $AB = ${ab}$, $AC = ${ac}$, $O$ чекити — $ABC$ үч бурчтугуна сырттан сызылган айлананын борбору. $AO$ түз сызыгына перпендикуляр $BD$ түз сызыгы $AC$ жагын $D$ чекитинде кесет. $CD$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Касательная к описанной окружности в точке $A$ перпендикулярна радиусу $AO$, поэтому $BD$ параллельна этой касательной.", "Сырттан сызылган айланага $A$ чекитинде жүргүзүлгөн жаныма $AO$ радиусуна перпендикуляр, ошондуктан $BD$ ушул жанымага параллель."),
            focus: L("Угол между касательной и хордой $AB$ равен вписанному углу $ACB$, а $BD$ параллельна касательной. Поэтому $\\angle ABD = \\angle ACB$, и треугольники $ABD$ и $ACB$ подобны (угол $A$ общий).", "Жаныма менен $AB$ хордасынын ортосундагы бурч ичтен сызылган $ACB$ бурчуна барабар, ал эми $BD$ жанымага параллель. Ошондуктан $\\angle ABD = \\angle ACB$, жана $ABD$ менен $ACB$ үч бурчтуктары окшош ($A$ бурчу жалпы)."),
            attention: L("Из подобия $AB^2 = AD\\cdot AC$. Спрашивают $CD = AC - AD$.", "Окшоштуктан $AB^2 = AD\\cdot AC$. $CD = AC - AD$ суралат."),
            solution: L(
                `$\\angle ABD = \\angle ACB$, угол $A$ общий: $\\triangle ABD \\sim \\triangle ACB$, $\\dfrac{AD}{AB} = \\dfrac{AB}{AC}$, $AD = \\dfrac{${ab}^2}{${ac}} = ${t(ad)}$. $CD = ${ac} - ${t(ad)} = ${t(cd)}$. Ответ: ${num(cd)}.`,
                `$\\angle ABD = \\angle ACB$, $A$ бурчу жалпы: $\\triangle ABD \\sim \\triangle ACB$, $\\dfrac{AD}{AB} = \\dfrac{AB}{AC}$, $AD = \\dfrac{${ab}^2}{${ac}} = ${t(ad)}$. $CD = ${ac} - ${t(ad)} = ${t(cd)}$. Жообу: ${num(cd)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: cd }], [
            wrong([ad], "Это $AD$. Спрашивают $CD = AC - AD$.", "Бул $AD$. $CD = AC - AD$ суралат."),
        ]),
        problem: { solver: "oge25-circumcentre-perpendicular", given: { ab, ac } },
    });
};

/* ───────────── A parallelogram and the incentre of a half ───────────── */

/** Legs of right triangles with a given hypotenuse. */
const legsOf = (c: number) => {
    const out: number[] = [];
    for (let a = 1; a < c; a++) if (isWhole(Math.sqrt(c * c - a * a))) out.push(a);
    return out;
};

/** Area of the parallelogram from |AO|, the distance from O to AD and to AC (O — incentre of ABC). */
const incentreArea = (ao: number, toAD: number, r: number) => {
    const tA = Math.sqrt(ao * ao - r * r);
    const halfA = Math.atan2(r, tA);
    const psi = Math.asin(toAD / ao);
    const C = psi - halfA; // ∠ACB = ∠CAD
    const B = Math.PI - 2 * halfA - C;
    if (C <= 0 || B <= 0) return NaN;
    const tB = r / Math.tan(B / 2);
    const tC = r / Math.tan(C / 2);
    return 2 * r * (tA + tB + tC);
};

const parallelogramIncentre: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const v = until(rng, (g) => {
        const ao = pick(g, [5, 10, 13, 15, 17, 25, 26, 29]);
        const legs = legsOf(ao);
        const r = pick(g, legs);
        const toAD = pick(g, legs);
        return { ao, r, toAD, area: incentreArea(ao, toAD, r) };
    }, (x) => x.toAD > x.r && Number.isFinite(x.area) && isWhole(x.area * 2) && x.area < 5000);
    const { ao, r, toAD, area } = v;
    const value = Math.round(area * 2) / 2;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В параллелограмме $ABCD$ проведена диагональ $AC$. Точка $O$ является центром окружности, вписанной в треугольник $ABC$. Расстояния от точки $O$ до точки $A$ и прямых $AD$ и $AC$ соответственно равны ${ao}, ${toAD} и ${r}. Найдите площадь параллелограмма $ABCD$.`,
            `$ABCD$ параллелограммында $AC$ диагоналы жүргүзүлгөн. $O$ чекити $ABC$ үч бурчтугуна ичтен сызылган айлананын борбору. $O$ чекитинен $A$ чекитине, $AD$ жана $AC$ түз сызыктарына чейинки аралыктар тиешелүү түрдө ${ao}, ${toAD} жана ${r} ге барабар. $ABCD$ параллелограммынын аянтын табыңыз.`,
        ),
        intuition: {
            essence: L("Центр вписанной окружности лежит на биссектрисах, а расстояние от него до сторон треугольника — радиус.", "Ичтен сызылган айлананын борбору биссектрисаларда жатат, ал эми андан үч бурчтуктун жактарына чейинки аралык — радиус."),
            focus: L(`$r = ${r}$, $AO = ${ao}$: из прямоугольного треугольника находим половину угла $A$ и отрезок касательной из $A$. Угол $CAD$ равен углу $ACB$ (накрест лежащие).`, `$r = ${r}$, $AO = ${ao}$: тик бурчтуу үч бурчтуктан $A$ бурчунун жарымын жана $A$ дан жүргүзүлгөн жаныманын кесиндисин табабыз. $CAD$ бурчу $ACB$ бурчуна барабар (кайчылаш жаткан).`),
            attention: L(`Угол между $AO$ и $AD$ равен сумме половины угла $A$ треугольника и угла $CAD$: его синус — это $\\dfrac{${toAD}}{${ao}}$.`, `$AO$ менен $AD$ нын ортосундагы бурч үч бурчтуктун $A$ бурчунун жарымы менен $CAD$ бурчунун суммасына барабар: анын синусу $\\dfrac{${toAD}}{${ao}}$.`),
            solution: L(
                `Из $\\sin\\angle OAC = \\dfrac{${r}}{${ao}}$ и $\\sin\\angle OAD = \\dfrac{${toAD}}{${ao}}$ находим $\\angle C = \\angle OAD - \\angle OAC$ и $\\angle A$, затем отрезки касательных из вершин: $p = r\\cot\\dfrac{A}{2} + r\\cot\\dfrac{B}{2} + r\\cot\\dfrac{C}{2}$. $S_{ABC} = rp$, $S_{ABCD} = 2rp = ${t(value)}$. Ответ: ${num(value)}.`,
                `$\\sin\\angle OAC = \\dfrac{${r}}{${ao}}$ жана $\\sin\\angle OAD = \\dfrac{${toAD}}{${ao}}$ дан $\\angle C = \\angle OAD - \\angle OAC$ ны жана $\\angle A$ ны, андан кийин чокулардан жүргүзүлгөн жанымалардын кесиндилерин табабыз: $p = r\\cot\\dfrac{A}{2} + r\\cot\\dfrac{B}{2} + r\\cot\\dfrac{C}{2}$. $S_{ABC} = rp$, $S_{ABCD} = 2rp = ${t(value)}$. Жообу: ${num(value)}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [
            wrong([value / 2], "Это площадь треугольника $ABC$ — половина параллелограмма.", "Бул $ABC$ үч бурчтугунун аянты — параллелограммдын жарымы."),
        ]),
        problem: { solver: "oge25-parallelogram-incentre", given: { ao, toAD, r } },
    });
};

/* ───────────── A circle through two vertices, tangent to the other lateral side ───────────── */

const circleTangentToSide: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { ad, bc, ab } = until(rng, (r) => {
        const bc = int(r, 2, 20);
        const ad = int(r, bc + 2, 50);
        return { ad, bc, ab: int(r, 3, 30) };
        // Such a trapezoid exists only if cos A = AB / (AD − BC) < 1.
    }, (v) => v.ab < v.ad - v.bc && short((v.ab * (v.ad + v.bc)) / (2 * (v.ad - v.bc))));
    const radius = (ab * (ad + bc)) / (2 * (ad - bc));
    const ea = (ab * ad) / (ad - bc);
    const eb = (ab * bc) / (ad - bc);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `В трапеции $ABCD$ основания $AD$ и $BC$ равны соответственно ${ad} и ${bc}, а сумма углов при основании $AD$ равна $90^\\circ$. Найдите радиус окружности, проходящей через точки $A$ и $B$ и касающейся прямой $CD$, если $AB = ${ab}$.`,
            `$ABCD$ трапециясынын $AD$ жана $BC$ негиздери тиешелүү түрдө ${ad} жана ${bc} ке барабар, ал эми $AD$ негизиндеги бурчтардын суммасы $90^\\circ$. Эгер $AB = ${ab}$ болсо, $A$ жана $B$ чекиттери аркылуу өтүп, $CD$ түз сызыгына жанган айлананын радиусун табыңыз.`,
        ),
        intuition: {
            essence: L("Продолжения боковых сторон пересекаются в точке $E$ под прямым углом.", "Каптал жактарынын уландылары $E$ чекитинде тик бурч менен кесилишет."),
            focus: L(`Треугольники $EBC$ и $EAD$ подобны с коэффициентом $\\dfrac{${bc}}{${ad}}$: отсюда $EB$ и $EA$. Касательная из $E$: $ET^2 = EA\\cdot EB$.`, `$EBC$ жана $EAD$ үч бурчтуктары $\\dfrac{${bc}}{${ad}}$ коэффициенти менен окшош: мындан $EB$ жана $EA$. $E$ ден жаныма: $ET^2 = EA\\cdot EB$.`),
            attention: L("Введите координаты: $E$ в начале, $EA$ и $ED$ по осям. Центр окружности имеет вид $(ET; r)$, а расстояние до $A$ равно $r$.", "Координаталарды киргизиңиз: $E$ башталышта, $EA$ жана $ED$ октор боюнча. Айлананын борбору $(ET; r)$ түрүндө, ал эми $A$ га чейинки аралык $r$ ге барабар."),
            solution: L(
                `$\\dfrac{EB}{EA} = \\dfrac{${bc}}{${ad}}$, $EA - EB = ${ab}$, откуда $EA = ${t(ea)}$, $EB = ${t(eb)}$. $ET^2 = EA\\cdot EB$. Центр $(ET; r)$: $ET^2 + (EA - r)^2 = r^2$, $EA\\cdot EB + EA^2 = 2r\\cdot EA$, $r = \\dfrac{EA + EB}{2} = ${t(radius)}$. Ответ: ${num(radius)}.`,
                `$\\dfrac{EB}{EA} = \\dfrac{${bc}}{${ad}}$, $EA - EB = ${ab}$, мындан $EA = ${t(ea)}$, $EB = ${t(eb)}$. $ET^2 = EA\\cdot EB$. Борбор $(ET; r)$: $ET^2 + (EA - r)^2 = r^2$, $EA\\cdot EB + EA^2 = 2r\\cdot EA$, $r = \\dfrac{EA + EB}{2} = ${t(radius)}$. Жообу: ${num(radius)}.`,
            ),
        },
        answer: fieldsAnswer([{ value: radius }], [
            wrong([Math.sqrt(ea * eb)], "Это длина касательной $ET$, а не радиус.", "Бул $ET$ жанымасынын узундугу, радиус эмес."),
            wrong([ab / 2], "Окружность проходит через $A$ и $B$, но $AB$ не диаметр: она ещё касается $CD$.", "Айлана $A$ жана $B$ аркылуу өтөт, бирок $AB$ диаметр эмес: ал дагы $CD$ га жанат."),
        ]),
        problem: { solver: "oge25-circle-tangent-side", given: { ad, bc, ab } },
    });
};

/* ───────────── The midpoint of a side equidistant from all vertices ───────────── */

const equidistantMidpoint: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const kind = pick(rng, [60, 60, 45, 30] as const);
    const sum = 270 - kind; // ∠B + ∠C
    const B = until(rng, (r) => 5 * int(r, 19, 35), (b) => sum - b > 90 && sum - b < 180 && b < 180);
    const C = sum - B;
    const bc = kind === 60 ? 3 * int(rng, 1, 12) : int(rng, 2, 30);
    const ad = kind === 60 ? surd((2 * bc) / 3, 3) : kind === 45 ? surd(bc, 2) : surd(2 * bc, 1);
    const sinText = { 60: "\\dfrac{\\sqrt{3}}{2}", 45: "\\dfrac{\\sqrt{2}}{2}", 30: "\\dfrac{1}{2}" }[kind];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Середина $M$ стороны $AD$ выпуклого четырёхугольника $ABCD$ равноудалена от всех его вершин. Найдите $AD$, если $BC = ${bc}$, а углы $B$ и $C$ четырёхугольника равны соответственно $${B}^\\circ$ и $${C}^\\circ$.`,
            `$ABCD$ томпок төрт бурчтугунун $AD$ жагынын ортосу $M$ анын бардык чокуларынан бирдей аралыкта жатат. Эгер $BC = ${bc}$, ал эми төрт бурчтуктун $B$ жана $C$ бурчтары тиешелүү түрдө $${B}^\\circ$ жана $${C}^\\circ$ болсо, $AD$ ны табыңыз.`,
        ),
        intuition: {
            essence: L("Все вершины лежат на окружности с центром $M$, и $AD$ — её диаметр.", "Бардык чокулар борбору $M$ болгон айланада жатат, жана $AD$ — анын диаметри."),
            focus: L("Вписанный угол равен половине дуги. Выразите дуги $AB$, $BC$, $CD$ через углы $B$ и $C$, помня, что дуга $AD$ без точек $B$ и $C$ — полуокружность.", "Ичтен сызылган бурч жаанын жарымына барабар. $AB$, $BC$, $CD$ жааларын $B$ жана $C$ бурчтары аркылуу туюнтуңуз; $B$ жана $C$ чекиттери жок $AD$ жаасы — жарым айлана экенин эсиңизде сактаңыз."),
            attention: L("Хорда $BC$ равна $AD\\cdot\\sin\\dfrac{\\smile BC}{2}$, так как $AD = 2R$.", "$BC$ хордасы $AD\\cdot\\sin\\dfrac{\\smile BC}{2}$ ге барабар, анткени $AD = 2R$."),
            solution: L(
                `$\\angle B = \\dfrac{180^\\circ + \\smile CD}{2}$, откуда $\\smile CD = ${2 * B - 180}^\\circ$; аналогично $\\smile AB = ${2 * C - 180}^\\circ$. Тогда $\\smile BC = 180^\\circ - ${2 * B - 180}^\\circ - ${2 * C - 180}^\\circ = ${2 * kind}^\\circ$. $BC = AD\\cdot\\sin ${kind}^\\circ$, $AD = ${bc} : ${sinText} = ${ad.tex}$. Ответ: ${ad.text}.`,
                `$\\angle B = \\dfrac{180^\\circ + \\smile CD}{2}$, мындан $\\smile CD = ${2 * B - 180}^\\circ$; ушул сыяктуу $\\smile AB = ${2 * C - 180}^\\circ$. Анда $\\smile BC = 180^\\circ - ${2 * B - 180}^\\circ - ${2 * C - 180}^\\circ = ${2 * kind}^\\circ$. $BC = AD\\cdot\\sin ${kind}^\\circ$, $AD = ${bc} : ${sinText} = ${ad.tex}$. Жообу: ${ad.text}.`,
            ),
        },
        answer: fieldsAnswer([{ value: ad.value }], [
            wrong([ad.value / 2], "Это радиус окружности. $AD$ — диаметр, он вдвое больше.", "Бул айлананын радиусу. $AD$ — диаметр, ал эки эсе чоң."),
        ], kind !== 30),
        problem: { solver: "oge25-equidistant-midpoint", given: { bc, b: B, c: C } },
    });
};

export const oge25 = {
    "oge25-inscribed-diagonals": { title: L("Вписанный четырёхугольник и угол между диагоналями", "Ичтен сызылган төрт бурчтук жана диагоналдардын ортосундагы бурч"), make: inscribedDiagonals },
    "oge25-bisector-altitude": { title: L("Биссектриса делит высоту", "Биссектриса бийиктикти бөлөт"), make: bisectorAltitude },
    "oge25-tangent-trapezoid": { title: L("Касающаяся окружность в прямоугольной трапеции", "Тик бурчтуу трапециядагы жанышкан айлана"), make: tangentInTrapezoid },
    "oge25-tangential-trapezoid": { title: L("Трапеция, описанная около окружности", "Айланага сырттан сызылган трапеция"), make: tangentialTrapezoid },
    "oge25-parallelogram-bisectors": { title: L("Биссектрисы параллелограмма и площадь", "Параллелограммдын биссектрисалары жана аянт"), make: parallelogramBisectorsArea },
    "oge25-bisector-median": { title: L("Перпендикулярные биссектриса и медиана", "Перпендикуляр биссектриса жана медиана"), make: bisectorMedian },
    "oge25-semicircle-orthocentre": { title: L("Полуокружность и ортоцентр", "Жарым айлана жана ортоборбор"), make: semicircleOrthocentre },
    "oge25-tangent-to-ray": { title: L("Окружность, касающаяся луча", "Шоолага жанган айлана"), make: tangentToRay },
    "oge25-tangent-circles": { title: L("Две касающиеся окружности и общие касательные", "Эки жанышкан айлана жана жалпы жанымалар"), make: tangentCircles },
    "oge25-trapezoid-midlines": { title: L("Трапеция с прямым углом между продолжениями сторон", "Каптал жактарынын уландылары тик бурч түзгөн трапеция"), make: trapezoidMidlines },
    "oge25-bisector-midpoint": { title: L("Биссектриса через середину боковой стороны", "Каптал жагынын ортосу аркылуу өткөн биссектриса"), make: bisectorThroughMidpoint },
    "oge25-circumcentre-perpendicular": { title: L("Центр описанной окружности и перпендикуляр", "Сырттан сызылган айлананын борбору жана перпендикуляр"), make: circumcentrePerpendicular },
    "oge25-parallelogram-incentre": { title: L("Параллелограмм и вписанная окружность", "Параллелограмм жана ичтен сызылган айлана"), make: parallelogramIncentre },
    "oge25-circle-tangent-side": { title: L("Окружность через две вершины трапеции", "Трапециянын эки чокусу аркылуу өткөн айлана"), make: circleTangentToSide },
    "oge25-equidistant-midpoint": { title: L("Точка, равноудалённая от вершин", "Чокулардан бирдей аралыктагы чекит"), make: equidistantMidpoint },
} satisfies Record<string, { title: Localized; make: Generator }>;
