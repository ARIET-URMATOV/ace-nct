import { createRng, int, pick } from "../random";
import { field, frac, gcd, L, task, tex, time } from "./common";
import type { Question } from "../../model/types";

type Generator = (taskTypeId: string) => (seed: number) => Question;

/** №13. Diagonal sections of a prism ↔ diagonals of the base. */
const prismSections: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const m = int(rng, 1, 6);
    const n = 2 * m + 3; // n(n − 3)/2 = m·n
    const ask = pick(rng, ["vertices", "edges", "faces"] as const);
    const answer = ask === "vertices" ? 2 * n : ask === "edges" ? 3 * n : n + 2;
    const times = m === 1 ? L("равно числу", "санына барабар") : L(`в $${m}$ раза больше числа`, `санынан $${m}$ эсе көп`);
    const what = { vertices: L("вершин", "чокусу"), edges: L("рёбер", "кыры"), faces: L("граней (всего)", "граны (бардыгы)") }[ask];

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Число диагональных сечений призмы ${times.ru} её боковых граней. Сколько ${what.ru} у этой призмы?`,
            `Призманын диагоналдык кесилиштеринин саны анын каптал грандарынын ${times.ky}. Бул призманын канча ${what.ky} бар?`,
        ),
        intuition: {
            essence: L("Связь числа диагональных сечений призмы с числом диагоналей основания.", "Призманын диагоналдык кесилиштеринин санынын негиздин диагоналдарынын саны менен байланышы."),
            focus: L("Диагональное сечение проходит через два несоседних боковых ребра, то есть соответствует диагонали основания. Их $\\dfrac{n(n-3)}{2}$, а боковых граней $n$.", "Диагоналдык кесилиш эки кошуна эмес каптал кыр аркылуу өтөт, башкача айтканда негиздин диагоналына туура келет. Алар $\\dfrac{n(n-3)}{2}$, ал эми каптал грандар $n$."),
            attention: L("В ответе спрашивают не $n$: у $n$-угольной призмы $2n$ вершин, $3n$ рёбер и $n + 2$ граней.", "Жоопто $n$ суралбайт: $n$-бурчтуу призманын $2n$ чокусу, $3n$ кыры жана $n + 2$ граны бар."),
            solution: L(
                `$\\dfrac{n(n-3)}{2} = ${m === 1 ? "" : m}n$, делим на $n$: $n - 3 = ${2 * m}$, $n = ${n}$. ${ask === "vertices" ? `Вершин $2\\cdot${n} = ${answer}$.` : ask === "edges" ? `Рёбер $3\\cdot${n} = ${answer}$.` : `Граней $${n} + 2 = ${answer}$.`}`,
                `$\\dfrac{n(n-3)}{2} = ${m === 1 ? "" : m}n$, $n$ ге бөлөбүз: $n - 3 = ${2 * m}$, $n = ${n}$. ${ask === "vertices" ? `Чокулар $2\\cdot${n} = ${answer}$.` : ask === "edges" ? `Кырлар $3\\cdot${n} = ${answer}$.` : `Грандар $${n} + 2 = ${answer}$.`}`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer }],
            mistakes: [{ values: [n], explanation: L(`$${n}$ — число сторон основания, а спрашивают другое.`, `$${n}$ — негиздин жактарынын саны, ал эми башка нерсе суралат.`) }],
        },
    });
};

/** №14. Flights across time zones: the unknown zone difference cancels out. */
const timeZones: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    // Kyrgyz case endings follow vowel harmony, so the forms are stored: from home, to far, to near.
    const [home, far, near, d, kyFrom, kyToFar, kyToNear] = pick(rng, [
        [L("Алматы", "Алматы"), L("Стамбул", "Стамбул"), L("Анкару", "Анкара"), 2, "Алматыдан", "Стамбулга", "Анкарага"],
        [L("Бишкека", "Бишкек"), L("Москву", "Москва"), L("Казань", "Казань"), 3, "Бишкектен", "Москвага", "Казанга"],
        [L("Бишкека", "Бишкек"), L("Стамбул", "Стамбул"), L("Анкару", "Анкара"), 3, "Бишкектен", "Стамбулга", "Анкарага"],
    ] as const);
    let f1: number, f2: number, f3: number, t1: number, arr1: number, dep2: number, arr2: number, wait: number, dep3: number, arr3: number;
    // The second flight and the departure back happen on the same day; the arrival home is that day or the next.
    do {
        f1 = int(rng, 24, 60) * 10; f2 = int(rng, 5, 12) * 10; f3 = int(rng, 24, 60) * 10; // minutes in the air
        t1 = int(rng, 12, 20) * 30; // departure from home, home time
        arr1 = t1 + f1 - d * 60; // far time
        dep2 = arr1 + int(rng, 4, 10) * 30;
        arr2 = dep2 + f2;
        wait = int(rng, 12, 40) * 10;
        dep3 = arr2 + wait; // far time
        arr3 = dep3 + d * 60 + f3; // home time
    } while (dep3 >= 1440 || arr3 >= 2880);
    const total = f1 + f2 + f3;
    const nextDay = arr3 >= 1440;
    const h = (m: number) => `${Math.floor(m / 60)} ч${m % 60 ? ` ${m % 60} мин` : ""}`;
    // "…тан кийин": the ablative ending follows the last word ("сааттан", "мүнөттөн").
    const afterKy = (m: number) => (m % 60 ? `${Math.floor(m / 60)} саат ${m % 60} мүнөттөн` : `${Math.floor(m / 60)} сааттан`);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Самолёт вылетел из ${home.ru} 3 марта в ${time(t1)} и прилетел в ${far.ru} в ${time(arr1)} (везде время местное). В тот же день в ${time(dep2)} он вылетел в ${near.ru} (тот же часовой пояс) и прилетел в ${time(arr2)}. Через ${h(wait)} он вылетел обратно и прилетел домой ${nextDay ? "4 марта" : "3 марта"} в ${time(arr3)}. Сколько времени самолёт провёл в воздухе?`,
            `Учак 3-мартта ${kyFrom} учуп чыгып (саат ${time(t1)}), ${kyToFar} конду (саат ${time(arr1)}); бардык жерде жергиликтүү убакыт. Ошол эле күнү ал ${kyToNear} учту (саат ${time(dep2)}) жана конду (саат ${time(arr2)}). ${afterKy(wait)} кийин ал артка учуп, үйүнө ${nextDay ? "4-мартта" : "3-мартта"} конду (саат ${time(arr3)}). Учак абада канча убакыт болду?`,
        ),
        intuition: {
            essence: L("Время в разных часовых поясах, когда разница поясов не дана.", "Алкактардын айырмасы берилбеген ар башка убакыт алкактарындагы убакыт."),
            focus: L("Обозначь неизвестную разницу поясов буквой $d$ и посчитай все перелёты в одном поясе. При полёте туда и обратно $d$ сократится.", "Белгисиз алкак айырмасын $d$ деп белгилеп, бардык учууларды бир алкакта эсепте. Ары-бери учканда $d$ кыскарат."),
            attention: L("Переход через полночь: время следующих суток удобно записывать как $24 + $ часы.", "Түн ортосунан өтүү: кийинки сутканын убактысын $24 + $ саат деп жазуу ыңгайлуу."),
            solution: L(
                `Пусть дом впереди на $d$ ч. Перелёт 1: $${time(arr1)} - ${time(t1)} + d$. Перелёт 2: $${time(arr2)} - ${time(dep2)} = ${f2}$ мин. Перелёт 3: вылет в ${time(dep3)} по местному времени, это ${time(dep3)}$ + d$ по домашнему; прилёт ${nextDay ? `$24 + ${time(arr3 - 1440)}$` : time(arr3)}, полёт без $d$. Сумма: $d$ сокращается, в воздухе $${Math.floor(total / 60)}$ ч $${total % 60}$ мин.`,
                `Үй $d$ саат алдыда болсун. 1-учуу: $${time(arr1)} - ${time(t1)} + d$. 2-учуу: $${time(arr2)} - ${time(dep2)} = ${f2}$ мүнөт. 3-учуу: жергиликтүү убакыт боюнча ${time(dep3)} да учуу, бул үй убактысы боюнча ${time(dep3)}$ + d$; конуу ${nextDay ? `$24 + ${time(arr3 - 1440)}$` : time(arr3)}. Суммада $d$ кыскарат, абада $${Math.floor(total / 60)}$ саат $${total % 60}$ мүнөт.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L("Часов", "Саат"), value: Math.floor(total / 60) }, { label: L("Минут", "Мүнөт"), value: total % 60 }],
        },
    });
};

/** №15. A fraction equal to zero whose numerator's roots all fall outside the domain. */
const trigDomain: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [num, den, roots, why] = pick(rng, [
        ["\\sin x - 1", "\\operatorname{tg} x", "x = \\tfrac{\\pi}{2} + 2\\pi k", L("в этих точках $\\cos x = 0$, и $\\operatorname{tg} x$ не определён", "бул чекиттерде $\\cos x = 0$, жана $\\operatorname{tg} x$ аныкталбайт")],
        ["\\sin x + 1", "\\operatorname{tg} x", "x = -\\tfrac{\\pi}{2} + 2\\pi k", L("в этих точках $\\cos x = 0$, и $\\operatorname{tg} x$ не определён", "бул чекиттерде $\\cos x = 0$, жана $\\operatorname{tg} x$ аныкталбайт")],
        ["\\cos x - 1", "\\operatorname{ctg} x", "x = 2\\pi k", L("в этих точках $\\sin x = 0$, и $\\operatorname{ctg} x$ не определён", "бул чекиттерде $\\sin x = 0$, жана $\\operatorname{ctg} x$ аныкталбайт")],
        ["\\cos x + 1", "\\operatorname{tg} x", "x = \\pi + 2\\pi k", L("в этих точках $\\operatorname{tg} x = 0$, а на ноль делить нельзя", "бул чекиттерде $\\operatorname{tg} x = 0$, ал эми нөлгө бөлүүгө болбойт")],
        ["\\sin x - 1", "\\operatorname{ctg} x", "x = \\tfrac{\\pi}{2} + 2\\pi k", L("в этих точках $\\operatorname{ctg} x = 0$, а на ноль делить нельзя", "бул чекиттерде $\\operatorname{ctg} x = 0$, ал эми нөлгө бөлүүгө болбойт")],
    ] as const);
    const a = int(rng, 1, 4), b = int(rng, 2, 6);
    const lo = a === 1 ? "-\\pi" : `-${a}\\pi`;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Сколько корней уравнения $\\dfrac{${num}}{${den}} = 0$ принадлежит отрезку $[${lo}; ${b}\\pi]$?`,
            `$\\dfrac{${num}}{${den}} = 0$ теңдемесинин канча тамыры $[${lo}; ${b}\\pi]$ кесиндисине таандык?`,
        ),
        intuition: {
            essence: L("Дробь равна нулю, когда числитель ноль, а знаменатель существует и не равен нулю.", "Бөлчөк алымы нөл, ал эми бөлүмү бар жана нөлгө барабар эмес болгондо нөлгө барабар."),
            focus: L("Всегда проверяй ОДЗ. Корни числителя могут попасть туда, где знаменатель не определён или равен нулю.", "Дайыма МЖА ны (мүмкүн болгон маанилер аймагын) текшер. Алымдын тамырлары бөлүм аныкталбаган же нөлгө барабар болгон жерге түшүшү мүмкүн."),
            attention: L("$\\operatorname{tg} x$ не существует при $\\cos x = 0$, $\\operatorname{ctg} x$ — при $\\sin x = 0$.", "$\\operatorname{tg} x$ $\\cos x = 0$ болгондо, $\\operatorname{ctg} x$ $\\sin x = 0$ болгондо жок."),
            solution: L(`$${num} = 0 \\iff ${roots}$. Но ${why.ru}. Ни один кандидат не подходит, корней $0$.`, `$${num} = 0 \\iff ${roots}$. Бирок ${why.ky}. Бир да талапкер туура келбейт, тамырлар $0$.`),
        },
        answer: field(0),
    });
};

