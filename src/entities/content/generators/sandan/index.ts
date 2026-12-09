import { plural } from "@/shared/lib/plural";
import type { CategoryId, Drawing, Localized, TaskType } from "../../model/types";
import { createRng, int, pick, shuffle, type Rng } from "../random";
import { L, task, type Generator } from "../nidan/common";
import { fieldsAnswer, until, wrong } from "../nidan/geometry";

/**
 * Sandan (3-Dan): olympiad mathematics of the regional and republic stages — invariants,
 * the pigeonhole principle, colourings, estimate-and-example, divisibility, counting.
 * Every answer is confirmed by an exhaustive search in scripts/verify (solvers_sandan.py).
 */

const yesNo = (rng: Rng, truth: boolean, why: { yes: Localized; no: Localized }) => {
    const opts = shuffle(rng, [
        { text: L("Да, может", "Ооба, мүмкүн"), explanation: truth ? undefined : why.no, yes: true },
        { text: L("Нет, не может", "Жок, мүмкүн эмес"), explanation: truth ? why.yes : undefined, yes: false },
    ]);
    return {
        kind: "choice" as const,
        options: opts.map(({ text, explanation }) => ({ text, explanation })),
        correct: opts.findIndex((o) => o.yes === truth),
    };
};

const gcd = (p: number, q: number): number => (q === 0 ? p : gcd(q, p % q));

/** A board of cols × rows unit cells with some cells marked. */
const board = (cols: number, rows: number, cells: { at: [number, number]; fill: "cut" | "shade" | "accent" }[]): Drawing => ({
    view: [-0.3, -0.3, cols + 0.3, rows + 0.3], grid: true,
    shapes: [
        { kind: "line", points: [[0, 0], [cols, 0], [cols, rows], [0, rows]], closed: true },
        ...cells.map((c) => ({ kind: "cell" as const, ...c })),
    ],
});

const pow = (a: number, n: number, m: number) => {
    let r = 1, b = a % m, e = n;
    while (e > 0) { if (e & 1) r = (r * b) % m; b = (b * b) % m; e >>= 1; }
    return r;
};

/* ───────────── Remainders of big powers ───────────── */

const powerRemainder: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const m = pick(rng, [7, 9, 10, 11, 13]);
    // Coprime to m, so the powers cycle back to 1 and the period exists.
    const a = until(rng, (g) => int(g, 2, 30), (v) => gcd(v, m) === 1 && v % m !== 1);
    const b = until(rng, (g) => int(g, 2, 30), (v) => gcd(v, m) === 1 && v !== a);
    const n = int(rng, 100, 2027), k = int(rng, 100, 2027);
    const value = (pow(a, n, m) + pow(b, k, m)) % m;
    let period = 1;
    while (pow(a, period, m) !== 1) period++;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Найдите остаток от деления числа $${a}^{${n}} + ${b}^{${k}}$ на ${m}.`, `$${a}^{${n}} + ${b}^{${k}}$ санын ${m} ге бөлгөндөгү калдыкты табыңыз.`),
        intuition: {
            essence: L("Остатки степеней повторяются периодически: достаточно найти период.", "Даражалардын калдыктары мезгилдүү кайталанат: мезгилди табуу жетиштүү."),
            focus: L(`Остаток $${a}^n$ при делении на ${m} зависит только от остатка $n$ при делении на период; для ${a} период равен ${period}.`, `${m} ге бөлгөндө $${a}^n$ дин калдыгы $n$ ди мезгилге бөлгөндөгү калдыкка гана көз каранды; ${a} үчүн мезгил ${period}.`),
            attention: L("Складывать можно остатки, а не сами степени; итог тоже приведите по модулю.", "Даражалардын өзүн эмес, калдыктарын кошууга болот; жыйынтыкты да модуль боюнча келтириңиз."),
            solution: L(
                `$${a}^{${n}} \\equiv ${pow(a, n, m)}$, $${b}^{${k}} \\equiv ${pow(b, k, m)} \\pmod{${m}}$ (по периодичности остатков). Сумма $\\equiv ${pow(a, n, m) + pow(b, k, m)} \\equiv ${value} \\pmod{${m}}$. Ответ: ${value}.`,
                `$${a}^{${n}} \\equiv ${pow(a, n, m)}$, $${b}^{${k}} \\equiv ${pow(b, k, m)} \\pmod{${m}}$ (калдыктардын мезгилдүүлүгү боюнча). Сумма $\\equiv ${pow(a, n, m) + pow(b, k, m)} \\equiv ${value} \\pmod{${m}}$. Жообу: ${value}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [wrong([pow(a, n, m) + pow(b, k, m)], "Сумма остатков может быть больше делителя: возьмите её остаток ещё раз.", "Калдыктардын суммасы бөлүүчүдөн чоң болушу мүмкүн: анын калдыгын дагы бир жолу алыңыз.")]),
        problem: { solver: "sandan-power-remainder", given: { a, n, b, k, m } },
    });
};

