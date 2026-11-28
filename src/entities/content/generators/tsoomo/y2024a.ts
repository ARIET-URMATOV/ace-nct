import { createRng, int, pick, shuffle } from "../random";
import { C, field, frac, g, L, people, person, ru, task, tex } from "./common";
import { y2025b } from "./y2025b";
import type { Question } from "../../model/types";

type Generator = (taskTypeId: string) => (seed: number) => Question;

const digitSum = (n: bigint) => String(n).split("").reduce((s, d) => s + Number(d), 0);

/** №1. Products of 2s and 5s: pairs 2·5 give zeros at the end. */
const twosAndFives: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [p1, p2] = people(rng, [undefined, undefined]);
    const base = pick(rng, [4, 8] as const); // 4 = 2², 8 = 2³
    const power = base === 4 ? 2 : 3;
    let a: number, b: number;
    do {
        a = int(rng, 8, 30);
        b = int(rng, 10, 60);
    } while (Math.abs(power * a - b) > 6 || power * a === b);
    const twos = power * a;
    const zeros = Math.min(twos, b);
    const rest = twos > b ? BigInt(2) ** BigInt(twos - b) : BigInt(5) ** BigInt(b - twos);
    const restTex = twos > b ? `2^{${twos - b}}` : `5^{${b - twos}}`;
    const sum = digitSum(rest);
    const baseWord = base === 4
        ? L(ru(a, ["четвёрку", "четвёрки", "четвёрок"]), "төрттү")
        : L(ru(a, ["восьмёрку", "восьмёрки", "восьмёрок"]), "сегизди");

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `${p1.ru} ${g(p1, "перемножил", "перемножила")} $${a}$ ${baseWord.ru}, а ${p2.ru} — $${b}$ ${ru(b, ["пятёрку", "пятёрки", "пятёрок"])}. Если они перемножат свои произведения, чему будет равна сумма цифр результата?`,
            `${p1.ky} $${a}$ ${baseWord.ky} өз ара көбөйттү, ал эми ${p2.ky} — $${b}$ бешти. Эгер алар өз көбөйтүндүлөрүн көбөйтүшсө, натыйжанын цифраларынын суммасы эмнеге барабар болот?`,
        ),
        intuition: {
            essence: L("Большое произведение, в котором нужно найти пары $2\\cdot5 = 10$.", "Чоң көбөйтүндү, анда $2\\cdot5 = 10$ жуптарын табуу керек."),
            focus: L(
                "Разложи всё на двойки и пятёрки. Каждая пара $2\\cdot5$ даёт ноль в конце, а оставшиеся множители и определяют сумму цифр.",
                "Баарын экилерге жана бештерге ажырат. Ар бир $2\\cdot5$ жубу аягында нөл берет, ал эми калган көбөйтүүчүлөр цифралардын суммасын аныктайт.",
            ),
            attention: L(`$${base} = 2^${power}$, поэтому $${a}$ ${base === 4 ? ru(a, ["четвёрка", "четвёрки", "четвёрок"]) : ru(a, ["восьмёрка", "восьмёрки", "восьмёрок"])} — это $${twos}$ ${ru(twos, ["двойка", "двойки", "двоек"])}.`, `$${base} = 2^${power}$, ошондуктан $${a}$ ${baseWord.ky} — бул $${twos}$ эки.`),
            solution: L(
                `$${base}^{${a}}\\cdot5^{${b}} = 2^{${twos}}\\cdot5^{${b}} = ${restTex}\\cdot10^{${zeros}}$. $${restTex} = ${rest}$, после него идут $${zeros}$ ${ru(zeros, ["ноль", "нуля", "нулей"])}. Сумма цифр $${sum}$.`,
                `$${base}^{${a}}\\cdot5^{${b}} = 2^{${twos}}\\cdot5^{${b}} = ${restTex}\\cdot10^{${zeros}}$. $${restTex} = ${rest}$, андан кийин $${zeros}$ нөл келет. Цифралардын суммасы $${sum}$.`,
            ),
        },
        answer: field(sum),
    });
};