/** Area and perimeter of a regular polygon with side b. */
const polygons = {
    hexagon: { ru: "правильного шестиугольника", ky: "туура алты бурчтуктун", perim: 6, area: (3 * Math.sqrt(3)) / 2, areaTex: "\\dfrac{3\\sqrt3}{2}b^2" },
    triangle: { ru: "правильного треугольника", ky: "туура үч бурчтуктун", perim: 3, area: Math.sqrt(3) / 4, areaTex: "\\dfrac{\\sqrt3}{4}b^2" },
};

/** №16. Area of one figure numerically equals the perimeter of the other, both ways. */
const areaPerimeter: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const kind = pick(rng, ["hexagon", "triangle"] as const);
    const poly = polygons[kind];
    // a² = perim·b and area·b² = 4a  ⇒  area·a⁴/perim² = 4a  ⇒  a³ = 4·perim²/area
    const a3 = (4 * poly.perim ** 2) / poly.area;
    const a = Math.cbrt(a3);
    const a3Tex = kind === "hexagon" ? "32\\sqrt3" : "64\\sqrt3";

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Площадь квадрата численно равна периметру ${poly.ru}, а площадь этого ${kind === "hexagon" ? "шестиугольника" : "треугольника"} численно равна периметру квадрата. Найдите сторону квадрата (можно с точностью до сотых).`,
            `Квадраттын аянты сан жагынан ${poly.ky} периметрине барабар, ал эми бул ${kind === "hexagon" ? "алты бурчтуктун" : "үч бурчтуктун"} аянты сан жагынан квадраттын периметрине барабар. Квадраттын жагын тапкыла (жүздүккө чейинки тактык менен болот).`,
        ),
        intuition: {
            essence: L("Система из двух условий «площадь одной фигуры численно равна периметру другой».", "«Бир фигуранын аянты экинчисинин периметрине сан жагынан барабар» деген эки шарттан турган система."),
            focus: L("Введи две переменные (сторону квадрата и сторону многоугольника), выпиши два уравнения и подставь одно в другое.", "Эки өзгөрмө киргиз (квадраттын жана көп бурчтуктун жагы), эки теңдеме жазып, бирин экинчисине кой."),
            attention: L(`Площадь ${poly.ru} со стороной $b$ равна $${poly.areaTex}$.`, `Жагы $b$ болгон ${poly.ky} аянты $${poly.areaTex}$.`),
            solution: L(
                `$a^2 = ${poly.perim}b$ и $${poly.areaTex} = 4a$. Из первого $b = \\dfrac{a^2}{${poly.perim}}$, подставляем и получаем $a^3 = ${a3Tex}$. $a = \\sqrt[3]{${a3Tex}} \\approx ${tex(Math.round(a * 100) / 100)}$.`,
                `$a^2 = ${poly.perim}b$ жана $${poly.areaTex} = 4a$. Биринчисинен $b = \\dfrac{a^2}{${poly.perim}}$, коюп $a^3 = ${a3Tex}$ алабыз. $a = \\sqrt[3]{${a3Tex}} \\approx ${tex(Math.round(a * 100) / 100)}$.`,
            ),
        },
        answer: field(a, L("$a =$", "$a =$"), undefined, 0.01),
    });
};

/** №17. cos x · √(quadratic) = 0: endpoints of the domain count too. */
const cosTimesRoot: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const m = int(rng, 2, 7), n = int(rng, 2, 7);
    // radicand −(x + m)(x − n) = mn + (n − m)x − x²
    const lin = n - m;
    const radicand = `${m * n}${lin === 0 ? "" : lin > 0 ? ` + ${lin === 1 ? "" : lin}x` : ` - ${-lin === 1 ? "" : -lin}x`} - x^2`;
    const ks: number[] = [];
    for (let k = -5; k <= 5; k++) { const x = Math.PI / 2 + Math.PI * k; if (x > -m && x < n) ks.push(k); }
    const sumTrig = ks.reduce((s, k) => s + Math.PI / 2 + Math.PI * k, 0);
    const answer = -m + n + sumTrig;
    const coefHalfPi = ks.reduce((s, k) => s + 1 + 2 * k, 0); // sum of (π/2 + πk) = coef·π/2
    const trigTex = coefHalfPi === 0 ? "0" : `${frac(coefHalfPi, 2).replace("\\dfrac", "\\tfrac")}\\pi`.replace(/^1\\pi/, "\\pi");
    const list = ks.map((k) => (1 + 2 * k === 1 ? "\\tfrac{\\pi}{2}" : 1 + 2 * k === -1 ? "-\\tfrac{\\pi}{2}" : `${frac(1 + 2 * k, 2).replace("\\dfrac", "\\tfrac")}\\pi`)).join(", ");

    return task({
        taskTypeId: id, seed,
        prompt: L(`Найдите сумму корней уравнения $\\cos x \\cdot \\sqrt{${radicand}} = 0$.`, `$\\cos x \\cdot \\sqrt{${radicand}} = 0$ теңдемесинин тамырларынын суммасын тапкыла.`),
        intuition: {
            essence: L("Произведение равно нулю, когда хотя бы один множитель равен нулю и всё выражение имеет смысл.", "Көбөйтүндү жок дегенде бир көбөйтүүчү нөл жана бүт туюнтма мааниге ээ болгондо нөлгө барабар."),
            focus: L("Сначала найди ОДЗ корня, потом корни каждого множителя и отбери те, что попали в ОДЗ.", "Адегенде тамырдын МЖАсын тап, андан кийин ар бир көбөйтүүчүнүн тамырларын таап, МЖАга түшкөндөрүн танда."),
            attention: L("Корни, где сам корень равен нулю (концы ОДЗ), тоже подходят, их часто теряют.", "Тамырдын өзү нөлгө барабар болгон тамырлар (МЖАнын учтары) да туура келет, аларды көп жоготушат."),
            solution: L(
                `$${radicand} \\ge 0 \\iff -${m} \\le x \\le ${n}$. Корни: $x = -${m}$ и $x = ${n}$ (корень равен нулю); $\\cos x = 0$: $x = \\tfrac{\\pi}{2} + \\pi k$, в отрезок попадают $${list}$. Сумма: $-${m} + ${n} + ${trigTex}$${Math.abs(answer) < 1e9 ? ` $\\approx ${tex(Math.round(answer * 100) / 100)}$` : ""}.`,
                `$${radicand} \\ge 0 \\iff -${m} \\le x \\le ${n}$. Тамырлар: $x = -${m}$ жана $x = ${n}$ (тамыр нөлгө барабар); $\\cos x = 0$: $x = \\tfrac{\\pi}{2} + \\pi k$, кесиндиге $${list}$ түшөт. Сумма: $-${m} + ${n} + ${trigTex}$ $\\approx ${tex(Math.round(answer * 100) / 100)}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer }],
            answerFormat: L("Можно записать точно, например $1 + 3π/2$.", "Так жазса болот, мисалы $1 + 3π/2$."),
            mistakes: [{ values: [sumTrig], explanation: L(`Потеряны корни $x = -${m}$ и $x = ${n}$, где подкоренное выражение равно нулю.`, `Тамыр астындагы туюнтма нөлгө барабар болгон $x = -${m}$ жана $x = ${n}$ тамырлары жоголду.`) }],
        },
    });
};

