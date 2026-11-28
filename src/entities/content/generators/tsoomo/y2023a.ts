import { createRng, int, pick } from "../random";
import { field, frac, gcd, gen, L, people, task, tex, time } from "./common";
import type { Question } from "../../model/types";

type Generator = (taskTypeId: string) => (seed: number) => Question;

const lcm = (a: number, b: number) => (a * b) / gcd(a, b);

/** №1. The missing condition is that counts are whole numbers. */
const hiddenIntegrality: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let t: number, p: number, m: number;
    do {
        t = int(rng, 1, 4); // blue = t · red
        p = pick(rng, [4, 8, 12, 15, 16, 20, 24, 35, 36]);
        m = lcm(t + 1, 100 / gcd(p, 100));
    } while (m > 200 || m < 20);
    const limit = m + int(rng, 1, m - 1);
    const total = m;
    const good = (total * (100 - p)) / 100;
    // Kyrgyz genitive is stored: it follows vowel harmony.
    const [what, kyGenitive] = pick(rng, [[L("ручек", "калем"), "калемдердин"], [L("карандашей", "карандаш"), "карандаштардын"]] as const);
    const timesRu = ["", "столько же, сколько", "вдвое больше, чем", "втрое больше, чем", "вчетверо больше, чем"][t];
    const timesKy = ["", "бирдей", "эки эсе көп", "үч эсе көп", "төрт эсе көп"][t];

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `В коробке меньше $${limit}$ ${what.ru}, синих ${timesRu} красных. При проверке оказалось, что $${p}\\%$ ${what.ru} бракованные. Сколько ${what.ru} исправны?`,
            `Кутуда $${limit}$ дөн аз ${what.ky} бар, көктөрү кызылдарынан ${timesKy}. Текшергенде ${kyGenitive} $${p}\\%$ ы жараксыз болуп чыкты. Канча ${what.ky} жарактуу?`,
        ),
        intuition: {
            essence: L("Недостающее условие спрятано в том, что количество предметов — целое число.", "Жетишпеген шарт буюмдардын саны бүтүн сан экендигинде жашырылган."),
            focus: L(
                `Процент от количества должен быть целым числом. $${p}\\% = ${frac(p, 100)}$, поэтому общее количество кратно $${100 / gcd(p, 100)}$.`,
                `Сандан алынган пайыз бүтүн сан болушу керек. $${p}\\% = ${frac(p, 100)}$, ошондуктан жалпы сан $${100 / gcd(p, 100)}$ гө эселүү.`,
            ),
            attention: L(`Собери все ограничения: кратность от процента, кратность от отношения (всего $${t + 1}r$), граница «меньше $${limit}$».`, `Бардык чектөөлөрдү чогулт: пайыздан эселүүлүк, катыштан эселүүлүк (бардыгы $${t + 1}r$), «$${limit}$ дөн аз» чеги.`),
            solution: L(
                `$N = ${t + 1}r$ кратно $${t + 1}$, и $N$ кратно $${100 / gcd(p, 100)}$, значит, кратно $${m}$. Меньше $${limit}$: $N = ${total}$. Брак $${p}\\%$ — это $${total - good}$, исправных $${good}$.`,
                `$N = ${t + 1}r$ $${t + 1}$ ге эселүү, жана $N$ $${100 / gcd(p, 100)}$ гө эселүү, демек, $${m}$ ге эселүү. $${limit}$ дөн аз: $N = ${total}$. Жараксызы $${p}\\%$ — бул $${total - good}$, жарактуусу $${good}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: good }],
            mistakes: [{ values: [total - good], explanation: L("Это число бракованных. Спрашивают исправные.", "Бул жараксыздардын саны. Жарактуулар суралат.") }],
        },
    });
};

/** №2. Vieta: the area needs only the product of the roots. */
const vietaArea: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let s: number, p: number;
    do { s = int(rng, 4, 16); p = int(rng, 2, 40); } while (s * s <= 4 * p);
    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Длины катетов прямоугольного треугольника равны корням уравнения $x^2 - ${s}x + ${p} = 0$. Найдите площадь треугольника.`,
            `Тик бурчтуу үч бурчтуктун катеттеринин узундуктары $x^2 - ${s}x + ${p} = 0$ теңдемесинин тамырларына барабар. Үч бурчтуктун аянтын тапкыла.`,
        ),
        intuition: {
            essence: L("Теорема Виета позволяет найти произведение корней, не решая уравнение.", "Виет теоремасы теңдемени чыгарбай эле тамырлардын көбөйтүндүсүн табууга мүмкүндүк берет."),
            focus: L("Площадь прямоугольного треугольника — половина произведения катетов, а произведение корней по Виета равно свободному члену.", "Тик бурчтуу үч бурчтуктун аянты — катеттердин көбөйтүндүсүнүн жарымы, ал эми Виет боюнча тамырлардын көбөйтүндүсү бош мүчөгө барабар."),
            attention: L("Проверь, что оба корня существуют и положительны: $D > 0$, произведение и сумма положительны.", "Эки тамыр тең бар жана оң экенин текшер: $D > 0$, көбөйтүндү жана сумма оң."),
            solution: L(
                `$D = ${s * s} - ${4 * p} = ${s * s - 4 * p} > 0$, $x_1x_2 = ${p} > 0$, $x_1 + x_2 = ${s} > 0$, оба корня положительны. Площадь $\\tfrac{${p}}{2} = ${tex(p / 2)}$.`,
                `$D = ${s * s} - ${4 * p} = ${s * s - 4 * p} > 0$, $x_1x_2 = ${p} > 0$, $x_1 + x_2 = ${s} > 0$, эки тамыр тең оң. Аянт $\\tfrac{${p}}{2} = ${tex(p / 2)}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: p / 2 }],
            mistakes: [{ values: [p], explanation: L("Это произведение катетов; площадь — его половина.", "Бул катеттердин көбөйтүндүсү; аянт — анын жарымы.") }],
        },
    });
};

/** №3. Biquadratic inequality: product of all integer solutions. */
const biquadraticProduct: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const a = int(rng, 1, 2);
    const b = int(rng, a + 2, 5);
    const ints = Array.from({ length: b - a + 1 }, (_, i) => a + i);
    const half = ints.reduce((x, y) => x * y, 1);
    // ints.length negative factors: the product is negative when their count is odd.
    const negative = ints.length % 2 === 1;
    const answer = (negative ? -1 : 1) * half * half;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Найдите произведение всех целых решений неравенства $x^4 - ${a * a + b * b}x^2 + ${a * a * b * b} \\le 0$.`,
            `$x^4 - ${a * a + b * b}x^2 + ${a * a * b * b} \\le 0$ барабарсыздыгынын бардык бүтүн чыгарылыштарынын көбөйтүндүсүн тапкыла.`,
        ),
        intuition: {
            essence: L("Биквадратное неравенство через замену $t = x^2$.", "$t = x^2$ алмаштыруусу аркылуу биквадраттык барабарсыздык."),
            focus: L("После замены получается обычное квадратное неравенство, а затем нужно вернуться к $x$, не потеряв отрицательные значения.", "Алмаштыргандан кийин кадимки квадраттык барабарсыздык чыгат, андан кийин терс маанилерди жоготпой $x$ ке кайтуу керек."),
            attention: L(
                `Знак произведения: перемножаем $${ints.length}$ отрицательных ${ints.length < 5 ? "числа" : "чисел"} и столько же положительных. При ${negative ? "нечётном" : "чётном"} числе отрицательных множителей результат ${negative ? "отрицательный" : "положительный"}.`,
                `Көбөйтүндүнүн белгиси: $${ints.length}$ терс жана ошончо оң сан көбөйтүлөт. Терс көбөйтүүчүлөрдүн саны ${negative ? "так" : "жуп"} болгондо натыйжа ${negative ? "терс" : "оң"}.`,
            ),
            solution: L(
                `$t^2 - ${a * a + b * b}t + ${a * a * b * b} \\le 0 \\iff (t - ${a * a})(t - ${b * b}) \\le 0 \\iff ${a * a} \\le t \\le ${b * b}$. Значит, $${a * a} \\le x^2 \\le ${b * b}$: $x \\in [-${b};-${a}] \\cup [${a};${b}]$. Целые: $${ints.map((v) => `\\pm${v}`).join(", ")}$. Произведение: $${negative ? "-" : ""}(${ints.join("\\cdot")})^2 = ${answer}$.`,
                `$t^2 - ${a * a + b * b}t + ${a * a * b * b} \\le 0 \\iff (t - ${a * a})(t - ${b * b}) \\le 0 \\iff ${a * a} \\le t \\le ${b * b}$. Демек, $${a * a} \\le x^2 \\le ${b * b}$: $x \\in [-${b};-${a}] \\cup [${a};${b}]$. Бүтүндөр: $${ints.map((v) => `\\pm${v}`).join(", ")}$. Көбөйтүндү: $${negative ? "-" : ""}(${ints.join("\\cdot")})^2 = ${answer}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer }],
            mistakes: [{ values: [-answer], explanation: L(`Проверьте знак: отрицательных множителей $${ints.length}$.`, `Белгини текшергиле: терс көбөйтүүчүлөр $${ints.length}$.`) }, { values: [half], explanation: L("Потеряны отрицательные решения: каждое $x$ даёт пару $\\pm x$.", "Терс чыгарылыштар жоголду: ар бир $x$ $\\pm x$ жубун берет.") }],
        },
    });
};

/** №4. Weights in arithmetic progression; the heaviest is a given share of the total. */
const weightsProgression: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let n: number, d: number, p: number, a: number;
    for (;;) {
        n = int(rng, 5, 10);
        d = pick(rng, [5, 10, 15, 20, 25]);
        p = pick(rng, [15, 20, 25]);
        // a + (n−1)d = p/100 · (n·a + n(n−1)d/2)
        a = ((n - 1) * d * ((p * n) / 200 - 1)) / (1 - (p * n) / 100);
        if (Number.isInteger(a) && a > 0 && a <= 500) break;
    }
    const total = n * a + (n * (n - 1) * d) / 2;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `В ряд стоят $${n}$ гирь. Каждая следующая гиря на $${d}$ г тяжелее предыдущей. Когда убрали самую тяжёлую гирю, общий вес уменьшился на $${p}\\%$. Сколько граммов весит самая лёгкая гиря?`,
            `Катар $${n}$ гиря турат. Ар бир кийинки гиря мурункусунан $${d}$ г оор. Эң оор гиряны алып салганда жалпы салмак $${p}\\%$ га азайды. Эң жеңил гиря канча грамм?`,
        ),
        intuition: {
            essence: L("Веса образуют арифметическую прогрессию.", "Салмактар арифметикалык прогрессияны түзөт."),
            focus: L(`Обозначь самую лёгкую гирю $a$. Тогда остальные $a + ${d}, a + ${2 * d}, \\ldots$, а сумма прогрессии $\\dfrac{(\\text{первый} + \\text{последний})\\cdot n}{2}$.`, `Эң жеңил гиряны $a$ деп белгиле. Анда калгандары $a + ${d}, a + ${2 * d}, \\ldots$, ал эми прогрессиянын суммасы $\\dfrac{(\\text{биринчи} + \\text{акыркы})\\cdot n}{2}$.`),
            attention: L(`«Уменьшился на $${p}\\%$» значит, что убранная гиря весит $${p}\\%$ от всего первоначального веса.`, `«$${p}\\%$ га азайды» алынып салынган гиря баштапкы жалпы салмактын $${p}\\%$ ын түзөт дегенди билдирет.`),
            solution: L(
                `Веса $a, \\ldots, a + ${(n - 1) * d}$, сумма $\\dfrac{(2a + ${(n - 1) * d})\\cdot${n}}{2} = ${n}a + ${(n * (n - 1) * d) / 2}$. Условие: $a + ${(n - 1) * d} = ${tex(p / 100)}(${n}a + ${(n * (n - 1) * d) / 2})$, откуда $a = ${a}$ г. Проверка: общий вес $${total}$ г, самая тяжёлая $${a + (n - 1) * d}$ г — это $${p}\\%$.`,
                `Салмактар $a, \\ldots, a + ${(n - 1) * d}$, сумма $\\dfrac{(2a + ${(n - 1) * d})\\cdot${n}}{2} = ${n}a + ${(n * (n - 1) * d) / 2}$. Шарт: $a + ${(n - 1) * d} = ${tex(p / 100)}(${n}a + ${(n * (n - 1) * d) / 2})$, мындан $a = ${a}$ г. Текшерүү: жалпы салмак $${total}$ г, эң оору $${a + (n - 1) * d}$ г — бул $${p}\\%$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: a, suffix: L("г", "г") }],
            mistakes: [{ values: [a + (n - 1) * d], explanation: L("Это самая тяжёлая гиря. Спрашивают самую лёгкую.", "Бул эң оор гиря. Эң жеңили суралат.") }],
        },
    });
};