/** №2. Ratios given: a homogeneous fraction does not depend on c. */
const homogeneousFraction: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let u: number, v: number, k1: number, k2: number, numValue: number, denValue: number;
    for (;;) {
        u = pick(rng, [-3, -2, 2, 3, 4]);
        v = pick(rng, [-3, -2, 2, 3]);
        k1 = int(rng, 1, 3);
        k2 = int(rng, 1, 3);
        // c = 1: b = v, a = u·v
        const [a, b, c] = [u * v, v, 1];
        numValue = a * a + k1 * a * c - k2 * b * b;
        denValue = c * c - b * c + a * b;
        if (denValue !== 0 && numValue !== 0) break;
    }
    const term = (k: number, s: string) => (k === 1 ? s : `${k}${s}`);
    const numeratorTex = `a^2 + ${term(k1, "ac")} - ${term(k2, "b^2")}`;
    const b = v, a = u * v;
    const sign = (n: number) => (n < 0 ? `- ${Math.abs(n)}` : `+ ${n}`);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Если $\\dfrac{a}{b} = ${u}$, $\\dfrac{b}{c} = ${v}$, то $\\dfrac{${numeratorTex}}{c^2 - bc + ab} = \\ ?$`,
            `Эгер $\\dfrac{a}{b} = ${u}$, $\\dfrac{b}{c} = ${v}$ болсо, $\\dfrac{${numeratorTex}}{c^2 - bc + ab} = \\ ?$`,
        ),
        intuition: {
            essence: L("Даны отношения, а значит, все переменные выражаются через одну.", "Катыштар берилген, демек, бардык өзгөрмөлөр бирөө аркылуу туюнтулат."),
            focus: L("Вырази $a$ и $b$ через $c$. Дробь однородная (все слагаемые второй степени), поэтому $c^2$ сократится.", "$a$ менен $b$ ни $c$ аркылуу туюнт. Бөлчөк бир тектүү (бардык кошулуучулар экинчи даражада), ошондуктан $c^2$ кыскарат."),
            attention: L(`Аккуратно со знаками: $b = ${v}c$, $a = ${u}b = ${a}c$.`, `Белгилерге кылдат бол: $b = ${v}c$, $a = ${u}b = ${a}c$.`),
            solution: L(
                `Числитель: $${a * a}c^2 ${sign(k1 * a)}c^2 - ${k2 * b * b}c^2 = ${numValue}c^2$. Знаменатель: $c^2 ${sign(-b)}c^2 ${sign(a * b)}c^2 = ${denValue}c^2$. Ответ $${frac(numValue, denValue)}$.`,
                `Алымы: $${a * a}c^2 ${sign(k1 * a)}c^2 - ${k2 * b * b}c^2 = ${numValue}c^2$. Бөлүмү: $c^2 ${sign(-b)}c^2 ${sign(a * b)}c^2 = ${denValue}c^2$. Жообу $${frac(numValue, denValue)}$.`,
            ),
        },
        answer: field(numValue / denValue),
    });
};

/** Largest number divisible by 6 after crossing out two digits (brute force over all pairs). */
export const bestAfterRemoval = (digits: string) => {
    let best: { value: number; removed: [number, number] } | null = null;
    for (let i = 0; i < digits.length; i++) for (let j = i + 1; j < digits.length; j++) {
        const rest = digits.slice(0, i) + digits.slice(i + 1, j) + digits.slice(j + 1);
        const value = Number(rest);
        if (value % 6 === 0 && (!best || value > best.value)) best = { value, removed: [i, j] };
    }
    return best;
};

/** №3. Divisibility by 6 and the largest number after crossing out two digits. */
const crossOutForSix: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let digits: string, best: ReturnType<typeof bestAfterRemoval>;
    // A repeated three-digit block with at least one even digit, so an answer exists.
    do {
        const block = shuffle(rng, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 3).join("");
        digits = block.repeat(3);
        best = /[2468]/.test(block) ? bestAfterRemoval(digits) : null;
    } while (!best);
    const sum = digits.split("").reduce((s, d) => s + Number(d), 0);
    const removedDigits = best.removed.map((i) => digits[i]);
    const removedSum = Number(removedDigits[0]) + Number(removedDigits[1]);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `В числе $${digits}$ нужно вычеркнуть две цифры так, чтобы получилось наибольшее возможное число, делящееся на $6$. Какое это число?`,
            `$${digits}$ санынан эки цифраны $6$ га бөлүнгөн эң чоң сан калгандай кылып өчүрүү керек. Бул кандай сан?`,
        ),
        intuition: {
            essence: L("Признак делимости на $6$: число чётное и сумма его цифр делится на $3$.", "$6$ га бөлүнүүнүн белгиси: сан жуп жана анын цифраларынын суммасы $3$ кө бөлүнөт."),
            focus: L(
                "Сначала обеспечь чётность (последняя цифра должна быть чётной), потом подбери вторую вычёркиваемую цифру для делимости на $3$, и наконец выбери из вариантов наибольшее число.",
                "Адегенде жуп болушун камсызда (акыркы цифра жуп болушу керек), андан кийин $3$ кө бөлүнүшү үчүн экинчи өчүрүлүүчү цифраны танда, акырында варианттардын ичинен эң чоңун танда.",
            ),
            attention: L("Чтобы число было больше, вычёркивай цифру так, чтобы на её место встала цифра побольше: выгоднее убирать цифру, за которой идёт большая.", "Сан чоңураак болушу үчүн, ордуна чоңураак цифра келгидей кылып өчүр: артынан чоңураак цифра келген цифраны алып салуу пайдалуу."),
            solution: L(
                `Сумма цифр числа $${digits}$ равна $${sum}$. Вычеркнуть нужно цифры $${removedDigits[0]}$ и $${removedDigits[1]}$ (позиции ${best.removed[0] + 1} и ${best.removed[1] + 1}): остаётся число, оканчивающееся чётной цифрой, с суммой цифр $${sum - removedSum}$, которая делится на $3$. Среди всех подходящих вариантов наибольший: $${best.value}$.`,
                `$${digits}$ санынын цифраларынын суммасы $${sum}$. $${removedDigits[0]}$ жана $${removedDigits[1]}$ цифраларын (${best.removed[0] + 1}- жана ${best.removed[1] + 1}-орундар) өчүрүү керек: жуп цифра менен бүткөн, цифраларынын суммасы $${sum - removedSum}$ болгон сан калат, ал $3$ кө бөлүнөт. Бардык ылайыктуу варианттардын эң чоңу: $${best.value}$.`,
            ),
        },
        answer: field(best.value),
    });
};

/** №4. x^2y^3 = A, x^3y^2 = B: multiply and divide the equations. */
const powerSystem: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [x, y] = shuffle(rng, [1, 2, 3, 4, 5]).slice(0, 2);
    const A = x ** 2 * y ** 3;
    const B = x ** 3 * y ** 2;
    const product = x * y;
    return task({
        taskTypeId: id, seed,
        prompt: L(`Если $x^2y^3 = ${A}$, $x^3y^2 = ${B}$, то $x + y = \\ ?$`, `Эгер $x^2y^3 = ${A}$, $x^3y^2 = ${B}$ болсо, $x + y = \\ ?$`),
        intuition: {
            essence: L("Система, где уравнения удобно перемножать и делить.", "Теңдемелерди көбөйтүү жана бөлүү ыңгайлуу болгон система."),
            focus: L("При умножении получается $(xy)^5$, при делении $\\dfrac{x}{y}$. Из двух простых уравнений находятся $x$ и $y$.", "Көбөйткөндө $(xy)^5$, бөлгөндө $\\dfrac{x}{y}$ чыгат. Эки жөнөкөй теңдемеден $x$ жана $y$ табылат."),
            attention: L("Корни чётной степени дают «лишние» решения со знаком минус — проверяй подстановкой.", "Жуп даражадагы тамырлар минус белгиси менен «ашыкча» чыгарылыштарды берет — коюп текшер."),
            solution: L(
                `Перемножаем: $x^5y^5 = ${A * B}$, $xy = ${product}$. Делим второе на первое: $\\dfrac{x}{y} = ${frac(B, A)}$, $y = ${frac(y, x)}x$. Тогда $${frac(y, x)}x^2 = ${product}$, $x^2 = ${x * x}$, $x = \\pm${x}$. При $x = -${x}$ получаем $y = -${y}$, и $x^2y^3 = -${A} \\ne ${A}$. Остаётся $x = ${x}$, $y = ${y}$, $x + y = ${x + y}$.`,
                `Көбөйтөбүз: $x^5y^5 = ${A * B}$, $xy = ${product}$. Экинчисин биринчисине бөлөбүз: $\\dfrac{x}{y} = ${frac(B, A)}$, $y = ${frac(y, x)}x$. Анда $${frac(y, x)}x^2 = ${product}$, $x^2 = ${x * x}$, $x = \\pm${x}$. $x = -${x}$ болгондо $y = -${y}$, жана $x^2y^3 = -${A} \\ne ${A}$. $x = ${x}$, $y = ${y}$ калат, $x + y = ${x + y}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L("$x + y =$", "$x + y =$"), value: x + y }],
            mistakes: [{ values: [-(x + y)], explanation: L("Пара с отрицательными $x$ и $y$ не подходит: подставьте её в первое уравнение.", "Терс $x$ жана $y$ жубу туура келбейт: аны биринчи теңдемеге коюп көргүлө.") }],
        },
    });
};