/* ───────────── Counting divisors ───────────── */

const divisorCount: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const primes = shuffle(rng, [2, 3, 5, 7]).slice(0, int(rng, 2, 3));
    const exps = primes.map(() => int(rng, 1, 4));
    const N = primes.reduce((acc, p, i) => acc * p ** exps[i], 1);
    const even = rng() < 0.5 && primes.includes(2);
    const total = exps.reduce((a, e) => a * (e + 1), 1);
    const twoExp = exps[primes.indexOf(2)];
    const value = even ? (total / (twoExp + 1)) * twoExp : total;
    const factor = primes.map((p, i) => `${p}^{${exps[i]}}`).join("\\cdot ");
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Сколько ${even ? "чётных " : ""}натуральных делителей имеет число ${N}?`, `${N} саны канча ${even ? "жуп " : ""}натуралдык бөлүүчүгө ээ?`),
        intuition: {
            essence: L("Разложите число на простые множители: каждый делитель выбирает показатель каждого простого независимо.", "Санды жөнөкөй көбөйтүүчүлөргө ажыратыңыз: ар бир бөлүүчү ар бир жөнөкөй сандын көрсөткүчүн өз алдынча тандайт."),
            focus: L(`$${N} = ${factor}$. Число делителей — произведение чисел вариантов для каждого показателя.`, `$${N} = ${factor}$. Бөлүүчүлөрдүн саны — ар бир көрсөткүч үчүн варианттардын сандарынын көбөйтүндүсү.`),
            attention: L(even ? "Чётный делитель содержит двойку хотя бы в первой степени: для неё вариантов на один меньше." : "Показатель может быть и нулём: вариантов на один больше самого показателя.", even ? "Жуп бөлүүчүдө экилик жок дегенде биринчи даражада болот: ал үчүн варианттар бирге аз." : "Көрсөткүч нөл да болушу мүмкүн: варианттар көрсөткүчтүн өзүнөн бирге көп."),
            solution: L(
                `$${N} = ${factor}$. ${even ? `Показатель двойки от 1 до ${twoExp} (${twoExp} вариантов), остальные — от 0` : "Каждый показатель от 0 до своего максимума"}: ${primes.map((p, i) => (even && p === 2 ? twoExp : exps[i] + 1)).join(" · ")} = ${value}. Ответ: ${value}.`,
                `$${N} = ${factor}$. ${even ? `Экиликтин көрсөткүчү 1ден ${twoExp} кө чейин (${twoExp} вариант), калгандары — 0дөн` : "Ар бир көрсөткүч 0дөн өзүнүн максимумуна чейин"}: ${primes.map((p, i) => (even && p === 2 ? twoExp : exps[i] + 1)).join(" · ")} = ${value}. Жообу: ${value}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [wrong([exps.reduce((a, e) => a * e, 1)], "Показатель может быть нулём: для простого в степени $k$ вариантов $k + 1$.", "Көрсөткүч нөл болушу мүмкүн: $k$ даражадагы жөнөкөй сан үчүн $k + 1$ вариант.")]),
        problem: { solver: "sandan-divisors", given: { N }, even },
    });
};

/* ───────────── Linear Diophantine: counting solutions ───────────── */