/** №5. Runners on a circular track: only the speed difference matters. */
const circularTrack: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let C: number, T: number, tau: number, gap: number;
    do {
        C = pick(rng, [400, 600, 800, 1000, 1200, 1500]);
        T = pick(rng, [5, 8, 10, 12, 15, 20]);
        tau = int(rng, 1, T - 1);
        gap = (C * tau) / T;
    } while (!Number.isInteger(gap) || gap * 2 === C);
    const start = int(rng, 8 * 12, 18 * 12) * 5;
    const answer = Math.min(gap, C - gap);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Два бегуна бегут в одном направлении с постоянными скоростями по круговой дорожке длиной $${C}$ м. Первый обогнал второго в ${time(start)}, а в следующий раз — в ${time(start + T)}. Каким было расстояние по дорожке между ними в ${time(start + tau)}? В ответ запишите меньшее из двух чисел.`,
            `Узундугу $${C}$ м болгон тегерек жолдо эки чуркоочу бир багытта туруктуу ылдамдык менен чуркап баратат. Биринчиси экинчисин саат ${time(start)} учурунда, кийинки жолу саат ${time(start + T)} учурунда озуп кетти. Саат ${time(start + tau)} учурунда алардын ортосундагы жол боюнча аралык канча болгон? Жоопко эки сандын кичинесин жазгыла.`,
        ),
        intuition: {
            essence: L("Движение по кругу: между двумя обгонами быстрый пробегает на один круг больше.", "Айлана боюнча кыймыл: эки озуунун ортосунда ылдамы бир айлампа көп чуркайт."),
            focus: L("Скорости по отдельности не нужны, нужна только разность скоростей (скорость сближения).", "Ылдамдыктар өзүнчө керек эмес, ылдамдыктардын айырмасы (жакындашуу ылдамдыгы) гана керек."),
            attention: L("На круге расстояние между двумя точками можно мерить в две стороны, поэтому ответов два, и в ответ идёт меньший.", "Айланада эки чекиттин аралыгын эки жакка өлчөөгө болот, ошондуктан жооп экөө, жоопко кичинеси жазылат."),
            solution: L(
                `Между обгонами (${T} мин) первый отыграл $${C}$ м: разность скоростей $${tex(C / T)}$ м/мин. В ${time(start + tau)} прошло $${tau}$ мин после обгона: первый впереди на $${gap}$ м. С другой стороны круга расстояние $${C} - ${gap} = ${C - gap}$ м. Меньшее: $${answer}$ м.`,
                `Озуулардын ортосунда (${T} мүнөт) биринчиси $${C}$ м утуп алды: ылдамдыктардын айырмасы $${tex(C / T)}$ м/мүнөт. Саат ${time(start + tau)} учурунда озгондон бери $${tau}$ мүнөт өттү: биринчиси $${gap}$ м алдыда. Айлананын экинчи жагынан аралык $${C} - ${gap} = ${C - gap}$ м. Кичинеси: $${answer}$ м.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer, suffix: L("м", "м") }],
            mistakes: [{ values: [Math.max(gap, C - gap)], explanation: L("Это большее из двух расстояний; в ответ нужно меньшее.", "Бул эки аралыктын чоңу; жоопко кичинеси керек.") }],
        },
    });
};