/** №5. Drying: only water evaporates, the dry matter stays. */
const drying: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let w1: number, w2: number, M: number, fresh: number;
    do {
        w1 = pick(rng, [70, 75, 80, 85, 90]);
        w2 = pick(rng, [10, 12, 15, 20]);
        M = int(rng, 4, 40);
        fresh = (M * (100 - w2)) / (100 - w1);
    } while (!Number.isInteger(fresh * 10));
    const [product, dried] = pick(rng, [
        [L("Свежие яблоки", "Жаңы алмалар"), L("сушёных яблок", "кургатылган алма")],
        [L("Свежие грибы", "Жаңы козу карындар"), L("сушёных грибов", "кургатылган козу карын")],
        [L("Свежие абрикосы", "Жаңы өрүктөр"), L("кураги", "кургатылган өрүк")],
    ]);
    const dry = (M * (100 - w2)) / 100;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `${product.ru} на $${w1}\\%$ состоят из воды. Сколько килограммов свежего продукта нужно, чтобы получить $${M}$ кг ${dried.ru}, содержащих $${w2}\\%$ воды?`,
            `${product.ky} $${w1}\\%$ суудан турат. Курамында $${w2}\\%$ суу бар $${M}$ кг ${dried.ky} алуу үчүн канча килограмм жаңы продукт керек?`,
        ),
        intuition: {
            essence: L("При сушке испаряется только вода, сухое вещество не меняется.", "Кургатканда суу гана бууланат, кургак зат өзгөрбөйт."),
            focus: L("Составляй уравнение по сухому веществу: его масса до сушки и после одинакова.", "Теңдемени кургак зат боюнча түз: анын массасы кургатууга чейин жана кийин бирдей."),
            attention: L(`Если продукт содержит $${w2}\\%$ воды, сухого в нём $${100 - w2}\\%$, а не $${w2}\\%$.`, `Эгер продуктта $${w2}\\%$ суу болсо, кургак зат $${100 - w2}\\%$, $${w2}\\%$ эмес.`),
            solution: L(
                `В $${M}$ кг высушенного продукта сухого вещества $${100 - w2}\\%$: $${tex((100 - w2) / 100)}\\cdot${M} = ${tex(dry)}$ кг. В свежем продукте сухого $${100 - w1}\\%$: $${tex((100 - w1) / 100)}x = ${tex(dry)}$, $x = ${tex(fresh)}$ кг.`,
                `$${M}$ кг кургатылган продуктта кургак зат $${100 - w2}\\%$: $${tex((100 - w2) / 100)}\\cdot${M} = ${tex(dry)}$ кг. Жаңы продуктта кургак зат $${100 - w1}\\%$: $${tex((100 - w1) / 100)}x = ${tex(dry)}$, $x = ${tex(fresh)}$ кг.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: fresh, suffix: L("кг", "кг") }],
            mistakes: [{ values: [(M * w2) / (100 - w1)], explanation: L(`Взята доля воды вместо сухого вещества: сухого в высушенном продукте $${100 - w2}\\%$.`, `Кургак заттын ордуна суунун үлүшү алынган: кургатылган продуктта кургак зат $${100 - w2}\\%$.`) }],
        },
    });
};

/** №6. Cut square: medium side = 1.5 small side, white = 8.5 s², shaded = 7.5 s². */
const cutSquare: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const s2 = int(rng, 2, 12); // s²
    const white = (17 * s2) / 2;
    const shaded = (15 * s2) / 2;
    const askShaded = rng() < 0.6;
    const [given, wanted] = askShaded ? [white, shaded] : [shaded, white];

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Большой квадрат разрезан на $11$ меньших квадратов, как на рисунке. Суммарная площадь всех ${askShaded ? "белых" : "заштрихованных"} квадратов равна $${tex(given)}$. Чему равна суммарная площадь всех ${askShaded ? "заштрихованных" : "белых"} квадратов?`,
            `Чоң квадрат сүрөттөгүдөй $11$ кичине квадратка бөлүнгөн. Бардык ${askShaded ? "ак" : "штрихтелген"} квадраттардын жалпы аянты $${tex(given)}$. Бардык ${askShaded ? "штрихтелген" : "ак"} квадраттардын жалпы аянты эмнеге барабар?`,
        ),
        figure: L(
            "Верхний ряд: средний белый, средний заштрихованный, маленький белый. Средний ряд: средний заштрихованный, средний белый; справа от верхних двух рядов столбец из 3 маленьких квадратов (белый, заштрихованный, белый). Нижний ряд: 4 маленьких квадрата (белый, заштрихованный, белый, заштрихованный). Итого 4 средних и 7 маленьких квадратов.",
            "Үстүңкү катар: орто ак, орто штрихтелген, кичине ак. Ортоңку катар: орто штрихтелген, орто ак; үстүңкү эки катардын оң жагында 3 кичине квадраттан турган мамыча (ак, штрихтелген, ак). Ылдыйкы катар: 4 кичине квадрат (ак, штрихтелген, ак, штрихтелген). Бардыгы 4 орто жана 7 кичине квадрат.",
        ),
        intuition: {
            essence: L("Задача на разрезание: размеры квадратов связаны через стороны большого квадрата.", "Кесүүгө маселе: квадраттардын өлчөмдөрү чоң квадраттын жактары аркылуу байланышкан."),
            focus: L("Обозначь сторону маленького квадрата $s$ и найди сторону среднего, сравнив две полосы, которые занимают всю ширину большого квадрата.", "Кичине квадраттын жагын $s$ деп белгилеп, чоң квадраттын бүт туурасын ээлеген эки тилкени салыштырып, орто квадраттын жагын тап."),
            attention: L("Аккуратно посчитай по рисунку, сколько квадратов каждого размера белые и сколько заштрихованные.", "Сүрөт боюнча ар бир өлчөмдөгү канча квадрат ак жана канчасы штрихтелген экенин кылдат санап чык."),
            solution: L(
                `Нижний ряд — $4$ маленьких квадрата, верхние ряды — $2$ средних и $1$ маленький: $4s = 2m + s$, откуда $m = 1{,}5s$. Белые: $2$ средних и $4$ маленьких: $8{,}5s^2$. Заштрихованные: $2$ средних и $3$ маленьких: $7{,}5s^2$. Из условия $s^2 = ${s2}$, искомая площадь $${tex(wanted)}$.`,
                `Ылдыйкы катар — $4$ кичине квадрат, үстүңкү катарлар — $2$ орто жана $1$ кичине: $4s = 2m + s$, мындан $m = 1{,}5s$. Актар: $2$ орто жана $4$ кичине: $8{,}5s^2$. Штрихтелгендер: $2$ орто жана $3$ кичине: $7{,}5s^2$. Шарттан $s^2 = ${s2}$, изделүүчү аянт $${tex(wanted)}$.`,
            ),
        },
        answer: field(wanted),
    });
};