/** №18. a·sin x + b·cos x lies within ±√(a² + b²). */
const harmonic: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [p, q, R] = pick(rng, [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [6, 8, 10], [9, 12, 15]]);
    const [a, b] = rng() < 0.5 ? [p, q] : [q, p];
    const sa = rng() < 0.5 ? 1 : -1, sb = rng() < 0.5 ? 1 : -1;
    const c = int(rng, -10, 15);
    const isMax = rng() < 0.6;
    const answer = (isMax ? R : -R) + c;
    const cTex = c === 0 ? "" : c > 0 ? ` + ${c}` : ` - ${-c}`;
    const word = isMax ? L("наибольшее", "эң чоң") : L("наименьшее", "эң кичине");

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Найдите ${word.ru} значение функции $f(x) = ${sa * a}\\sin x ${sb > 0 ? "+" : "-"} ${b}\\cos x${cTex}$.`,
            `$f(x) = ${sa * a}\\sin x ${sb > 0 ? "+" : "-"} ${b}\\cos x${cTex}$ функциясынын ${word.ky} маанисин тапкыла.`,
        ),
        intuition: {
            essence: L(`${isMax ? "Наибольшее" : "Наименьшее"} значение выражения $a\\sin x + b\\cos x$.`, `$a\\sin x + b\\cos x$ туюнтмасынын ${word.ky} мааниси.`),
            focus: L("$a\\sin x + b\\cos x$ всегда лежит в пределах от $-\\sqrt{a^2 + b^2}$ до $\\sqrt{a^2 + b^2}$, и оба края достигаются.", "$a\\sin x + b\\cos x$ дайыма $-\\sqrt{a^2 + b^2}$ дан $\\sqrt{a^2 + b^2}$ ге чейинки чекте жатат, эки чеги тең жетишилет."),
            attention: L("Свободное слагаемое просто прибавляется; знаки коэффициентов на $\\sqrt{a^2 + b^2}$ не влияют.", "Бош кошулуучу жөн гана кошулат; коэффициенттердин белгилери $\\sqrt{a^2 + b^2}$ ге таасир этпейт."),
            solution: L(
                `$\\sqrt{${a}^2 + ${b}^2} = ${R}$, поэтому $-${R} \\le ${sa * a}\\sin x ${sb > 0 ? "+" : "-"} ${b}\\cos x \\le ${R}$. ${isMax ? "Наибольшее" : "Наименьшее"} значение $f$: $${isMax ? R : -R}${cTex} = ${answer}$.`,
                `$\\sqrt{${a}^2 + ${b}^2} = ${R}$, ошондуктан $-${R} \\le ${sa * a}\\sin x ${sb > 0 ? "+" : "-"} ${b}\\cos x \\le ${R}$. $f$ тин ${word.ky} мааниси: $${isMax ? R : -R}${cTex} = ${answer}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer }],
            mistakes: [{ values: [(isMax ? 1 : -1) * (a + b) + c], explanation: L(`$|a| + |b| = ${a + b}$ — не достигается: синус и косинус не равны $\\pm1$ одновременно. Предел — $\\sqrt{a^2 + b^2} = ${R}$.`, `$|a| + |b| = ${a + b}$ — жетишилбейт: синус менен косинус бир убакта $\\pm1$ боло албайт. Чек — $\\sqrt{a^2 + b^2} = ${R}$.`) }],
        },
    });
};