const linearSolutions: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const { a, b, c } = until(rng, (g) => ({ a: int(g, 2, 12), b: int(g, 3, 15), c: int(g, 40, 300) }), (v) => v.a !== v.b);
    let count = 0;
    for (let x = 0; a * x <= c; x++) if ((c - a * x) % b === 0) count++;
    const g = gcd(a, b);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Сколько решений в целых неотрицательных числах имеет уравнение $${a}x + ${b}y = ${c}$?`, `$${a}x + ${b}y = ${c}$ теңдемеси терс эмес бүтүн сандарда канча чыгарылышка ээ?`),
        intuition: {
            essence: L(`Если решение есть, все решения получаются из одного сдвигом: $x$ меняется на $\\dfrac{${b}}{${g}}$, $y$ — на $\\dfrac{${a}}{${g}}$.`, `Эгер чыгарылыш бар болсо, бардык чыгарылыштар бирөөсүнөн жылдыруу менен алынат: $x$ $\\dfrac{${b}}{${g}}$ ге, $y$ — $\\dfrac{${a}}{${g}}$ ге өзгөрөт.`),
            focus: L(`Сначала проверьте делимость: $${c}$ должно делиться на $\\gcd(${a}; ${b}) = ${g}$.`, `Адегенде бөлүнүүнү текшериңиз: $${c}$ $\\gcd(${a}; ${b}) = ${g}$ ге бөлүнүшү керек.`),
            attention: L("Не забудьте ограничения $x \\ge 0$ и $y \\ge 0$: они отсекают концы цепочки решений.", "$x \\ge 0$ жана $y \\ge 0$ чектөөлөрүн унутпаңыз: алар чыгарылыштар чынжырынын учтарын кесет."),
            solution: L(
                `${c % g !== 0 ? `${c} не делится на ${g}, решений нет.` : `Перебирая $x$ от 0 до $${Math.floor(c / a)}$ и проверяя, делится ли $${c} - ${a}x$ на ${b}, находим ${count} ${plural(count, ["решение", "решения", "решений"])}; соседние решения отличаются на $\\dfrac{${b}}{${g}}$ по $x$.`} Ответ: ${count}.`,
                `${c % g !== 0 ? `${c} ${g} ге бөлүнбөйт, чыгарылыштар жок.` : `$x$ ти 0дөн $${Math.floor(c / a)}$ ге чейин тандап, $${c} - ${a}x$ ${b} ге бөлүнөбү деп текшерип, ${count} чыгарылыш табабыз; коңшу чыгарылыштар $x$ боюнча $\\dfrac{${b}}{${g}}$ ге айырмаланат.`} Жообу: ${count}.`,
            ),
        },
        answer: fieldsAnswer([{ value: count }]),
        problem: { solver: "sandan-linear", given: { a, b, c } },
    });
};

/* ───────────── Pigeonhole: drawing to be sure ───────────── */

const pigeonhole: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const counts = Array.from({ length: int(rng, 3, 4) }, () => int(rng, 3, 15));
    const k = int(rng, 2, Math.min(...counts));
    const colours = [L("красных", "кызыл"), L("синих", "көк"), L("зелёных", "жашыл"), L("жёлтых", "сары")];
    // Worst case: take k − 1 of each colour (or all of a colour that has fewer), then one more.
    const value = counts.reduce((s, c) => s + Math.min(c, k - 1), 0) + 1;
    const list = (lang: "ru" | "ky") => counts.map((c, i) => `${c} ${colours[i][lang]}`).join(", ");
    return task({
        taskTypeId: id, seed, difficulty: 2,
        prompt: L(
            `В мешке лежат шары: ${list("ru")}. Какое наименьшее число шаров нужно вынуть не глядя, чтобы среди них наверняка оказалось ${k} ${plural(k, ["шар", "шара", "шаров"])} одного цвета?`,
            `Баштыкта топтор бар: ${list("ky")}. Алардын арасында бир түстөгү ${k} топ сөзсүз болушу үчүн карабай эң аз дегенде канча топ алуу керек?`,
        ),
        intuition: {
            essence: L("Это принцип Дирихле: рассмотрите самый неудачный вариант.", "Бул Дирихле принциби: эң ийгиликсиз вариантты караңыз."),
            focus: L(`В худшем случае из каждого цвета вынуто по ${k - 1} шаров (или все, если их меньше), и ещё ни одного цвета нет ${k} раз.`, `Эң начар учурда ар бир түстөн ${k - 1} топтон (же азыраак болсо, баары) алынган, жана азырынча бир да түс ${k} жолу жок.`),
            attention: L("Цвет, в котором шаров меньше нужного, нельзя дополнить: он даёт в худший случай все свои шары.", "Топтору керектүүдөн аз түстү толуктоого болбойт: ал эң начар учурга бардык топторун берет."),
            solution: L(
                `Худший случай: ${counts.map((c) => Math.min(c, k - 1)).join(" + ")} = ${value - 1} шаров без ${k} одного цвета. Следующий шар обязательно даёт ${k} одного цвета. Ответ: ${value}.`,
                `Эң начар учур: ${counts.map((c) => Math.min(c, k - 1)).join(" + ")} = ${value - 1} топ, бир түстөгү ${k} жок. Кийинки топ сөзсүз бир түстөгү ${k} ти берет. Жообу: ${value}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [wrong([counts.length * (k - 1) + 1], "Учтите цвета, в которых шаров меньше нужного: они не могут дать по $k - 1$ шару.", "Топтору керектүүдөн аз түстөрдү эске алыңыз: алар $k - 1$ топтон бере албайт.")]),
        problem: { solver: "sandan-pigeonhole", given: { k }, counts },
    });
};