/** №7. Peeling with losses: half a pot of peeled food needs more than half the time. */
const peeling: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let T: number, loss: number, answer: number;
    do {
        loss = pick(rng, [10, 20, 25, 40]);
        T = int(rng, 3, 24) * 5;
        answer = (T * 50) / (100 - loss);
    } while (!Number.isInteger(answer) || answer > T);
    const cook = person(rng);
    const veg = pick(rng, [L("моркови", "сабиз"), L("картофеля", "картөшкө"), L("свёклы", "кызылча")]);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Повар ${cook.ru} чистит полную кастрюлю ${veg.ru} ровно за $${T}$ минут, при этом $${loss}\\%$ уходит в очистки. За какое время у ${g(cook, "него", "неё")} наберётся пол-кастрюли очищенной ${veg.ru}?`,
            `Ашпозчу ${cook.ky} толук казан ${veg.ky} так $${T}$ мүнөттө тазалайт, мында $${loss}\\%$ кабыгы менен кетет. Жарым казан тазаланган ${veg.ky} канча убакытта чогулат?`,
        ),
        intuition: {
            essence: L("Работа с потерями: часть материала уходит в отходы.", "Жоготуулары бар жумуш: материалдын бир бөлүгү калдыкка кетет."),
            focus: L("Спроси себя: «половина чего?» Пол-кастрюли очищенных овощей — это больше, чем пол-кастрюли неочищенных.", "Өзүңдөн сура: «эмненин жарымы?» Жарым казан тазаланган жашылча — жарым казан тазаланбаганынан көп."),
            attention: L("Работа идёт равномерно, значит, количество очищенного растёт пропорционально времени.", "Жумуш бир калыпта жүрөт, демек, тазаланганы убакытка пропорциялуу өсөт."),
            solution: L(
                `За $${T}$ минут из полной кастрюли получается $${tex((100 - loss) / 100)}$ кастрюли очищенного. Чтобы получить $0{,}5$, нужно $\\dfrac{0{,}5}{${tex((100 - loss) / 100)}} = ${frac(50, 100 - loss)}$ всего времени: $${frac(50, 100 - loss)}\\cdot${T} = ${answer}$ минут.`,
                `$${T}$ мүнөттө толук казандан $${tex((100 - loss) / 100)}$ казан тазаланганы чыгат. $0{,}5$ алуу үчүн бүт убакыттын $\\dfrac{0{,}5}{${tex((100 - loss) / 100)}} = ${frac(50, 100 - loss)}$ бөлүгү керек: $${frac(50, 100 - loss)}\\cdot${T} = ${answer}$ мүнөт.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer, suffix: L("мин", "мүнөт") }],
            mistakes: [{ values: [T / 2], explanation: L("Половина времени даёт пол-кастрюли неочищенных овощей, а очищенных из неё получится меньше.", "Убакыттын жарымы жарым казан тазаланбаган жашылча берет, андан тазаланганы азыраак чыгат.") }],
        },
    });
};