/** №19. Telescoping sum with denominators a(a + d). */
const telescoping: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const d = int(rng, 2, 5);
    const s = int(rng, 1, 3);
    const N = int(rng, 8, 40);
    const k = pick(rng, [d, d * d, 1]);
    const last = s + N * d;
    const terms = [0, 1, 2].map((i) => `\\dfrac{${k === d * d ? `${d}^2` : k}}{${s + i * d}\\cdot${s + (i + 1) * d}}`).join(" + ");
    const lastTerm = `\\dfrac{${k === d * d ? `${d}^2` : k}}{${last - d}\\cdot${last}}`;
    // Σ k/(a(a+d)) = (k/d)(1/s − 1/last)
    const num = k * (last - s), den = d * s * last;

    return task({
        taskTypeId: id, seed,
        prompt: L(`$${terms} + \\cdots + ${lastTerm} = \\ ?$`, `$${terms} + \\cdots + ${lastTerm} = \\ ?$`),
        intuition: {
            essence: L("Телескопическая сумма: каждое слагаемое раскладывается на разность, и соседние части сокращаются.", "Телескоптук сумма: ар бир кошулуучу айырмага ажырайт, жана кошуна бөлүктөр кыскарат."),
            focus: L("Если знаменатель $a(a + d)$, то $\\dfrac{1}{a(a+d)} = \\dfrac1d\\left(\\dfrac1a - \\dfrac1{a+d}\\right)$.", "Эгер бөлүм $a(a + d)$ болсо, $\\dfrac{1}{a(a+d)} = \\dfrac1d\\left(\\dfrac1a - \\dfrac1{a+d}\\right)$."),
            attention: L("После сокращения остаются только первый и последний кусочки.", "Кыскаргандан кийин биринчи жана акыркы бөлүкчөлөр гана калат."),
            solution: L(
                `Здесь $d = ${d}$: $\\dfrac{${k}}{a(a+${d})} = ${frac(k, d)}\\left(\\dfrac1a - \\dfrac1{a+${d}}\\right)$. Сумма: $${frac(k, d)}\\left(\\dfrac1{${s}} - \\dfrac1{${last}}\\right) = ${frac(num, den)}$.`,
                `Бул жерде $d = ${d}$: $\\dfrac{${k}}{a(a+${d})} = ${frac(k, d)}\\left(\\dfrac1a - \\dfrac1{a+${d}}\\right)$. Сумма: $${frac(k, d)}\\left(\\dfrac1{${s}} - \\dfrac1{${last}}\\right) = ${frac(num, den)}$.`,
            ),
        },
        answer: field(num / den),
    });
};