/** n^n between two powers: neighbours with convenient bases. Valid (n₀, c) pairs keep min < max. */
export const powerBoundCases = [
    { n0: 16, s: 4, c: 5 }, { n0: 16, s: 4, c: 6 }, { n0: 16, s: 4, c: 7 },
    { n0: 32, s: 5, c: 6 }, { n0: 32, s: 5, c: 7 },
];

/** №6. Huge powers compared through neighbours: 32^32 = 2^160, 49^48 = 7^96. */
const powerBounds: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { n0, s, c } = pick(rng, powerBoundCases);
    const low = s * (n0 + 1); // 2^low = n0^(n0+1)
    const top = c * c - 1; // (c²)^(c²−1) = c^(2(c²−1))
    const high = 2 * top;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Найдите натуральные $n$, удовлетворяющие неравенству $2^{${low}} < n^n < ${c}^{${high}}$. В ответе укажите наименьшее и наибольшее значение $n$.`,
            `$2^{${low}} < n^n < ${c}^{${high}}$ барабарсыздыгын канааттандырган натуралдык $n$ сандарын тапкыла. Жоопто $n$ тин эң кичине жана эң чоң маанилерин көрсөткүлө.`,
        ),
        intuition: {
            essence: L("Сравнение огромных степеней через «соседние» числа с удобными основаниями.", "Ыңгайлуу негиздүү «кошуна» сандар аркылуу чоң даражаларды салыштыруу."),
            focus: L(
                `Найди число вида $2^m$ рядом с нижней границей ($${n0}^{${n0}} = 2^{${s * n0}}$) и число вида $${c}^m$ рядом с верхней ($${c * c}^{${top}} = ${c}^{${high}}$). Затем сравнивай соседей.`,
                `Төмөнкү чекке жакын $2^m$ түрүндөгү санды ($${n0}^{${n0}} = 2^{${s * n0}}$) жана жогорку чекке жакын $${c}^m$ түрүндөгү санды ($${c * c}^{${top}} = ${c}^{${high}}$) тап. Андан кийин кошуналарды салыштыр.`,
            ),
            attention: L("$n^n$ растёт с ростом $n$, поэтому достаточно найти крайние значения.", "$n^n$ $n$ өскөн сайын өсөт, ошондуктан четки маанилерди табуу жетиштүү."),
            solution: L(
                `$${n0}^{${n0}} = 2^{${s * n0}}$ ${s * n0 < low ? "<" : "\\le"} $2^{${low}}$, а $${n0 + 1}^{${n0 + 1}} > ${n0}^{${n0 + 1}} = 2^{${low}}$: наименьшее $n = ${n0 + 1}$. $${top}^{${top}} < ${c * c}^{${top}} = ${c}^{${high}}$, а $${c * c}^{${c * c}} = ${c}^{${2 * c * c}} > ${c}^{${high}}$: наибольшее $n = ${top}$.`,
                `$${n0}^{${n0}} = 2^{${s * n0}}$ ${s * n0 < low ? "<" : "\\le"} $2^{${low}}$, ал эми $${n0 + 1}^{${n0 + 1}} > ${n0}^{${n0 + 1}} = 2^{${low}}$: эң кичине $n = ${n0 + 1}$. $${top}^{${top}} < ${c * c}^{${top}} = ${c}^{${high}}$, ал эми $${c * c}^{${c * c}} = ${c}^{${2 * c * c}} > ${c}^{${high}}$: эң чоң $n = ${top}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L("Наименьшее $n$", "Эң кичине $n$"), value: n0 + 1 }, { label: L("Наибольшее $n$", "Эң чоң $n$"), value: top }],
        },
    });
};