/* ───────────── Tiling a board with cut cells ───────────── */

const dominoTiling: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const n = pick(rng, [4, 6, 8]);
    const variant = pick(rng, ["opposite", "same", "adjacent"] as const);
    const cells = variant === "opposite" ? [[1, 1], [n, n]] : variant === "same" ? [[1, 1], [1, n]] : [[1, 1], [1, 2]];
    // Opposite corners share a colour: the board loses two cells of one colour and cannot be tiled.
    const possible = variant !== "opposite";
    const where = {
        opposite: L("две противоположные угловые клетки", "эки карама-каршы бурчтагы клетка"),
        same: L("две угловые клетки одной стороны", "бир жактагы эки бурчтагы клетка"),
        adjacent: L("угловую клетку и соседнюю с ней", "бурчтагы клетка жана ага коңшу клетка"),
    }[variant];
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Из доски ${n}×${n} вырезали ${where.ru}. Можно ли оставшуюся часть разрезать на доминошки 1×2?`, `${n}×${n} тактадан ${where.ky} кесилип алынды. Калган бөлүгүн 1×2 доминолорго бөлүүгө болобу?`),
        intuition: {
            essence: L("Раскрасьте доску в шахматном порядке: каждая доминошка закрывает одну белую и одну чёрную клетку.", "Тактаны шахмат тартибинде боёңуз: ар бир домино бир ак жана бир кара клетканы жабат."),
            focus: L("Сравните, сколько белых и чёрных клеток осталось после вырезания.", "Кесилгенден кийин канча ак жана кара клетка калганын салыштырыңыз."),
            attention: L("Равенство цветов необходимо, но для ответа «да» нужно ещё показать разрезание.", "Түстөрдүн барабардыгы зарыл, бирок «ооба» жообу үчүн бөлүштүрүүнү да көрсөтүү керек."),
            solution: possible
                ? L(`Вырезанные клетки разного цвета, а разрезание строится явно: ${variant === "adjacent" ? "в первом ряду оставшиеся клетки разбиваются на пары, остальные ряды — горизонтальными доминошками" : `первый ряд без углов — ${n - 2} клеток, их пары; остальные ${n - 1} рядов — горизонтальными доминошками`}. Ответ: да.`,
                    `Кесилген клеткалар ар түрдүү түстө, жана бөлүштүрүү ачык курулат: ${variant === "adjacent" ? "биринчи катарда калган клеткалар жуптарга бөлүнөт, калган катарлар — горизонталдык доминолор менен" : `биринчи катар бурчтарсыз — ${n - 2} клетка, алардын жуптары; калган ${n - 1} катар — горизонталдык доминолор менен`}. Жообу: ооба.`)
                : L(`Противоположные угловые клетки одного цвета. Осталось на две клетки этого цвета меньше, чем другого, а каждая доминошка покрывает по одной клетке каждого цвета. Ответ: нет.`,
                    `Карама-каршы бурчтагы клеткалар бир түстө. Бул түстөгү клеткалар экинчисинен экиге аз калды, ал эми ар бир домино ар бир түстөн бирден клетканы жабат. Жообу: жок.`),
        },
        answer: yesNo(rng, possible, {
            yes: L("Вырезанные клетки разного цвета, и разрезание существует — его можно построить.", "Кесилген клеткалар ар түрдүү түстө, жана бөлүштүрүү бар — аны курууга болот."),
            no: L("Посчитайте цвета при шахматной раскраске: их числа не равны.", "Шахмат боёосунда түстөрдү санаңыз: алардын сандары барабар эмес."),
        }),
        problem: { solver: "sandan-domino", given: { n }, removed: cells },
        drawing: board(n, n, cells.map(([r, c]) => ({ at: [c - 1, n - r] as [number, number], fill: "cut" as const }))),
    });
};

/* ───────────── Regular graphs: everyone has k friends ───────────── */

const friends: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const n = int(rng, 5, 25);
    const k = int(rng, 2, n - 1);
    const possible = (n * k) % 2 === 0;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`В компании ${n} человек. Может ли оказаться, что каждый из них знаком ровно с ${k} другими?`, `Компанияда ${n} адам бар. Алардын ар бири башка так ${k} адам менен тааныш болушу мүмкүнбү?`),
        intuition: {
            essence: L("Сложите числа знакомых всех людей: каждое знакомство посчитано дважды.", "Бардык адамдардын тааныштарынын сандарын кошуңуз: ар бир таанышуу эки жолу эсептелген."),
            focus: L(`Сумма равна ${n}·${k} = ${n * k} и должна быть чётной.`, `Сумма ${n}·${k} = ${n * k} ке барабар жана жуп болушу керек.`),
            attention: L("Если сумма чётна, нужен пример: рассадите людей по кругу и познакомьте с ближайшими соседями.", "Эгер сумма жуп болсо, мисал керек: адамдарды тегерек кылып отургузуп, жакынкы коңшулары менен тааныштырыңыз."),
            solution: possible
                ? L(`${n * k} чётно. Пример: рассадим всех по кругу; ${k % 2 === 0 ? `каждый знаком с ${k / 2} соседями слева и ${k / 2} справа` : `каждый знаком с ${(k - 1) / 2} соседями с каждой стороны и с человеком напротив (${n} чётно)`}. Ответ: да.`,
                    `${n * k} жуп. Мисал: баарын тегерек кылып отургузабыз; ${k % 2 === 0 ? `ар бири сол жагындагы ${k / 2} жана оң жагындагы ${k / 2} коңшусу менен тааныш` : `ар бири ар бир жагындагы ${(k - 1) / 2} коңшусу жана каршысындагы адам менен тааныш (${n} жуп)`}. Жообу: ооба.`)
                : L(`Сумма чисел знакомых равна удвоенному числу знакомств, то есть чётна, а ${n}·${k} = ${n * k} нечётно. Ответ: нет.`,
                    `Тааныштардын сандарынын суммасы таанышуулардын эки эселенген санына барабар, башкача айтканда жуп, ал эми ${n}·${k} = ${n * k} так. Жообу: жок.`),
        },
        answer: yesNo(rng, possible, {
            yes: L("Сумма чисел знакомых чётна, и пример с рассадкой по кругу существует.", "Тааныштардын сандарынын суммасы жуп, жана тегерек отургузуу менен мисал бар."),
            no: L(`Сумма ${n}·${k} нечётна, а она должна равняться удвоенному числу знакомств.`, `${n}·${k} суммасы так, ал эми ал таанышуулардын эки эселенген санына барабар болушу керек.`),
        }),
        problem: { solver: "sandan-friends", given: { n, k } },
    });
};

/* ───────────── Invariant: replacing two numbers by their difference ───────────── */

const differenceGame: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const n = int(rng, 4, 9);
    const sum = (n * (n + 1)) / 2;
    const target = int(rng, 0, 3);
    const possible = target % 2 === sum % 2 && target <= n;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`На доске написаны числа 1, 2, …, ${n}. Разрешается стереть любые два числа и написать модуль их разности. Через ${n - 1} ${plural(n - 1, ["шаг", "шага", "шагов"])} осталось одно число. Может ли оно равняться ${target}?`, `Тактада 1, 2, …, ${n} сандары жазылган. Каалаган эки санды өчүрүп, алардын айырмасынын модулун жазууга болот. ${n - 1} кадамдан кийин бир сан калды. Ал ${target} гө барабар болушу мүмкүнбү?`),
        intuition: {
            essence: L("Ищите инвариант: что не меняется при замене $a, b$ на $|a - b|$?", "Инвариант издеңиз: $a, b$ ни $|a - b|$ ге алмаштырганда эмне өзгөрбөйт?"),
            focus: L("$a + b$ и $|a - b|$ одной чётности, поэтому чётность суммы всех чисел не меняется.", "$a + b$ жана $|a - b|$ бирдей жуптукта, ошондуктан бардык сандардын суммасынын жуптугу өзгөрбөйт."),
            attention: L(`Сумма вначале ${sum}. Если чётность подходит, нужно ещё показать, как получить число.`, `Башында сумма ${sum}. Эгер жуптук туура келсе, санды кантип алууну да көрсөтүү керек.`),
            solution: possible
                ? L(`Чётность совпадает (сумма ${sum}), и пример существует: например, разбейте числа на пары соседей $(k + 1, k)$ — разности дают единицы, которые затем попарно гасятся или складываются в нужное число. Ответ: да.`,
                    `Жуптук дал келет (сумма ${sum}), жана мисал бар: мисалы, сандарды коңшулардын $(k + 1, k)$ жуптарына бөлүңүз — айырмалар бирдиктерди берет, алар андан кийин жуптары менен жоюлат же керектүү санга чогулат. Жообу: ооба.`)
                : L(`Сумма ${sum} ${sum % 2 ? "нечётна" : "чётна"}, и последнее число той же чётности${target > n ? `; к тому же числа не превосходят ${n}` : ""}. ${target} не подходит. Ответ: нет.`,
                    `${sum} суммасы ${sum % 2 ? "так" : "жуп"}, жана акыркы сан ошол эле жуптукта${target > n ? `; мындан тышкары сандар ${n} дөн ашпайт` : ""}. ${target} туура келбейт. Жообу: жок.`),
        },
        answer: yesNo(rng, possible, {
            yes: L("Чётность подходит, и последовательность ходов существует.", "Жуптук туура келет, жана жүрүштөрдүн ырааты бар."),
            no: L("Чётность суммы — инвариант, а у числа другая чётность.", "Сумманын жуптугу — инвариант, ал эми сандын жуптугу башка."),
        }),
        problem: { solver: "sandan-difference", given: { n, target } },
    });
};

/* ───────────── Estimate and example: kings on a board ───────────── */

const kings: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const n = int(rng, 3, 9);
    const value = Math.ceil(n / 2) ** 2;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Какое наибольшее число королей можно расставить на доске ${n}×${n} так, чтобы никакие два не били друг друга?`, `${n}×${n} тактага эч бир экөө бири-бирин урбагыдай кылып эң көп дегенде канча король коюуга болот?`),
        intuition: {
            essence: L("Нужна оценка («больше нельзя») и пример («столько можно»).", "Баалоо («мындан көп болбойт») жана мисал («ушунча болот») керек."),
            focus: L("Разбейте доску на квадраты 2×2 (у края — меньше): в каждом может стоять не больше одного короля.", "Тактаны 2×2 квадраттарга бөлүңүз (четинде — кичинерээк): ар биринде бирден ашык король тура албайт."),
            attention: L("Пример: ставьте королей через клетку в каждом втором ряду.", "Мисал: ар бир экинчи катарда клетка аралатып король коюңуз."),
            solution: L(
                `Оценка: доска разбивается на ${Math.ceil(n / 2)}·${Math.ceil(n / 2)} = ${value} частей не больше 2×2, в каждой не больше одного короля. Пример: короли на клетках с нечётными номерами строки и столбца — их ровно ${value}. Ответ: ${value}.`,
                `Баалоо: такта 2×2 дан чоң эмес ${Math.ceil(n / 2)}·${Math.ceil(n / 2)} = ${value} бөлүккө бөлүнөт, ар биринде бирден ашык король жок. Мисал: катары жана мамычасы так номердеги клеткалардагы королдор — алар так ${value}. Жообу: ${value}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [wrong([Math.floor(n / 2) ** 2], "У доски нечётного размера края дают лишний ряд и столбец: части у края меньше 2×2.", "Так өлчөмдөгү тактанын чети ашыкча катар жана мамыча берет: четтеги бөлүктөр 2×2 дан кичине.")]),
        problem: { solver: "sandan-kings", given: { n } },
    });
};

/* ───────────── Lattice paths around a hole ───────────── */

const C = (n: number, k: number) => { let r = 1; for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i; return Math.round(r); };

const latticePaths: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const m = int(rng, 3, 7), n = int(rng, 3, 7);
    const bx = int(rng, 1, m - 1), by = int(rng, 1, n - 1);
    const total = C(m + n, m);
    const through = C(bx + by, bx) * C(m - bx + n - by, m - bx);
    const value = total - through;
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(
            `Муравей ползёт по линиям клетчатой сетки из точки $(0; 0)$ в точку $(${m}; ${n})$, каждый раз сдвигаясь на одну клетку вправо или вверх. Точка $(${bx}; ${by})$ закрыта. Сколько у муравья различных путей?`,
            `Кумурска тор сызыктары боюнча $(0; 0)$ чекитинен $(${m}; ${n})$ чекитине ар бир жолу бир клеткага оңго же өйдө жылып баратат. $(${bx}; ${by})$ чекити жабык. Кумурсканын канча ар түрдүү жолу бар?`,
        ),
        intuition: {
            essence: L(`Любой путь — это ${m + n} шагов, из которых ${m} вправо: всего $C_{${m + n}}^{${m}}$ путей.`, `Каалаган жол — ${m + n} кадам, алардын ${m} — оңго: баары $C_{${m + n}}^{${m}}$ жол.`),
            focus: L("Вычтите пути через закрытую точку: путь до неё, умноженный на путь от неё.", "Жабык чекит аркылуу өткөн жолдорду кемитиңиз: ага чейинки жолду андан кийинки жолго көбөйтүңүз."),
            attention: L("Число путей через точку — произведение, а не сумма: каждый первый отрезок сочетается с каждым вторым.", "Чекит аркылуу жолдордун саны — сумма эмес, көбөйтүндү: ар бир биринчи бөлүк ар бир экинчиси менен айкалышат."),
            solution: L(
                `Всего $C_{${m + n}}^{${m}} = ${total}$. Через $(${bx}; ${by})$: $C_{${bx + by}}^{${bx}}\\cdot C_{${m - bx + n - by}}^{${m - bx}} = ${through}$. Ответ: ${total} − ${through} = ${value}.`,
                `Баары $C_{${m + n}}^{${m}} = ${total}$. $(${bx}; ${by})$ аркылуу: $C_{${bx + by}}^{${bx}}\\cdot C_{${m - bx + n - by}}^{${m - bx}} = ${through}$. Жообу: ${total} − ${through} = ${value}.`,
            ),
        },
        answer: fieldsAnswer([{ value }], [wrong([total], "Не вычтены пути через закрытую точку.", "Жабык чекит аркылуу өткөн жолдор кемитилген жок."), wrong([total - C(bx + by, bx) - C(m - bx + n - by, m - bx)], "Пути через точку — произведение числа путей до неё и после неё.", "Чекит аркылуу жолдор — ага чейинки жана андан кийинки жолдордун сандарынын көбөйтүндүсү.")]),
        problem: { solver: "sandan-paths", given: { m, n, bx, by } },
        drawing: {
            view: [-0.6, -0.6, m + 0.6, n + 0.6],
            shapes: [
                // The streets the ant can walk along.
                ...Array.from({ length: m + 1 }, (_, x) => ({ kind: "line" as const, points: [[x, 0], [x, n]] as [number, number][] })),
                ...Array.from({ length: n + 1 }, (_, y) => ({ kind: "line" as const, points: [[0, y], [m, y]] as [number, number][] })),
                { kind: "point", at: [0, 0], label: "(0; 0)", place: "sw" },
                { kind: "point", at: [m, n], label: `(${m}; ${n})`, place: "ne" },
                { kind: "point", at: [bx, by], open: true, label: "×", place: "ne" },
            ],
        },
    });
};

/* ───────────── Digit sums ───────────── */

const digitSum: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const digits = pick(rng, [3, 4]);
    const S = int(rng, 3, digits * 4);
    const lo = 10 ** (digits - 1), hi = 10 ** digits - 1;
    let value = 0;
    for (let x = lo; x <= hi; x++) if (String(x).split("").reduce((a, d) => a + Number(d), 0) === S) value++;
    const wordRu = digits === 3 ? "трёхзначных" : "четырёхзначных";
    const wordKy = digits === 3 ? "үч орундуу" : "төрт орундуу";
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Сколько существует ${wordRu} чисел, сумма цифр которых равна ${S}?`, `Цифраларынын суммасы ${S} кө барабар болгон канча ${wordKy} сан бар?`),
        intuition: {
            essence: L("Число — это набор цифр $d_1, \\ldots, d_n$ с $d_1 \\ge 1$ и $d_i \\le 9$: ищем количество таких наборов с данной суммой.", "Сан — $d_1 \\ge 1$ жана $d_i \\le 9$ болгон $d_1, \\ldots, d_n$ цифралар жыйындысы: берилген суммадагы мындай жыйындылардын санын издейбиз."),
            focus: L("Замените $d_1$ на $d_1 - 1 \\ge 0$ и посчитайте разбиения «шарами и перегородками», затем исключите наборы с цифрой больше 9.", "$d_1$ ди $d_1 - 1 \\ge 0$ гө алмаштырып, «шарлар жана тосмолор» менен бөлүштүрүүлөрдү эсептеңиз, андан кийин 9дан чоң цифрасы бар жыйындыларды алып салыңыз."),
            attention: L("Цифра не больше 9: это ограничение важно при больших суммах.", "Цифра 9дан ашпайт: бул чектөө чоң суммаларда маанилүү."),
            solution: L(`Подсчёт с учётом ограничений (формула включений-исключений или аккуратный перебор по первой цифре) даёт ${value}. Ответ: ${value}.`, `Чектөөлөрдү эске алуу менен эсептөө (киргизүү-чыгаруу формуласы же биринчи цифра боюнча кылдат тандоо) ${value} берет. Жообу: ${value}.`),
        },
        answer: fieldsAnswer([{ value }]),
        problem: { solver: "sandan-digit-sum", given: { S }, digits },
    });
};