/** cos and sin of the angles used in №20, as r + s√k with k fixed per angle. */
const special: Record<number, { cos: [number, number]; sin: [number, number]; root: number }> = {
    60: { cos: [1 / 2, 0], sin: [0, 1 / 2], root: 3 },
    90: { cos: [0, 0], sin: [1, 0], root: 3 },
    120: { cos: [-1 / 2, 0], sin: [0, 1 / 2], root: 3 },
    135: { cos: [0, -1 / 2], sin: [0, 1 / 2], root: 2 },
    150: { cos: [0, -1 / 2], sin: [1 / 2, 0], root: 3 },
};

/** "(A√k + B)/C" for A√k + B over a common denominator. */
const surd = (rational: number, radical: number, root: number, q: number) => {
    // values are multiples of 1/(2q): scale to integers
    const den = 2 * q;
    const R = Math.round(rational * den), S = Math.round(radical * den);
    const gg = gcd(gcd(Math.abs(R), Math.abs(S)), den) || 1;
    const [r, s, c] = [R / gg, S / gg, den / gg];
    const sPart = s === 0 ? "" : `${s === 1 ? "" : s === -1 ? "-" : s}\\sqrt${root}`;
    const rPart = r === 0 ? "" : s === 0 ? `${r}` : r > 0 ? ` + ${r}` : ` - ${-r}`;
    const top = s === 0 ? `${r}` : `${sPart}${rPart}`;
    return c === 1 ? top : `\\dfrac{${top}}{${c}}`;
};