/** №8. Probability of an even (or odd) sum of two different numbers. */
const parityProbability: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const n = int(rng, 5, 12);
    const even = rng() < 0.6;
    const odds = Math.ceil(n / 2), evens = Math.floor(n / 2);
    const total = C(n, 2);
    const favourable = even ? C(odds, 2) + C(evens, 2) : odds * evens;
    const kid = person(rng);
    const set = Array.from({ length: n }, (_, i) => i + 1).join("; ");

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `${kid.ru} наугад выбирает два различных числа из множества $\\{${set}\\}$. Какова вероятность того, что сумма выбранных чисел ${even ? "чётна" : "нечётна"}?`,
            `${kid.ky} $\\{${set}\\}$ көптүгүнөн кокусунан эки башка санды тандайт. Тандалган сандардын суммасы ${even ? "жуп" : "так"} болуунун ыктымалдуулугу кандай?`,
        ),
        intuition: {
            essence: L("Классическая вероятность: благоприятные исходы делить на все исходы.", "Классикалык ыктымалдуулук: ыңгайлуу натыйжаларды бардык натыйжаларга бөлүү."),
            focus: L(
                even ? "Сумма двух чисел чётна, только если они одной чётности: оба нечётные или оба чётные." : "Сумма двух чисел нечётна, только если одно чётное, а другое нечётное.",
                even ? "Эки сандын суммасы алар бирдей жуптукта болгондо гана жуп: экөө тең так же экөө тең жуп." : "Эки сандын суммасы бирөө жуп, экинчиси так болгондо гана так.",
            ),
            attention: L("Числа выбираются различные и без учёта порядка, поэтому считаем сочетания.", "Сандар ар башка жана тартибин эске албай тандалат, ошондуктан айкалыштарды эсептейбиз."),
            solution: L(
                `Всего пар $C_{${n}}^2 = ${total}$. Нечётных чисел $${odds}$, чётных $${evens}$. ${even ? `Пар из двух нечётных: $C_{${odds}}^2 = ${C(odds, 2)}$, из двух чётных: $C_{${evens}}^2 = ${C(evens, 2)}$.` : `Пар «чётное + нечётное»: $${odds}\\cdot${evens} = ${odds * evens}$.`} Вероятность $\\dfrac{${favourable}}{${total}} = ${frac(favourable, total)}$.`,
                `Бардык жуптар $C_{${n}}^2 = ${total}$. Так сандар $${odds}$, жуп сандар $${evens}$. ${even ? `Эки так сандан жуптар: $C_{${odds}}^2 = ${C(odds, 2)}$, эки жуптан: $C_{${evens}}^2 = ${C(evens, 2)}$.` : `«Жуп + так» жуптары: $${odds}\\cdot${evens} = ${odds * evens}$.`} Ыктымалдуулук $\\dfrac{${favourable}}{${total}} = ${frac(favourable, total)}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: favourable / total }],
            mistakes: [{ values: [(total - favourable) / total], explanation: L(`Это вероятность ${even ? "нечётной" : "чётной"} суммы.`, `Бул ${even ? "так" : "жуп"} суммасынын ыктымалдуулугу.`) }],
        },
    });
};

/** №9. Two pumps, one k times faster: only the time difference is known. */
const pumps: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let k: number, each: number, D: number, slow: number, t: number;
    do {
        k = pick(rng, [2, 3, 4]);
        each = int(rng, 2, 6);
        D = pick(rng, [1, 2, 3, 4, 6]);
        t = D / (each * (k - 1)); // hours per tank for the fast pump
        slow = each * k * t;
    } while (!Number.isInteger(slow * 4));
    const word = ["", "", "в $2$ раза", "в $3$ раза", "в $4$ раза"][k];

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `На стройке $${2 * each}$ ${ru(2 * each, ["одинаковая цистерна", "одинаковые цистерны", "одинаковых цистерн"])} и $2$ разных насоса. Первый насос наполняет цистерну ${word} быстрее второго. Два рабочих одновременно начали наполнять по $${each}$ ${ru(each, ["цистерне", "цистерны", "цистерн"])} каждый без перерыва. Первый рабочий закончил на $${D}$ ${ru(D, ["час", "часа", "часов"])} раньше. За какое время второй рабочий наполнил свои $${each}$ ${ru(each, ["цистерну", "цистерны", "цистерн"])}?`,
            `Курулушта $${2 * each}$ бирдей цистерна жана $2$ башка насос бар. Биринчи насос цистернаны экинчисинен ${word.replace("в ", "").replace("раза", "эсе")} тез толтурат. Эки жумушчу бир убакта тыныгуусуз ар бири $${each}$ цистернадан толтура башташты. Биринчи жумушчу $${D}$ саат эрте бүттү. Экинчи жумушчу өзүнүн $${each}$ цистернасын канча убакытта толтурду?`,
        ),
        intuition: {
            essence: L("Задача на работу, где известна только разница во времени.", "Убакыттагы айырма гана белгилүү болгон жумушка маселе."),
            focus: L(`«${word.replace(/\$/g, "")} быстрее» значит, что времени нужно в $${k}$ раза меньше: быстрому насосу $t$, медленному $${k}t$ на одну цистерну.`, `«${k} эсе тез» убакыт $${k}$ эсе аз керек дегенди билдирет: тез насоско бир цистернага $t$, жайына $${k}t$.`),
            attention: L("Раньше закончил тот, у кого быстрый насос. Спрашивают время второго, медленного.", "Тез насосу барысы эрте бүттү. Экинчисинин, жайыныкынын убактысы суралат."),
            solution: L(
                `Первый рабочий: $${each}t$, второй: $${each}\\cdot${k}t = ${each * k}t$. Разница: $${each * k}t - ${each}t = ${each * (k - 1)}t = ${D}$, значит, $t = ${frac(D, each * (k - 1))}$ ч. Второй рабочий потратил $${each * k}t = ${tex(slow)}$ ч.`,
                `Биринчи жумушчу: $${each}t$, экинчиси: $${each}\\cdot${k}t = ${each * k}t$. Айырма: $${each * k}t - ${each}t = ${each * (k - 1)}t = ${D}$, демек, $t = ${frac(D, each * (k - 1))}$ саат. Экинчи жумушчу $${each * k}t = ${tex(slow)}$ саат сарптады.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: slow, suffix: L("ч", "саат") }],
            mistakes: [{ values: [slow - D], explanation: L("Это время первого рабочего, с быстрым насосом.", "Бул тез насосу бар биринчи жумушчунун убактысы.") }],
        },
    });
};