/* ───────────── gcd and lcm ───────────── */

const gcdLcmPairs: Generator = (id) => (seed) => {
    const rng = createRng(seed);
    const g = int(rng, 1, 12);
    const primes = shuffle(rng, [2, 3, 5, 7]).slice(0, int(rng, 1, 3));
    const m = primes.reduce((a, p) => a * p ** int(rng, 1, 2), 1);
    const l = g * m;
    const value = 2 ** (primes.length - 1);
    return task({
        taskTypeId: id, seed, difficulty: 3,
        prompt: L(`Сколько существует пар натуральных чисел $a \\le b$, у которых наибольший общий делитель равен ${g}, а наименьшее общее кратное равно ${l}?`, `Эң чоң жалпы бөлүүчүсү ${g}, ал эми эң кичине жалпы эселүүсү ${l} болгон $a \\le b$ натуралдык сандарынын канча жубу бар?`),
        intuition: {
            essence: L(`Запишите $a = ${g}x$, $b = ${g}y$ с взаимно простыми $x, y$: тогда $xy = \\dfrac{${l}}{${g}} = ${m}$.`, `$a = ${g}x$, $b = ${g}y$ деп жазыңыз, мында $x, y$ өз ара жөнөкөй: анда $xy = \\dfrac{${l}}{${g}} = ${m}$.`),
            focus: L(`Каждая степень простого из $${m}$ целиком уходит либо в $x$, либо в $y$.`, `$${m}$ дөгү жөнөкөй сандын ар бир даражасы толугу менен же $x$ ке, же $y$ ке кетет.`),
            attention: L("Пары $(x, y)$ и $(y, x)$ дают одну пару $a \\le b$.", "$(x, y)$ жана $(y, x)$ жуптары бир $a \\le b$ жубун берет."),
            solution: L(`В $${m}$ ${primes.length} ${plural(primes.length, ["простой делитель", "простых делителя", "простых делителей"])}: упорядоченных пар $2^{${primes.length}}$, неупорядоченных $2^{${primes.length - 1}} = ${value}$. Ответ: ${value}.`, `$${m}$ дө ${primes.length} жөнөкөй бөлүүчү бар: иреттелген жуптар $2^{${primes.length}}$, иреттелбеген $2^{${primes.length - 1}} = ${value}$. Жообу: ${value}.`),
        },
        answer: fieldsAnswer([{ value }], [wrong([2 ** primes.length], "Пары $a \\le b$ не упорядочены: $(x, y)$ и $(y, x)$ — одна пара.", "$a \\le b$ жуптары иреттелбеген: $(x, y)$ жана $(y, x)$ — бир жуп.")]),
        problem: { solver: "sandan-gcd-lcm", given: { g, l } },
    });
};