/** №7. Circle centred at the origin through a point; distance to the axis crossing. */
const circlePoint: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const [u, v, r] = pick(rng, [[3, 4, 5], [4, 3, 5], [5, 12, 13], [12, 5, 13], [8, 15, 17], [15, 8, 17], [6, 8, 10], [7, 24, 25]]);
    const sx = rng() < 0.5 ? 1 : -1, sy = rng() < 0.5 ? 1 : -1;
    const positive = rng() < 0.7;
    const [px, py] = [sx * u, sy * v];
    const kx = positive ? r : -r;
    const d2 = (kx - px) ** 2 + py ** 2;
    const root = Math.sqrt(d2);
    // simplify √d2 = k√m
    let k = 1;
    for (let i = Math.floor(Math.sqrt(d2)); i >= 1; i--) if (d2 % (i * i) === 0) { k = i; break; }
    const m = d2 / (k * k);
    const rootTex = m === 1 ? `${k}` : `${k === 1 ? "" : k}\\sqrt{${m}}`;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Окружность с центром в начале координат системы $Oxy$ проходит через точку $P(${px}; ${py})$ и пересекает ${positive ? "положительную" : "отрицательную"} полуось абсцисс в точке $K$. Найдите длину отрезка $PK$.`,
            `Борбору $Oxy$ системасынын координаттар башталышында болгон айлана $P(${px}; ${py})$ чекити аркылуу өтүп, абсциссалардын ${positive ? "оң" : "терс"} жарым огун $K$ чекитинде кесет. $PK$ кесиндисинин узундугун тапкыла.`,
        ),
        intuition: {
            essence: L("Окружность с центром в начале координат: её радиус — расстояние до любой её точки.", "Борбору координаттар башталышында болгон айлана: анын радиусу — каалаган чекитине чейинки аралык."),
            focus: L("Радиус находится по теореме Пифагора, а пересечение с осью $Ox$ — это точка $(\\pm r; 0)$.", "Радиус Пифагор теоремасы боюнча табылат, ал эми $Ox$ огу менен кесилиш — $(\\pm r; 0)$ чекити."),
            attention: L(`«${positive ? "Положительная" : "Отрицательная"} полуось» — берём $${positive ? "+" : "-"}r$.`, `«${positive ? "Оң" : "Терс"} жарым огу» — $${positive ? "+" : "-"}r$ алабыз.`),
            solution: L(
                `$r = \\sqrt{${u}^2 + ${v}^2} = ${r}$, $K(${kx}; 0)$. $PK = \\sqrt{(${kx} - (${px}))^2 + (0 - (${py}))^2} = \\sqrt{${d2}} = ${rootTex}$.`,
                `$r = \\sqrt{${u}^2 + ${v}^2} = ${r}$, $K(${kx}; 0)$. $PK = \\sqrt{(${kx} - (${px}))^2 + (0 - (${py}))^2} = \\sqrt{${d2}} = ${rootTex}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L("$PK =$", "$PK =$"), value: root }],
            answerFormat: L("Можно записать с корнем, например $4√13$.", "Тамыр менен жазса болот, мисалы $4√13$."),
            mistakes: [{ values: [Math.sqrt((-kx - px) ** 2 + py ** 2)], explanation: L(`Взята точка $K$ на ${positive ? "отрицательной" : "положительной"} полуоси.`, `$K$ чекити ${positive ? "терс" : "оң"} жарым октон алынган.`) }],
        },
    });
};