/** №20. Angles of a quadrilateral and the cosine of a difference. */
const quadAngles: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let S: number, alpha: number, beta: number, p: number, q: number, r: number, M: number;
    for (;;) {
        S = pick(rng, [60, 90, 120, 135, 150]);
        [p, r, q] = pick(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17]]);
        M = (Math.acos(p / q) * 180) / Math.PI;
        if (M >= S || S - M >= 180) continue;
        alpha = int(rng, Math.max(1, 360 - S - 179), 179);
        beta = 360 - S - alpha;
        if (beta > 0 && beta < 180) break;
    }
    const cs = special[S];
    // cos(S − M) = cos S·cos M + sin S·sin M, cos M = p/q, sin M = r/q
    const rational = (cs.cos[0] * p + cs.sin[0] * r) / q;
    const radical = (cs.cos[1] * p + cs.sin[1] * r) / q;
    const value = rational + radical * Math.sqrt(cs.root);
    const [K, Lv, Mv, N] = pick(rng, [["K", "L", "M", "N"], ["A", "B", "C", "D"], ["P", "Q", "R", "S"]]);
    const cosTex = (v: [number, number]) => surd(v[0], v[1], cs.root, 1);
    // One-decimal values (0,6) are shown as decimals, like the bank; others as fractions.
    const cosGiven = Number.isInteger((p * 10) / q) ? tex(p / q) : frac(p, q);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `В выпуклом четырёхугольнике $${K}${Lv}${Mv}${N}$ $\\angle ${N}${K}${Lv} = ${alpha}^\\circ$, $\\angle ${K}${Lv}${Mv} = ${beta}^\\circ$, $\\cos\\angle ${Lv}${Mv}${N} = ${cosGiven}$. Найдите $\\cos\\angle ${Mv}${N}${K}$.`,
            `Томпок $${K}${Lv}${Mv}${N}$ төрт бурчтугунда $\\angle ${N}${K}${Lv} = ${alpha}^\\circ$, $\\angle ${K}${Lv}${Mv} = ${beta}^\\circ$, $\\cos\\angle ${Lv}${Mv}${N} = ${cosGiven}$. $\\cos\\angle ${Mv}${N}${K}$ ны тапкыла.`,
        ),
        intuition: {
            essence: L("В четырёхугольнике сумма углов $360^\\circ$, и неизвестный угол выражается через известный.", "Төрт бурчтукта бурчтардын суммасы $360^\\circ$, жана белгисиз бурч белгилүү бурч аркылуу туюнтулат."),
            focus: L("Найди сумму двух оставшихся углов, а затем используй формулу косинуса разности.", "Калган эки бурчтун суммасын таап, андан кийин айырманын косинусунун формуласын колдон."),
            attention: L("По $\\cos$ найди $\\sin$ угла: в четырёхугольнике углы меньше $180^\\circ$, поэтому синус положителен.", "$\\cos$ боюнча бурчтун $\\sin$ ын тап: төрт бурчтукта бурчтар $180^\\circ$ тан кичине, ошондуктан синус оң."),
            solution: L(
                `$\\angle ${Mv} + \\angle ${N} = 360^\\circ - ${alpha}^\\circ - ${beta}^\\circ = ${S}^\\circ$. $\\cos ${Mv} = ${frac(p, q)}$, $\\sin ${Mv} = ${frac(r, q)}$. $\\cos ${N} = \\cos(${S}^\\circ - ${Mv}) = \\cos${S}^\\circ\\cos ${Mv} + \\sin${S}^\\circ\\sin ${Mv} = ${cosTex(cs.cos)}\\cdot${frac(p, q)} + ${cosTex(cs.sin)}\\cdot${frac(r, q)} = ${surd(rational, radical, cs.root, q)}$.`,
                `$\\angle ${Mv} + \\angle ${N} = 360^\\circ - ${alpha}^\\circ - ${beta}^\\circ = ${S}^\\circ$. $\\cos ${Mv} = ${frac(p, q)}$, $\\sin ${Mv} = ${frac(r, q)}$. $\\cos ${N} = \\cos(${S}^\\circ - ${Mv}) = \\cos${S}^\\circ\\cos ${Mv} + \\sin${S}^\\circ\\sin ${Mv} = ${cosTex(cs.cos)}\\cdot${frac(p, q)} + ${cosTex(cs.sin)}\\cdot${frac(r, q)} = ${surd(rational, radical, cs.root, q)}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L(`$\\cos\\angle ${Mv}${N}${K} =$`, `$\\cos\\angle ${Mv}${N}${K} =$`), value }],
            answerFormat: L("Можно записать точно, например $(4√3 − 3)/10$.", "Так жазса болот, мисалы $(4√3 − 3)/10$."),
            mistakes: [],
        },
    });
};

/** №21. Area of a triangle from coordinates via the cross product. */
const coordinateArea: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const p = int(rng, 2, 7), q = int(rng, 2, 7);
    const ax = int(rng, -5, 5), ay = int(rng, -5, 5);
    // AB = (p√3; p), AC = (q; q√3): angle 30°, |AB| = 2p, |AC| = 2q
    const B = `${ax === 0 ? "" : ax}${ax === 0 ? `${p}\\sqrt3` : ` + ${p}\\sqrt3`}; ${ay + p}`;
    const C = `${ax + q}; ${ay === 0 ? "" : ay}${ay === 0 ? `${q}\\sqrt3` : ` + ${q}\\sqrt3`}`;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `В прямоугольной системе координат $Oxy$ вершины треугольника $ABC$ имеют координаты $A(${ax}; ${ay})$, $B(${B})$, $C(${C})$. Найдите площадь треугольника $ABC$.`,
            `$Oxy$ тик бурчтуу координаттар системасында $ABC$ үч бурчтугунун чокуларынын координаттары $A(${ax}; ${ay})$, $B(${B})$, $C(${C})$. $ABC$ үч бурчтугунун аянтын тапкыла.`,
        ),
        intuition: {
            essence: L("Площадь треугольника по координатам вершин.", "Чокуларынын координаттары боюнча үч бурчтуктун аянты."),
            focus: L("Формула через векторы: если $\\vec{AB} = (x_1; y_1)$, $\\vec{AC} = (x_2; y_2)$, то $S = \\tfrac12|x_1y_2 - x_2y_1|$.", "Векторлор аркылуу формула: эгер $\\vec{AB} = (x_1; y_1)$, $\\vec{AC} = (x_2; y_2)$ болсо, $S = \\tfrac12|x_1y_2 - x_2y_1|$."),
            attention: L(`Аккуратно с корнями: $\\sqrt3\\cdot\\sqrt3 = 3$, поэтому $${p}\\sqrt3\\cdot${q}\\sqrt3 = ${3 * p * q}$.`, `Тамырларга кылдат бол: $\\sqrt3\\cdot\\sqrt3 = 3$, ошондуктан $${p}\\sqrt3\\cdot${q}\\sqrt3 = ${3 * p * q}$.`),
            solution: L(
                `$\\vec{AB} = (${p}\\sqrt3; ${p})$, $\\vec{AC} = (${q}; ${q}\\sqrt3)$. $x_1y_2 - x_2y_1 = ${p}\\sqrt3\\cdot${q}\\sqrt3 - ${q}\\cdot${p} = ${3 * p * q} - ${p * q} = ${2 * p * q}$. $S = ${p * q}$.`,
                `$\\vec{AB} = (${p}\\sqrt3; ${p})$, $\\vec{AC} = (${q}; ${q}\\sqrt3)$. $x_1y_2 - x_2y_1 = ${p}\\sqrt3\\cdot${q}\\sqrt3 - ${q}\\cdot${p} = ${3 * p * q} - ${p * q} = ${2 * p * q}$. $S = ${p * q}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: p * q }],
            mistakes: [{ values: [2 * p * q], explanation: L("Это модуль векторного произведения; площадь треугольника — его половина.", "Бул вектордук көбөйтүндүнүн модулу; үч бурчтуктун аянты — анын жарымы.") }],
        },
    });
};