const sandan = (id: string, category: CategoryId, title: Localized, make: Generator): TaskType => ({
    id, subjectId: "math", gradeId: "sandan", source: { ru: "Олимпиада, областной и республиканский этапы" }, category, title, generate: make(id),
});

export const sandanTasks: TaskType[] = [
    sandan("sandan-power-remainder", "numbers", L("Остатки больших степеней", "Чоң даражалардын калдыктары"), powerRemainder),
    sandan("sandan-divisors", "numbers", L("Число делителей", "Бөлүүчүлөрдүн саны"), divisorCount),
    sandan("sandan-linear", "numbers", L("Линейное уравнение в целых числах", "Бүтүн сандардагы сызыктуу теңдеме"), linearSolutions),
    sandan("sandan-gcd-lcm", "numbers", L("НОД и НОК", "ЭЧЖБ жана ЭКЖЭ"), gcdLcmPairs),
    sandan("sandan-difference", "proofs", L("Инвариант: чётность суммы", "Инвариант: сумманын жуптугу"), differenceGame),
    sandan("sandan-domino", "proofs", L("Раскраска и доминошки", "Боёо жана домино"), dominoTiling),
    sandan("sandan-friends", "proofs", L("Знакомства и чётность", "Таанышуулар жана жуптук"), friends),
    sandan("sandan-pigeonhole", "combinatorics", L("Принцип Дирихле", "Дирихле принциби"), pigeonhole),
    sandan("sandan-kings", "combinatorics", L("Оценка и пример: короли", "Баалоо жана мисал: королдор"), kings),
    sandan("sandan-paths", "combinatorics", L("Пути по сетке", "Тор боюнча жолдор"), latticePaths),
    sandan("sandan-digit-sum", "combinatorics", L("Сумма цифр", "Цифралардын суммасы"), digitSum),
];