/** №8. Card game: maximise the difference of sums (estimate + example). */
const cardSums: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const half = pick(rng, [20, 30, 40, 50, 60, 80, 100]);
    const M = 2 * half;
    const e = int(rng, 1, half);
    const f = int(rng, half + 1, M);
    const answer = half * half - 2 * (f - e);
    const [girl, boy] = people(rng, ["f", "m"]);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `В коробке $${M}$ карточек с числами от $1$ до $${M}$ (все числа разные). ${girl.ru} и ${boy.ru} по очереди вытаскивают карточки, пока коробка не опустеет, а потом каждый складывает свои числа. Первая карточка ${gen(girl)} — $${e}$, первая карточка ${gen(boy)} — $${f}$. На сколько наибольшая сумма ${gen(girl)} может превышать сумму ${gen(boy)}?`,
            `Кутуда $1$ ден $${M}$ ге чейинки сандары бар $${M}$ карточка бар (бардык сандар ар башка). ${girl.ky} менен ${boy.ky} кезек менен карточкаларды кута бошогонго чейин алышат, анан ар бири өз сандарын кошот. ${girl.ky} алган биринчи карточка — $${e}$, ${boy.ky} алган биринчи карточка — $${f}$. ${girl.ky} алган сумма ${boy.ky} алгандан эң көп дегенде канчага ашышы мүмкүн?`,
        ),
        intuition: {
            essence: L("Задача на оптимизацию: как распределить карточки, чтобы разность сумм была максимальной.", "Оптималдаштырууга маселе: суммалардын айырмасы эң чоң болушу үчүн карточкаларды кантип бөлүштүрүү керек."),
            focus: L(`У каждого игрока ровно по $${half}$ карточек. Чтобы разность была наибольшей, первой отдаём самые большие числа, второму — самые маленькие (с учётом уже известных первых карточек).`, `Ар бир оюнчуда так $${half}$ карточкадан. Айырма эң чоң болушу үчүн биринчисине эң чоң сандарды, экинчисине эң кичинелерин беребиз (белгилүү биринчи карточкаларды эске алуу менен).`),
            attention: L(`$${f}$ уже у второго игрока, поэтому оно не может достаться первой; аккуратно посчитай поправку.`, `$${f}$ экинчи оюнчуда, ошондуктан ал биринчисине тие албайт; оңдоону кылдат эсепте.`),
            solution: L(
                `Первой: $${e}$ и $${half - 1}$ наибольших из оставшихся, это $${half + 1}..${M}$ без $${f}$. Второму: $${f}$ и $1..${half}$ без $${e}$. Так как $(${half + 1} + \\cdots + ${M}) - (1 + \\cdots + ${half}) = ${half}\\cdot${half} = ${half * half}$, ответ $${half * half} - 2\\cdot(${f} - ${e}) = ${answer}$.`,
                `Биринчисине: $${e}$ жана калгандардын $${half - 1}$ эң чоңу, бул $${half + 1}..${M}$, $${f}$ сиз. Экинчисине: $${f}$ жана $1..${half}$, $${e}$ сиз. $(${half + 1} + \\cdots + ${M}) - (1 + \\cdots + ${half}) = ${half}\\cdot${half} = ${half * half}$ болгондуктан, жооп $${half * half} - 2\\cdot(${f} - ${e}) = ${answer}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: answer }],
            mistakes: [{ values: [half * half], explanation: L(`Не учтены первые карточки: $${f}$ у второго, а $${e}$ у первой. Поправка $2\\cdot(${f} - ${e})$.`, `Биринчи карточкалар эске алынган жок. Оңдоо $2\\cdot(${f} - ${e})$.`) }],
        },
    });
};

/** №9. f(ax + b) = cx + d: choose x so the argument is the needed number. */
const functionArgument: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let a: number, b: number, c: number, d: number, x: number, k: number;
    do {
        a = pick(rng, [2, 3, 4, 5, -2, -3]);
        b = int(rng, -9, 9);
        c = pick(rng, [2, 3, 4, -2, -3]);
        d = int(rng, -9, 9);
        x = int(rng, -5, 6);
        k = a * x + b;
    } while (b === 0 || d === 0 || x === 0);
    const lin = (p: number, q: number) => `${p === 1 ? "" : p === -1 ? "-" : p}x ${q > 0 ? "+" : "-"} ${Math.abs(q)}`;
    const answer = c * x + d;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Если для любого $x$ функция $f$ удовлетворяет соотношению $f(${lin(a, b)}) = ${lin(c, d)}$, найдите $f(${k})$.`,
            `Эгер каалаган $x$ үчүн $f$ функциясы $f(${lin(a, b)}) = ${lin(c, d)}$ катышын канааттандырса, $f(${k})$ ны тапкыла.`,
        ),
        intuition: {
            essence: L("Функция задана через выражение от $x$, а нужно её значение в конкретной точке.", "Функция $x$ тен туюнтма аркылуу берилген, ал эми анын конкреттүү чекиттеги мааниси керек."),
            focus: L("Не ищи формулу $f$. Найди такой $x$, чтобы аргумент стал равен нужному числу.", "$f$ тин формуласын издебе. Аргумент керектүү санга барабар болгондой $x$ ти тап."),
            attention: L("Это быстрее и надёжнее, чем выводить $f(t)$ в общем виде.", "Бул $f(t)$ ны жалпы түрдө чыгаргандан тезирээк жана ишенимдүүрөөк."),
            solution: L(
                `$${lin(a, b)} = ${k} \\iff x = ${x}$. Подставляем: $f(${k}) = ${c}\\cdot(${x}) ${d > 0 ? "+" : "-"} ${Math.abs(d)} = ${answer}$.`,
                `$${lin(a, b)} = ${k} \\iff x = ${x}$. Коёбуз: $f(${k}) = ${c}\\cdot(${x}) ${d > 0 ? "+" : "-"} ${Math.abs(d)} = ${answer}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L(`$f(${k}) =$`, `$f(${k}) =$`), value: answer }],
            mistakes: [{ values: [c * k + d], explanation: L(`Нельзя подставлять $${k}$ вместо $x$: $${k}$ — это значение аргумента $${lin(a, b)}$, а не $x$.`, `$x$ тин ордуна $${k}$ ну коюуга болбойт: $${k}$ — $${lin(a, b)}$ аргументунун мааниси, $x$ эмес.`) }],
        },
    });
};

/** №10. Parallel lines: equal slopes, different intercepts. */
const parallelLines: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const s = int(rng, 2, 4);
    const m = s * s - 1;
    const bad = rng() < 0.5 ? s : -s; // the value of a for which the lines coincide
    const q = int(rng, 1, 6);
    const p = bad + q; // intercepts equal when a = bad
    const answer = -bad;
    const shift = (v: number) => (v === 0 ? "" : v > 0 ? ` + ${v}` : ` - ${-v}`);

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Прямые $y = (a^2 - ${m})x${shift(p)}$ и $y = x + a${shift(q)}$ не имеют общих точек. Найдите $a$.`,
            `$y = (a^2 - ${m})x${shift(p)}$ жана $y = x + a${shift(q)}$ түз сызыктарынын жалпы чекити жок. $a$ ны тапкыла.`,
        ),
        intuition: {
            essence: L("Две прямые не имеют общих точек, только если они параллельны и не совпадают.", "Эки түз сызык параллель жана дал келбегенде гана жалпы чекити болбойт."),
            focus: L("Приравняй угловые коэффициенты, а затем отбрось значения, при которых совпадают и свободные члены.", "Бурчтук коэффициенттерди барабарла, андан кийин бош мүчөлөр да дал келген маанилерди четке каг."),
            attention: L("Совпадающие прямые имеют бесконечно много общих точек, их нужно исключить.", "Дал келген түз сызыктардын чексиз көп жалпы чекити бар, аларды чыгаруу керек."),
            solution: L(
                `$a^2 - ${m} = 1 \\iff a = \\pm${s}$. При $a = ${bad}$: свободные члены $${p}$ и $${bad + q}$ — прямые совпадают, не подходит. При $a = ${answer}$: $${p}$ и $${answer + q}$ — прямые параллельны. Ответ $a = ${answer}$.`,
                `$a^2 - ${m} = 1 \\iff a = \\pm${s}$. $a = ${bad}$ болгондо: бош мүчөлөр $${p}$ жана $${bad + q}$ — түз сызыктар дал келет, туура келбейт. $a = ${answer}$ болгондо: $${p}$ жана $${answer + q}$ — параллель. Жооп $a = ${answer}$.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ label: L("$a =$", "$a =$"), value: answer }],
            mistakes: [{ values: [bad], explanation: L(`При $a = ${bad}$ прямые совпадают и имеют бесконечно много общих точек.`, `$a = ${bad}$ болгондо түз сызыктар дал келет жана чексиз көп жалпы чекити бар.`) }],
        },
    });
};

/** №11. Parallelogram from area, shorter diagonal and an angle given by its sine. */
const parallelogram: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    let a: number, b: number, sin: number, cos: number, d2: number, area: number;
    for (;;) {
        [sin, cos] = pick(rng, [[0.6, 0.8], [0.8, 0.6]]);
        a = int(rng, 2, 12);
        b = int(rng, 2, 12);
        d2 = a * a + b * b - 2 * a * b * cos;
        area = a * b * sin;
        const d = Math.sqrt(d2);
        if (Number.isInteger(Math.round(d2 * 100) / 100) && Number.isInteger(d) && Number.isInteger(area * 10) && a !== b) break;
    }
    const d = Math.sqrt(d2);
    const ab = a * b;

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `Найдите периметр параллелограмма, площадь которого $${tex(area)}$ см$^2$, меньшая диагональ $${d}$ см, а угол равен $\\arcsin ${tex(sin)}$.`,
            `Аянты $${tex(area)}$ см$^2$, кичине диагоналы $${d}$ см, ал эми бурчу $\\arcsin ${tex(sin)}$ болгон параллелограммдын периметрин тапкыла.`,
        ),
        intuition: {
            essence: L("Параллелограмм, где через площадь и диагональ находятся стороны.", "Аянт жана диагональ аркылуу жактары табылган параллелограмм."),
            focus: L("Площадь $= ab\\sin\\alpha$ даёт произведение сторон, теорема косинусов для меньшей диагонали даёт сумму квадратов. Отсюда $(a + b)^2 = a^2 + b^2 + 2ab$.", "Аянт $= ab\\sin\\alpha$ жактардын көбөйтүндүсүн, кичине диагональ үчүн косинустар теоремасы квадраттардын суммасын берет. Мындан $(a + b)^2 = a^2 + b^2 + 2ab$."),
            attention: L("Меньшая диагональ лежит против острого угла, поэтому в теореме косинусов берём $\\cos\\alpha > 0$.", "Кичине диагональ тар бурчка каршы жатат, ошондуктан косинустар теоремасында $\\cos\\alpha > 0$ алабыз."),
            solution: L(
                `$ab\\cdot${tex(sin)} = ${tex(area)}$, $ab = ${ab}$. $\\cos\\alpha = ${tex(cos)}$: $${d}^2 = a^2 + b^2 - 2\\cdot${ab}\\cdot${tex(cos)}$, $a^2 + b^2 = ${a * a + b * b}$. $(a + b)^2 = ${a * a + b * b} + ${2 * ab} = ${(a + b) ** 2}$, $a + b = ${a + b}$. $P = 2(a + b) = ${2 * (a + b)}$ см.`,
                `$ab\\cdot${tex(sin)} = ${tex(area)}$, $ab = ${ab}$. $\\cos\\alpha = ${tex(cos)}$: $${d}^2 = a^2 + b^2 - 2\\cdot${ab}\\cdot${tex(cos)}$, $a^2 + b^2 = ${a * a + b * b}$. $(a + b)^2 = ${a * a + b * b} + ${2 * ab} = ${(a + b) ** 2}$, $a + b = ${a + b}$. $P = 2(a + b) = ${2 * (a + b)}$ см.`,
            ),
        },
        answer: {
            kind: "fields",
            fields: [{ value: 2 * (a + b), suffix: L("см", "см") }],
            mistakes: [{ values: [a + b], explanation: L("Это полупериметр $a + b$; периметр вдвое больше.", "Бул жарым периметр $a + b$; периметр эки эсе чоң.") }],
        },
    });
};

/** log of sin·cos at special angles: sin·cos = ½ sin 2x. */
const logCases = [
    { angle: "\\dfrac{\\pi}{8}", double: "\\dfrac{\\pi}{4}", product: "\\dfrac{\\sqrt2}{4}", log2: -1.5 },
    { angle: "\\dfrac{3\\pi}{8}", double: "\\dfrac{3\\pi}{4}", product: "\\dfrac{\\sqrt2}{4}", log2: -1.5 },
    { angle: "\\dfrac{\\pi}{12}", double: "\\dfrac{\\pi}{6}", product: "\\dfrac14", log2: -2 },
    { angle: "\\dfrac{5\\pi}{12}", double: "\\dfrac{5\\pi}{6}", product: "\\dfrac14", log2: -2 },
];

/** №12. Sum of logarithms → logarithm of a product → double angle. */
const logSinCos: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const c = pick(rng, logCases);
    const base = pick(rng, [2, 4]);
    const answer = c.log2 / (base === 4 ? 2 : 1);
    const powerOf2 = c.log2 === -2 ? "2^{-2}" : "2^{-3/2}";

    return task({
        taskTypeId: id, seed,
        prompt: L(
            `$\\log_${base} \\sin${c.angle} + \\log_${base} \\cos${c.angle} = \\ ?$`,
            `$\\log_${base} \\sin${c.angle} + \\log_${base} \\cos${c.angle} = \\ ?$`,
        ),
        intuition: {
            essence: L("Сумма логарифмов — логарифм произведения, а произведение $\\sin\\cos$ — половина синуса двойного угла.", "Логарифмдердин суммасы — көбөйтүндүнүн логарифми, ал эми $\\sin\\cos$ көбөйтүндүсү — эселенген бурчтун синусунун жарымы."),
            focus: L(`$\\log_${base} A + \\log_${base} B = \\log_${base}(AB)$ и $\\sin x\\cos x = \\tfrac12\\sin2x$.`, `$\\log_${base} A + \\log_${base} B = \\log_${base}(AB)$ жана $\\sin x\\cos x = \\tfrac12\\sin2x$.`),
            attention: L(`$${c.product} = ${powerOf2}$${base === 4 ? ", а $4 = 2^2$, поэтому показатель делится на $2$" : ""}.`, `$${c.product} = ${powerOf2}$${base === 4 ? ", ал эми $4 = 2^2$, ошондуктан көрсөткүч $2$ ге бөлүнөт" : ""}.`),
            solution: L(
                `$\\log_${base}\\left(\\sin${c.angle}\\cos${c.angle}\\right) = \\log_${base}\\left(\\tfrac12\\sin${c.double}\\right) = \\log_${base}${c.product} = ${tex(answer)}$.`,
                `$\\log_${base}\\left(\\sin${c.angle}\\cos${c.angle}\\right) = \\log_${base}\\left(\\tfrac12\\sin${c.double}\\right) = \\log_${base}${c.product} = ${tex(answer)}$.`,
            ),
        },
        answer: field(answer),
    });
};

export const y2023a: Record<string, Generator> = {
    "tsoomo-2023-d1-01": hiddenIntegrality,
    "tsoomo-2023-d1-02": vietaArea,
    "tsoomo-2023-d1-03": biquadraticProduct,
    "tsoomo-2023-d1-04": weightsProgression,
    "tsoomo-2023-d1-05": circularTrack,
    "tsoomo-2023-d1-06": powerBounds,
    "tsoomo-2023-d1-07": circlePoint,
    "tsoomo-2023-d1-08": cardSums,
    "tsoomo-2023-d1-09": functionArgument,
    "tsoomo-2023-d1-10": parallelLines,
    "tsoomo-2023-d1-11": parallelogram,
    "tsoomo-2023-d1-12": logSinCos,
};