/** №22 (day 2). A sequence defined by divisibility: count multiples of products. */
const divisibilitySequence: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [a, b, c] = pick(rng, [[5, 9, 13], [3, 7, 11], [4, 5, 9], [5, 7, 9], [3, 8, 11], [5, 8, 9], [4, 7, 9], [3, 5, 13]]);
    const N = int(rng, Math.ceil((a * b * c) / 3), a * b * c - 1);
    const [nbc, nac, nab] = [Math.floor(N / (b * c)), Math.floor(N / (a * c)), Math.floor(N / (a * b))];
    const answer = a * nbc + b * nac + c * nab;

    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Последовательность из $${N}$ чисел $(x_n)$, $n \\in \\mathbb{N}$, задана так: $x_n = ${a}$, если $n$ делится на $${b}$ и на $${c}$; $x_n = ${b}$, если $n$ делится на $${a}$ и на $${c}$; $x_n = ${c}$, если $n$ делится на $${a}$ и на $${b}$; $x_n = 0$ в остальных случаях. Найдите сумму всех членов последовательности.`,
            `$${N}$ сандан турган $(x_n)$, $n \\in \\mathbb{N}$, удаалаштыгы мындай берилген: эгер $n$ $${b}$ гө жана $${c}$ гө бөлүнсө, $x_n = ${a}$; эгер $n$ $${a}$ га жана $${c}$ гө бөлүнсө, $x_n = ${b}$; эгер $n$ $${a}$ га жана $${b}$ га бөлүнсө, $x_n = ${c}$; калган учурларда $x_n = 0$. Удаалаштыктын бардык мүчөлөрүнүн суммасын тапкыла.`,
        ),
        intuition: {
            essence: L("Подсчёт чисел, кратных двум числам одновременно.", "Бир убакта эки санга эселүү сандарды эсептөө."),
            focus: L(`«Делится на $${b}$ и на $${c}$» значит «делится на $${b * c}$» (числа взаимно простые). Количество кратных $k$ среди $1..N$ равно $\\left[\\dfrac Nk\\right]$.`, `«$${b}$ гө жана $${c}$ гө бөлүнөт» — «$${b * c}$ гө бөлүнөт» дегенди билдирет (сандар өз ара жөнөкөй). $1..N$ ичинде $k$ га эселүүлөрдүн саны $\\left[\\dfrac Nk\\right]$.`),
            attention: L(`В полном решении объясни, почему условия не пересекаются: число, делящееся сразу на $${a}$, $${b}$ и $${c}$, не меньше $${a * b * c} > ${N}$.`, `Толук чыгарылышта шарттар эмне үчүн кесилишпей турганын түшүндүр: бир эле учурда $${a}$, $${b}$ жана $${c}$ гө бөлүнгөн сан $${a * b * c} > ${N}$ дөн кичине эмес.`),
            solution: L(
                `Кратных $${b * c}$: $[${N}/${b * c}] = ${nbc}$, они дают по $${a}$. Кратных $${a * c}$: $[${N}/${a * c}] = ${nac}$, по $${b}$. Кратных $${a * b}$: $[${N}/${a * b}] = ${nab}$, по $${c}$. Пересечений нет. Сумма: $${nbc}\\cdot${a} + ${nac}\\cdot${b} + ${nab}\\cdot${c} = ${answer}$.`,
                `$${b * c}$ гө эселүүлөр: $[${N}/${b * c}] = ${nbc}$, ар бири $${a}$ дан берет. $${a * c}$ гө эселүүлөр: $[${N}/${a * c}] = ${nac}$, $${b}$ дан. $${a * b}$ га эселүүлөр: $[${N}/${a * b}] = ${nab}$, $${c}$ дан. Кесилиштер жок. Сумма: $${nbc}\\cdot${a} + ${nac}\\cdot${b} + ${nab}\\cdot${c} = ${answer}$.`,
            ),
        },
        answer: field(answer),
    });
};

/** №23 (day 2). Three equal chords: the point is the midpoint (ratio 1 : 1). */
const equalChords: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [Lp, K, M, P, S, X, Y] = pick(rng, [["L", "K", "M", "P", "S", "X", "Y"], ["A", "B", "C", "D", "E", "M", "N"], ["P", "Q", "R", "S", "T", "U", "V"]]);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Хорды $${Lp}${K}$, $${K}${M}$ и $${M}${P}$ окружности с диаметром $${K}${S}$ равны между собой. Отрезок $${Lp}${P}$ пересекает отрезок $${K}${S}$ в точке $${X}$, а отрезок $${M}${S}$ — в точке $${Y}$. В каком отношении точка $${Y}$ делит отрезок $${X}${P}$? Запишите отношение $${X}${Y} : ${Y}${P}$ одним числом.`,
            `Диаметри $${K}${S}$ болгон айлананын $${Lp}${K}$, $${K}${M}$ жана $${M}${P}$ хордалары өз ара барабар. $${Lp}${P}$ кесиндиси $${K}${S}$ кесиндисин $${X}$ чекитинде, ал эми $${M}${S}$ кесиндисин $${Y}$ чекитинде кесет. $${Y}$ чекити $${X}${P}$ кесиндисин кандай катышта бөлөт? $${X}${Y} : ${Y}${P}$ катышын бир сан менен жазгыла.`,
        ),
        intuition: {
            essence: L("Равные хорды дают равные дуги и равные вписанные углы.", "Барабар хордалар барабар жаалар жана барабар ичтен сызылган бурчтарды берет."),
            focus: L(
                `Угол, опирающийся на диаметр, прямой, поэтому $${M}${S} \\perp ${K}${M}$, а $${K}${M} \\parallel ${Lp}${P}$ (равнобокая трапеция $${Lp}${K}${M}${P}$), значит, $${M}${Y} \\perp ${X}${P}$. Затем докажи, что треугольник $${X}${M}${P}$ равнобедренный.`,
                `Диаметрге таянган бурч тик, ошондуктан $${M}${S} \\perp ${K}${M}$, ал эми $${K}${M} \\parallel ${Lp}${P}$ (тең капталдуу $${Lp}${K}${M}${P}$ трапециясы), демек, $${M}${Y} \\perp ${X}${P}$. Андан кийин $${X}${M}${P}$ үч бурчтугу тең капталдуу экенин далилде.`,
            ),
            attention: L("В равнобедренном треугольнике высота, проведённая к основанию, является медианой.", "Тең капталдуу үч бурчтукта негизге жүргүзүлгөн бийиктик медиана болот."),
            solution: L(
                `Пусть каждая из равных дуг $${Lp}${K}, ${K}${M}, ${M}${P}$ равна $\\alpha$. $\\angle ${M}${P}${X}$ опирается на дугу $2\\alpha$, то есть равен $\\alpha$; аналогично $\\angle ${M}${X}${P} = \\alpha$. Значит, $${M}${X} = ${M}${P}$, высота $${M}${Y}$ — медиана, $${X}${Y} : ${Y}${P} = 1 : 1$.`,
                `Барабар $${Lp}${K}, ${K}${M}, ${M}${P}$ жааларынын ар бири $\\alpha$ болсун. $\\angle ${M}${P}${X}$ $2\\alpha$ жаасына таянат, башкача айтканда $\\alpha$ га барабар; ушул сыяктуу $\\angle ${M}${X}${P} = \\alpha$. Демек, $${M}${X} = ${M}${P}$, $${M}${Y}$ бийиктиги — медиана, $${X}${Y} : ${Y}${P} = 1 : 1$.`,
            ),
        },
        answer: field(1, L(`$${X}${Y} : ${Y}${P} =$`, `$${X}${Y} : ${Y}${P} =$`)),
    });
};