/** №10. Square with two vertices on a circle and two on a tangent: d = 5a/4. */
const squareAndCircle: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const a = int(rng, 2, 12) * 4;
    const r = (5 * a) / 8;
    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Две вершины квадрата со стороной $${a}$ лежат на окружности, а две другие — на касательной к этой окружности. Найдите длину диаметра окружности.`,
            `Жагы $${a}$ болгон квадраттын эки чокусу айланада, калган экөө ушул айланага жаныма түз сызыкта жатат. Айлананын диаметринин узундугун тапкыла.`,
        ),
        intuition: {
            essence: L("Окружность, касательная и квадрат: всё сводится к теореме Пифагора.", "Айлана, жаныма жана квадрат: баары Пифагор теоремасына келет."),
            focus: L("Положи квадрат на касательную. Центр окружности лежит на перпендикуляре к касательной, проходящем через середину квадрата, на высоте $r$.", "Квадратты жанымага кой. Айлананын борбору жанымага перпендикуляр, квадраттын ортосу аркылуу өткөн түз сызыкта, $r$ бийиктикте жатат."),
            attention: L("Расстояние от центра до вершины на окружности равно $r$.", "Борбордон айланадагы чокуга чейинки аралык $r$ ге барабар."),
            solution: L(
                `Касательная — ось $Ox$, касание в $(0;0)$, центр $(0;r)$. Верхние вершины квадрата $(\\pm${a / 2};${a})$ лежат на окружности: $${(a / 2) ** 2} + (${a} - r)^2 = r^2$, $${(a / 2) ** 2 + a * a} - ${2 * a}r = 0$, $r = ${tex(r)}$. Диаметр $${tex(2 * r)}$.`,
                `Жаныма — $Ox$ огу, жаныю $(0;0)$ дө, борбор $(0;r)$. Квадраттын үстүңкү чокулары $(\\pm${a / 2};${a})$ айланада жатат: $${(a / 2) ** 2} + (${a} - r)^2 = r^2$, $${(a / 2) ** 2 + a * a} - ${2 * a}r = 0$, $r = ${tex(r)}$. Диаметр $${tex(2 * r)}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: 2 * r }],
            mistakes: [{ values: [r], explanation: L("Это радиус. Спрашивают диаметр.", "Бул радиус. Диаметр суралат.") }],
        },
    });
};