/** №24 (day 2). x^n + 1 = ax and x^n + 1 = ax^{n−1}: roots are reciprocal. */
const reciprocalRoots: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const n = int(rng, 3, 6);
    const k = int(rng, 2, 9);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `При $a > 0$ уравнение $x^${n} + 1 = ax$ имеет ровно два положительных корня, и отношение большего к меньшему равно $${k}$. Докажите, что уравнение $x^${n} + 1 = ax^${n - 1}$ тоже имеет ровно два положительных корня с тем же отношением.`,
            `$a > 0$ болгондо $x^${n} + 1 = ax$ теңдемесинин так эки оң тамыры бар, чоңунун кичинесине катышы $${k}$ га барабар. $x^${n} + 1 = ax^${n - 1}$ теңдемесинин да ошол эле катыштагы так эки оң тамыры бар экенин далилдегиле.`,
        ),
        intuition: {
            essence: L("Два уравнения связаны заменой $x \\to \\tfrac1x$.", "Эки теңдеме $x \\to \\tfrac1x$ алмаштыруусу менен байланышкан."),
            focus: L(`Если в первом уравнении заменить $x$ на $\\tfrac1x$ и умножить на $x^${n}$, то получится второе уравнение. Значит, их корни взаимно обратны.`, `Биринчи теңдемеде $x$ ти $\\tfrac1x$ ке алмаштырып, $x^${n}$ ге көбөйтсө, экинчи теңдеме чыгат. Демек, алардын тамырлары өз ара тескери.`),
            attention: L("Скажи, что замена — взаимно однозначное соответствие между положительными числами, поэтому положительных корней у второго уравнения тоже ровно два.", "Алмаштыруу оң сандардын ортосундагы өз ара бир маанилүү дал келүү экенин айт, ошондуктан экинчи теңдеменин да так эки оң тамыры бар."),
            solution: L(
                `Пусть $x_1 < x_2$ — положительные корни $x^${n} + 1 = ax$, $\\tfrac{x_2}{x_1} = ${k}$. Для $y = \\tfrac1x$: $\\tfrac1{y^${n}} + 1 = \\tfrac{a}{y}$, умножаем на $y^${n}$: $1 + y^${n} = ay^${n - 1}$. Корни второго уравнения: $\\tfrac1{x_1} > \\tfrac1{x_2}$, отношение большего к меньшему $\\dfrac{1/x_1}{1/x_2} = \\dfrac{x_2}{x_1} = ${k}$.`,
                `$x_1 < x_2$ — $x^${n} + 1 = ax$ тин оң тамырлары, $\\tfrac{x_2}{x_1} = ${k}$ болсун. $y = \\tfrac1x$ үчүн: $\\tfrac1{y^${n}} + 1 = \\tfrac{a}{y}$, $y^${n}$ ге көбөйтөбүз: $1 + y^${n} = ay^${n - 1}$. Экинчи теңдеменин тамырлары: $\\tfrac1{x_1} > \\tfrac1{x_2}$, чоңунун кичинесине катышы $\\dfrac{1/x_1}{1/x_2} = \\dfrac{x_2}{x_1} = ${k}$.`,
            ),
        },
        answer: { kind: "proof" },
    });
};

export const y2024b: Record<string, Generator> = {
    "tsoomo-2024-d1-13": prismSections,
    "tsoomo-2024-d1-14": timeZones,
    "tsoomo-2024-d1-15": trigDomain,
    "tsoomo-2024-d1-16": areaPerimeter,
    "tsoomo-2024-d1-17": cosTimesRoot,
    "tsoomo-2024-d1-18": harmonic,
    "tsoomo-2024-d1-19": telescoping,
    "tsoomo-2024-d1-20": quadAngles,
    "tsoomo-2024-d1-21": coordinateArea,
    "tsoomo-2024-d2-01": divisibilitySequence,
    "tsoomo-2024-d2-02": equalChords,
    "tsoomo-2024-d2-03": reciprocalRoots,
};