/** №11. Domain with two absolute values: compare distances to two points. */
const absDomain: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const p = int(rng, 1, 9);
    const q = int(rng, 1, 12);
    const flip = rng() < 0.4; // |x − q| − |x + p| ≥ 0: x is closer to q
    const mid = (q - p) / 2;
    // `|| 0` turns −0 (Math.ceil(−0.5)) into 0.
    const answer = (flip ? Math.floor(mid) : Math.ceil(mid)) || 0;
    const expr = flip ? `|x - ${q}| - |x + ${p}|` : `|x + ${p}| - |x - ${q}|`;
    const word = flip ? L("наибольшее", "эң чоң") : L("наименьшее", "эң кичине");

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Найдите ${word.ru} целое число из области определения функции $f(x) = \\sqrt{${expr}}$.`,
            `$f(x) = \\sqrt{${expr}}$ функциясынын аныкталуу областынан ${word.ky} бүтүн санды тапкыла.`,
        ),
        intuition: {
            essence: L("Область определения: подкоренное выражение неотрицательно.", "Аныкталуу областы: тамыр астындагы туюнтма терс эмес."),
            focus: L(
                `$${flip ? `|x - ${q}| \\ge |x + ${p}|` : `|x + ${p}| \\ge |x - ${q}|`}$ значит, что $x$ находится не ближе к $${flip ? q : -p}$, чем к $${flip ? -p : q}$, то есть ${flip ? "левее" : "правее"} середины отрезка $[${-p};${q}]$.`,
                `$${flip ? `|x - ${q}| \\ge |x + ${p}|` : `|x + ${p}| \\ge |x - ${q}|`}$ — $x$ тин $${flip ? q : -p}$ ге $${flip ? -p : q}$ гө караганда жакын эмес экенин, башкача айтканда $[${-p};${q}]$ кесиндисинин ортосунан ${flip ? "солдо" : "оңдо"} экенин билдирет.`,
            ),
            attention: L("Можно и возвести в квадрат, но геометрический смысл модуля быстрее.", "Квадратка көтөрсө да болот, бирок модулдун геометриялык мааниси тезирээк."),
            solution: L(
                `Середина отрезка от $${-p}$ до $${q}$: $\\dfrac{${-p} + ${q}}{2} = ${tex(mid)}$. Условие: $x ${flip ? "\\le" : "\\ge"} ${tex(mid)}$. ${word.ru.charAt(0).toUpperCase() + word.ru.slice(1)} целое $${answer}$.`,
                `$${-p}$ дөн $${q}$ гө чейинки кесиндинин ортосу: $\\dfrac{${-p} + ${q}}{2} = ${tex(mid)}$. Шарт: $x ${flip ? "\\le" : "\\ge"} ${tex(mid)}$. ${word.ky.charAt(0).toUpperCase() + word.ky.slice(1)} бүтүн $${answer}$.`,
            ),
        },
        answer: field(answer),
    });
};

export const y2024a: Record<string, Generator> = {
    "tsoomo-2024-d1-01": twosAndFives,
    "tsoomo-2024-d1-02": homogeneousFraction,
    "tsoomo-2024-d1-03": crossOutForSix,
    "tsoomo-2024-d1-04": powerSystem,
    "tsoomo-2024-d1-05": drying,
    "tsoomo-2024-d1-06": cutSquare,
    "tsoomo-2024-d1-07": peeling,
    "tsoomo-2024-d1-08": parityProbability,
    "tsoomo-2024-d1-09": pumps,
    "tsoomo-2024-d1-10": squareAndCircle,
    "tsoomo-2024-d1-11": absDomain,
    // №12 is the same task type as 2025–2026 №13: the digit at a place in the natural series.
    "tsoomo-2024-d1-12": y2025b["tsoomo-2025-d1-13"],
};
