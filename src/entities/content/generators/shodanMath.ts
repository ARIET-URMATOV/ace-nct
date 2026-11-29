import type { CategoryId, ChoiceQuestion, Localized, QuestionOption, TaskType } from "../model/types";
import { log, num } from "./format";
import { ru } from "./tsoomo/common";
import { createRng, int, pick, shuffle, type Rng } from "./random";

/** Text in Russian and Kyrgyz. */
const L = (ru: string, ky: string): Localized => ({ ru, ky });
/** A formula: the same in both languages. */
const f = (text: string): Localized => ({ ru: text, ky: text });

/* ───────────── ОРТ, часть I: сравнение величин ───────────── */

export type Relation = "А" | "Б" | "В" | "Г";

const relationText: Record<Relation, Localized> = {
    А: L("Величина в колонке А больше", "А тилкесиндеги чоңдук чоң"),
    Б: L("Величина в колонке Б больше", "Б тилкесиндеги чоңдук чоң"),
    В: L("Величины равны", "Чоңдуктар барабар"),
    Г: L("Невозможно определить", "Аныктоо мүмкүн эмес"),
};

const compareNumbers = (a: number, b: number): Relation => (a > b ? "А" : a < b ? "Б" : "В");

const COMPARISON_PROMPT = L("Сравните величины в колонках А и Б.", "А жана Б тилкелериндеги чоңдуктарды салыштырыңыз.");

const COMPARISON_SECTION: Localized = { ru: "ОРТ, основной тест, часть I: сравнение величин" };

interface ComparisonSpec {
    id: string;
    skillId: string;
    difficulty: 1 | 2 | 3;
    a: string;
    b: string;
    condition?: Localized;
    answer: Relation;
    hints: Localized[];
    solution: Localized;
    /** Explanations for specific wrong answers; the rest get a generic one. */
    wrong?: Partial<Record<Relation, Localized>>;
}

const genericWrong = (chosen: Relation, answer: Relation): Localized => {
    if (answer === "Г") {
        return L(
            "Соотношение зависит от значений переменных: подберите два допустимых значения, при которых ответ получается разным.",
            "Катыш өзгөрмөлөрдүн маанилерине көз каранды: жооп ар башка чыга турган эки жол берилген маанини тандаңыз.",
        );
    }
    if (chosen === "Г") {
        return L(
            "Здесь обе величины определены однозначно, поэтому их всегда можно сравнить. Ответ «Г» выбирают, только если при разных допустимых значениях соотношение меняется.",
            "Бул жерде эки чоңдук тең бир маанилүү аныкталган, ошондуктан аларды дайыма салыштырууга болот. «Г» жообу ар кандай жол берилген маанилерде катыш өзгөргөндө гана тандалат.",
        );
    }
    if (chosen === "В") return L("Величины не равны: вычислите обе и сравните результаты.", "Чоңдуктар барабар эмес: экөөнү тең эсептеп, натыйжаларды салыштырыңыз.");
    if (answer === "В") return L("Вычислите обе величины точно: они равны.", "Эки чоңдукту тең так эсептеңиз: алар барабар.");
    return L("Сравнение выполнено в обратную сторону: вычислите обе величины ещё раз.", "Салыштыруу тескери жакка жасалды: эки чоңдукту тең кайра эсептеңиз.");
};

const comparison = (spec: ComparisonSpec): ChoiceQuestion => ({
    id: spec.id,
    skillId: spec.skillId,
    difficulty: spec.difficulty,
    prompt: COMPARISON_PROMPT,
    columns: { a: f(spec.a), b: f(spec.b) },
    condition: spec.condition,
    options: (Object.keys(relationText) as Relation[]).map((r): QuestionOption => ({
        id: r,
        text: relationText[r],
        explanation: r === spec.answer ? undefined : spec.wrong?.[r] ?? genericWrong(r, spec.answer),
    })),
    correctOptionId: spec.answer,
    hints: spec.hints,
    solution: spec.solution,
});

/** Comparison answer phrased for the end of a solution, after "Значит," / "Демек,". */
const verdict: Record<Relation, Localized> = {
    А: L("величина в колонке А больше. Ответ: (А).", "А тилкесиндеги чоңдук чоң. Жообу: (А)."),
    Б: L("величина в колонке Б больше. Ответ: (Б).", "Б тилкесиндеги чоңдук чоң. Жообу: (Б)."),
    В: L("величины равны. Ответ: (В).", "чоңдуктар барабар. Жообу: (В)."),
    Г: L("сравнить величины невозможно. Ответ: (Г).", "чоңдуктарды салыштыруу мүмкүн эмес. Жообу: (Г)."),
};

/** A solution that ends with the verdict: "…. Значит, <verdict>" / "…. Демек, <verdict>". */
const concluded = (ru: string, ky: string, answer: Relation) =>
    L(`${ru} Значит, ${verdict[answer].ru}`, `${ky} Демек, ${verdict[answer].ky}`);

/** Fraction vs decimal. Denominators divide 1000, so every fraction is an exact decimal with at most 3 digits. */
const fractionDecimal = (taskId: string) => (seed: number): ChoiceQuestion => {
    const rng = createRng(seed);
    const q = pick(rng, [4, 5, 8, 20, 25, 40]);
    let p = int(rng, 1, 2 * q - 1);
    while (p % q === 0) p++;
    const exact = (p * 1000) / q; // thousandths, an integer
    const relation = pick(rng, ["А", "Б", "В"] as const);
    const delta = pick(rng, [1, 5, 10, 20, 50]);
    const decimal = relation === "В" ? exact : relation === "А" ? exact - delta : exact + delta;
    // Keep the decimal positive; fall back to equality for tiny fractions.
    const shown = decimal > 0 ? decimal : exact;
    const fractionInA = rng() < 0.5;
    const fraction = `${p}/${q}`;
    const decimalText = num(shown / 1000);
    const a = fractionInA ? fraction : decimalText;
    const b = fractionInA ? decimalText : fraction;
    const answer = fractionInA ? compareNumbers(exact, shown) : compareNumbers(shown, exact);

    return comparison({
        id: `gen:${taskId}:${seed}`,
        skillId: taskId,
        difficulty: 1,
        a,
        b,
        answer,
        hints: [
            L("Переведите обыкновенную дробь в десятичную: разделите числитель на знаменатель.", "Жай бөлчөктү ондук бөлчөккө айлантыңыз: алымды бөлүмгө бөлүңүз."),
            L(
                `${fraction} = ${num(exact / 1000)}. Теперь сравните десятичные дроби поразрядно.`,
                `${fraction} = ${num(exact / 1000)}. Эми ондук бөлчөктөрдү разряддар боюнча салыштырыңыз.`,
            ),
        ],
        solution: (() => {
            const order = `${num(Math.max(exact, shown) / 1000)} > ${num(Math.min(exact, shown) / 1000)}`;
            return L(
                `${fraction} = ${p} : ${q} = ${num(exact / 1000)}. Сравниваем ${num(exact / 1000)} и ${decimalText} поразрядно: ${exact === shown ? "числа совпадают" : order}, значит, ${verdict[answer].ru}`,
                `${fraction} = ${p} : ${q} = ${num(exact / 1000)}. ${num(exact / 1000)} жана ${decimalText} разряддар боюнча салыштырылат: ${exact === shown ? "сандар дал келет" : order}, демек, ${verdict[answer].ky}`,
            );
        })(),
        wrong: answer === "В" ? {
            А: L(`${fraction} = ${p} : ${q} = ${num(exact / 1000)}, то есть числа равны.`, `${fraction} = ${p} : ${q} = ${num(exact / 1000)}, башкача айтканда сандар барабар.`),
            Б: L(`${fraction} = ${p} : ${q} = ${num(exact / 1000)}, то есть числа равны.`, `${fraction} = ${p} : ${q} = ${num(exact / 1000)}, башкача айтканда сандар барабар.`),
        } : {
            В: L(
                `${fraction} = ${num(exact / 1000)}, а это не ${decimalText}: числа различаются в одном из разрядов после запятой.`,
                `${fraction} = ${num(exact / 1000)}, бул ${decimalText} эмес: сандар үтүрдөн кийинки разряддардын биринде айырмаланат.`,
            ),
        },
    });
};

/** Logarithms compared through the integers between which they lie. */
const logarithms = (taskId: string) => (seed: number): ChoiceQuestion => {
    const rng = createRng(seed);
    const id = `gen:${taskId}:${seed}`;
    const kind = pick(rng, ["swap", "equal", "interval"] as const);

    if (kind === "swap") {
        // log_a b vs log_b a with a < b: the first is > 1, the second is < 1.
        const [small, big] = shuffle(rng, [2, 3, 5, 7]).slice(0, 2).sort((x, y) => x - y);
        const bigFirst = rng() < 0.5;
        const a = bigFirst ? log(small, big) : log(big, small);
        const b = bigFirst ? log(big, small) : log(small, big);
        const answer: Relation = bigFirst ? "А" : "Б";
        return comparison({
            id, skillId: taskId, difficulty: 2, a, b, answer,
            hints: [
                L("Сравните каждый логарифм с единицей: logₐ x > 1, если x > a (при a > 1).", "Ар бир логарифмди бир менен салыштырыңыз: a > 1 болгондо, эгер x > a болсо, logₐ x > 1."),
                L(
                    `${log(small, big)} > 1, так как ${big} > ${small}; ${log(big, small)} < 1, так как ${small} < ${big}.`,
                    `${log(small, big)} > 1, анткени ${big} > ${small}; ${log(big, small)} < 1, анткени ${small} < ${big}.`,
                ),
            ],
            solution: concluded(
                `${log(small, big)} — показатель степени, в которую нужно возвести ${small}, чтобы получить ${big}; так как ${big} > ${small}¹, он больше 1. ${log(big, small)} меньше 1, так как ${small} < ${big}¹.`,
                `${log(small, big)} — ${big} санын алуу үчүн ${small} санын көтөрүү керек болгон даражанын көрсөткүчү; ${big} > ${small}¹ болгондуктан, ал 1ден чоң. ${small} < ${big}¹ болгондуктан, ${log(big, small)} 1ден кичине.`,
                answer,
            ),
            wrong: {
                Г: L(
                    "Логарифмы с конкретными основаниями и аргументами — это конкретные числа, их всегда можно сравнить.",
                    "Негиздери жана аргументтери конкреттүү болгон логарифмдер — конкреттүү сандар, аларды дайыма салыштырууга болот.",
                ),
                [answer === "А" ? "Б" : "А"]: L(
                    "Сравните оба логарифма с единицей: логарифм больше 1, когда аргумент больше основания.",
                    "Эки логарифмди тең бир менен салыштырыңыз: аргумент негизден чоң болгондо логарифм 1ден чоң.",
                ),
            },
        });
    }

    const bases = shuffle(rng, [2, 3, 5]).slice(0, 2);
    const k = int(rng, 2, 3);
    if (kind === "equal") {
        // log_a a^k vs log_c c^k — both equal k.
        const [x, y] = bases;
        return comparison({
            id, skillId: taskId, difficulty: 2,
            a: log(x, x ** k), b: log(y, y ** k), answer: "В",
            hints: [
                L("Представьте аргумент каждого логарифма как степень его основания.", "Ар бир логарифмдин аргументин анын негизинин даражасы катары жазыңыз."),
                f(`${x ** k} = ${x}^${k}, ${y ** k} = ${y}^${k}.`),
            ],
            solution: concluded(
                `${log(x, x ** k)} = ${k}, так как ${x}^${k} = ${x ** k}; ${log(y, y ** k)} = ${k}, так как ${y}^${k} = ${y ** k}.`,
                `${log(x, x ** k)} = ${k}, анткени ${x}^${k} = ${x ** k}; ${log(y, y ** k)} = ${k}, анткени ${y}^${k} = ${y ** k}.`,
                "В",
            ),
            wrong: { Г: L("Оба логарифма вычисляются точно: это конкретные числа.", "Эки логарифм тең так эсептелет: булар конкреттүү сандар.") },
        });
    }

    // log_a x with a^k < x < a^(k+1) (strictly between k and k+1) vs an exact log_c c^m, m = k or k + 1.
    const [baseA, baseB] = bases;
    const x = int(rng, baseA ** k + 1, baseA ** (k + 1) - 1);
    const m = pick(rng, [k, k + 1]);
    const exactInA = rng() < 0.5;
    const between = log(baseA, x);
    const exact = log(baseB, baseB ** m);
    // between is in (k, k+1): it is greater than k and less than k+1.
    const betweenBigger = m === k;
    const answer: Relation = exactInA ? (betweenBigger ? "Б" : "А") : (betweenBigger ? "А" : "Б");
    return comparison({
        id, skillId: taskId, difficulty: 2,
        a: exactInA ? exact : between,
        b: exactInA ? between : exact,
        answer,
        hints: [
            L(
                `Найдите, между какими целыми числами лежит ${between}: ${baseA}^${k} = ${baseA ** k}, ${baseA}^${k + 1} = ${baseA ** (k + 1)}.`,
                `${between} кайсы бүтүн сандардын ортосунда жатканын табыңыз: ${baseA}^${k} = ${baseA ** k}, ${baseA}^${k + 1} = ${baseA ** (k + 1)}.`,
            ),
            L(`${exact} = ${m}, так как ${baseB}^${m} = ${baseB ** m}.`, `${exact} = ${m}, анткени ${baseB}^${m} = ${baseB ** m}.`),
        ],
        solution: concluded(
            `${baseA ** k} < ${x} < ${baseA ** (k + 1)}, поэтому ${k} < ${between} < ${k + 1}. ${exact} = ${m}.`,
            `${baseA ** k} < ${x} < ${baseA ** (k + 1)}, ошондуктан ${k} < ${between} < ${k + 1}. ${exact} = ${m}.`,
            answer,
        ),
        wrong: {
            В: L(
                `${between} не целое число, так как ${x} не является степенью числа ${baseA}, а ${exact} = ${m}.`,
                `${between} бүтүн сан эмес, анткени ${x} саны ${baseA} санынын даражасы эмес, ал эми ${exact} = ${m}.`,
            ),
        },
    });
};

interface Operation {
    /** As written in the task. */
    rule: string;
    /** The same rule with every multiplication spelled out, for substituting numbers. */
    template: string;
    apply: (a: number, b: number) => number;
}

export const operations: Operation[] = [
    { rule: "(a + b)(a − b)", template: "(a + b) · (a − b)", apply: (a, b) => (a + b) * (a - b) },
    { rule: "a² − b", template: "a² − b", apply: (a, b) => a * a - b },
    { rule: "2a − b²", template: "2 · a − b²", apply: (a, b) => 2 * a - b * b },
    { rule: "ab − a", template: "a · b − a", apply: (a, b) => a * b - a },
    { rule: "(a − b)²", template: "(a − b)²", apply: (a, b) => (a - b) ** 2 },
    { rule: "a + 2b", template: "a + 2 · b", apply: (a, b) => a + 2 * b },
];

/** Puts numbers into an operation template; negative numbers go in brackets. */
export const substitute = (template: string, a: number, b: number) => {
    const value = (n: number) => (n < 0 ? `(${num(n)})` : num(n));
    return template.replace(/[ab]/g, (v) => value(v === "a" ? a : b));
};

/** A new operation defined in the task, as in the ОРТ brochure (a ⊗ b = (a + b)(a − b)). */
const newOperation = (taskId: string) => (seed: number): ChoiceQuestion => {
    const rng = createRng(seed);
    const op = pick(rng, operations);
    const symbol = pick(rng, ["⊗", "∗", "∆", "⊕"]);
    const [x, y] = shuffle(rng, [-3, -2, -1, 1, 2, 3, 4, 5]).slice(0, 2);
    const left = op.apply(x, y);
    const swap = rng() < 0.5;
    const right = swap ? op.apply(y, x) : left + pick(rng, [-2, -1, 0, 0, 1, 2]);
    const expr = (a: number, b: number) => `${num(a)} ${symbol} ${num(b)}`;
    const columnB = swap ? expr(y, x) : num(right);
    const answer = compareNumbers(left, right);

    return comparison({
        id: `gen:${taskId}:${seed}`,
        skillId: taskId,
        difficulty: 1,
        a: expr(x, y),
        b: columnB,
        condition: L(
            `Для любых чисел a и b операция ${symbol} определена так: a ${symbol} b = ${op.rule}.`,
            `Каалаган a жана b сандары үчүн ${symbol} амалы мындай аныкталган: a ${symbol} b = ${op.rule}.`,
        ),
        answer,
        hints: [
            L("Подставьте в правую часть определения первое число вместо a и второе вместо b.", "Аныктаманын оң бөлүгүнө a'нын ордуна биринчи санды, b'нин ордуна экинчи санды коюңуз."),
            f(`${expr(x, y)} = ${num(left)}.`),
        ],
        solution: (() => {
            const steps = `${expr(x, y)} = ${substitute(op.template, x, y)} = ${num(left)}${swap ? `; ${expr(y, x)} = ${substitute(op.template, y, x)} = ${num(right)}` : ""}.`;
            return L(
                `${steps} Сравниваем ${num(left)} и ${num(right)}: ${verdict[answer].ru}`,
                `${steps} ${num(left)} жана ${num(right)} салыштырылат: ${verdict[answer].ky}`,
            );
        })(),
        wrong: swap && answer !== "В"
            ? {
                [answer === "А" ? "Б" : "А"]: L(
                    "Порядок важен: a — это число слева от знака операции, b — справа. Проверьте подстановку.",
                    "Тартип маанилүү: a — амалдын белгисинен сол жактагы сан, b — оң жактагы сан. Коюуну текшериңиз.",
                ),
            }
            : undefined,
    });
};

/** A comparison whose answer depends on a condition; samples let the tests verify the answer. */
export interface ConditionCase {
    a: string;
    b: string;
    condition: Localized;
    answer: Relation;
    why: Localized;
    /** For tests: random admissible values and both quantities as functions of them. */
    sample: (rng: Rng) => number[];
    valueA: (v: number[]) => number;
    valueB: (v: number[]) => number;
}

const uniform = (rng: Rng, min: number, max: number) => min + rng() * (max - min);

export const conditionCases = (k: number): ConditionCase[] => {
    // "1x" is written as "x".
    const kx = k === 1 ? "x" : `${k}x`;
    return [
        {
            a: "x²", b: kx, condition: L("x — любое действительное число", "x — каалаган чыныгы сан"), answer: "Г",
            why: L(
                `x² − ${kx} = x(x − ${k}): при x = ${2 * k} это больше нуля, при x = ${num(k / 2)} — меньше. Соотношение зависит от x.`,
                `x² − ${kx} = x(x − ${k}): x = ${2 * k} болгондо бул нөлдөн чоң, x = ${num(k / 2)} болгондо — кичине. Катыш x'ке көз каранды.`,
            ),
            sample: (r) => [uniform(r, -10, 10)], valueA: ([x]) => x * x, valueB: ([x]) => k * x,
        },
        {
            a: "x²", b: kx, condition: f(`x > ${k}`), answer: "А",
            why: L(
                `x² − ${kx} = x(x − ${k}) > 0 при x > ${k}, так как оба множителя положительны.`,
                `x > ${k} болгондо x² − ${kx} = x(x − ${k}) > 0, анткени эки көбөйтүүчү тең оң.`,
            ),
            sample: (r) => [uniform(r, k + 0.001, k + 20)], valueA: ([x]) => x * x, valueB: ([x]) => k * x,
        },
        {
            a: "x²", b: kx, condition: f(`0 < x < ${k}`), answer: "Б",
            why: L(
                `x² − ${kx} = x(x − ${k}) < 0 при 0 < x < ${k}: первый множитель положителен, второй отрицателен.`,
                `0 < x < ${k} болгондо x² − ${kx} = x(x − ${k}) < 0: биринчи көбөйтүүчү оң, экинчиси терс.`,
            ),
            sample: (r) => [uniform(r, 0.001, k - 0.001)], valueA: ([x]) => x * x, valueB: ([x]) => k * x,
        },
        {
            a: `x² + ${k * k}`, b: `${2 * k}x`, condition: L("x — любое действительное число", "x — каалаган чыныгы сан"), answer: "Г",
            why: L(
                `x² + ${k * k} − ${2 * k}x = (x − ${k})² ≥ 0: при x = ${k} величины равны, при остальных x величина в колонке А больше.`,
                `x² + ${k * k} − ${2 * k}x = (x − ${k})² ≥ 0: x = ${k} болгондо чоңдуктар барабар, x'тин калган маанилеринде А тилкесиндеги чоңдук чоң.`,
            ),
            sample: (r) => [r() < 0.3 ? k : uniform(r, -10, 10)], valueA: ([x]) => x * x + k * k, valueB: ([x]) => 2 * k * x,
        },
        {
            a: `x² + ${k * k}`, b: `${2 * k}x`, condition: f(`x ≠ ${k}`), answer: "А",
            why: L(`x² + ${k * k} − ${2 * k}x = (x − ${k})² > 0 при x ≠ ${k}.`, `x ≠ ${k} болгондо x² + ${k * k} − ${2 * k}x = (x − ${k})² > 0.`),
            sample: (r) => [uniform(r, -10, 10) + (r() < 0.5 ? 0.001 : 0)], valueA: ([x]) => x * x + k * k, valueB: ([x]) => 2 * k * x,
        },
        {
            a: `${k}/x`, b: "x", condition: f(`x > ${Math.ceil(Math.sqrt(k))}`), answer: "Б",
            why: L(
                `При x > ${Math.ceil(Math.sqrt(k))} выполняется x² > ${k}, поэтому ${k}/x < x.`,
                `x > ${Math.ceil(Math.sqrt(k))} болгондо x² > ${k}, ошондуктан ${k}/x < x.`,
            ),
            sample: (r) => [uniform(r, Math.ceil(Math.sqrt(k)) + 0.001, 30)], valueA: ([x]) => k / x, valueB: ([x]) => x,
        },
        {
            a: "|x| + x", b: "0", condition: L("x — любое действительное число", "x — каалаган чыныгы сан"), answer: "Г",
            why: L(
                "При x ≤ 0 сумма |x| + x равна 0, при x > 0 она больше 0. Соотношение зависит от x.",
                "x ≤ 0 болгондо |x| + x суммасы 0гө барабар, x > 0 болгондо 0дөн чоң. Катыш x'ке көз каранды.",
            ),
            sample: (r) => [uniform(r, -10, 10)], valueA: ([x]) => Math.abs(x) + x, valueB: () => 0,
        },
        {
            a: "|x| + x", b: "0", condition: f("x < 0"), answer: "В",
            why: L("При x < 0 модуль |x| = −x, поэтому |x| + x = −x + x = 0.", "x < 0 болгондо |x| = −x, ошондуктан |x| + x = −x + x = 0."),
            sample: (r) => [uniform(r, -10, -0.001)], valueA: ([x]) => Math.abs(x) + x, valueB: () => 0,
        },
        {
            a: "sin α + cos β", b: "−2", condition: L("α и β — любые действительные числа", "α жана β — каалаган чыныгы сандар"), answer: "Г",
            why: L(
                "−1 ≤ sin α ≤ 1 и −1 ≤ cos β ≤ 1, поэтому −2 ≤ sin α + cos β ≤ 2. Сумма может быть равна −2 (α = −π/2, β = π) или больше −2.",
                "−1 ≤ sin α ≤ 1 жана −1 ≤ cos β ≤ 1, ошондуктан −2 ≤ sin α + cos β ≤ 2. Сумма −2ге барабар (α = −π/2, β = π) же −2ден чоң болушу мүмкүн.",
            ),
            sample: (r) => [r() < 0.3 ? -Math.PI / 2 : uniform(r, -7, 7), r() < 0.3 ? Math.PI : uniform(r, -7, 7)],
            valueA: ([a, b]) => Math.sin(a) + Math.cos(b), valueB: () => -2,
        },
        {
            a: "sin α + cos β", b: String(k + 2), condition: L("α и β — любые действительные числа", "α жана β — каалаган чыныгы сандар"), answer: "Б",
            why: L(`sin α + cos β ≤ 1 + 1 = 2 < ${k + 2} при любых α и β.`, `Каалаган α жана β үчүн sin α + cos β ≤ 1 + 1 = 2 < ${k + 2}.`),
            sample: (r) => [uniform(r, -7, 7), uniform(r, -7, 7)], valueA: ([a, b]) => Math.sin(a) + Math.cos(b), valueB: () => k + 2,
        },
    ];
};

const conditional = (taskId: string) => (seed: number): ChoiceQuestion => {
    const rng = createRng(seed);
    const k = int(rng, 1, 5);
    const c = pick(rng, conditionCases(k));
    return comparison({
        id: `gen:${taskId}:${seed}`,
        skillId: taskId,
        difficulty: 3,
        a: c.a,
        b: c.b,
        condition: c.condition,
        answer: c.answer,
        hints: [
            L("Перенесите всё в одну часть: рассмотрите разность величин из колонок А и Б.", "Баарын бир бөлүккө өткөрүңүз: А жана Б тилкелериндеги чоңдуктардын айырмасын карап чыгыңыз."),
            L(
                "Определите знак разности при всех значениях из условия. Если знак бывает разным или разность может быть равна нулю, ответ — (Г).",
                "Шарттагы бардык маанилерде айырманын белгисин аныктаңыз. Эгер белги ар кандай болсо же айырма нөлгө барабар болушу мүмкүн болсо, жооп — (Г).",
            ),
        ],
        solution: concluded(c.why.ru, c.why.ky!, c.answer),
    });
};

/* ───────────── ОРТ, часть II: выбор ответа из пяти ───────────── */

const PART_TWO_SECTION: Localized = { ru: "ОРТ, основной тест, часть II: выбор ответа" };
const LETTERS = ["А", "Б", "В", "Г", "Д"] as const;

/** Five numeric options listed in ascending order, as in the ОРТ booklet. */
const numericOptions = (values: number[], correct: number, explain: (v: number) => Localized, unit = "") => {
    const sorted = [...values].sort((x, y) => x - y);
    const options: QuestionOption[] = sorted.map((v, i) => ({
        id: LETTERS[i],
        text: f(`${num(v)}${unit}`),
        explanation: v === correct ? undefined : explain(v),
    }));
    return { options, correctOptionId: LETTERS[sorted.indexOf(correct)] };
};

/** Mean of a frequency table: "which value is closest to the mean?", as in the ОРТ booklet. */
const meanFromTable = (taskId: string) => (seed: number): ChoiceQuestion => {
    const rng = createRng(seed);
    const scores = [2, 3, 4, 5];
    let counts: number[];
    let total: number;
    let sum: number;
    // Avoid a mean exactly halfway between two options (e.g. 3,25): the closest option must be unique.
    do {
        counts = scores.map(() => int(rng, 1, 10));
        total = counts.reduce((s, c) => s + c, 0);
        sum = counts.reduce((s, c, i) => s + c * scores[i], 0);
    } while ((2 * ((10 * sum) % total)) === total);

    const mean = sum / total;
    const closest = Math.round(mean * 10) / 10;
    const position = int(rng, 0, 4);
    const values = [0, 1, 2, 3, 4].map((i) => Math.round((closest + (i - position) / 10) * 10) / 10);
    const unweighted = (2 + 3 + 4 + 5) / 4;

    return {
        id: `gen:${taskId}:${seed}`,
        skillId: taskId,
        difficulty: 2,
        prompt: L(
            `В таблице показано распределение баллов на экзамене, который сдавали ${total} ${ru(total, ["студент", "студента", "студентов"])}. Какое из чисел наиболее близко к среднему арифметическому экзаменационных баллов?`,
            `Таблицада ${total} студент тапшырган экзамендеги баллдардын бөлүштүрүлүшү көрсөтүлгөн. Кайсы сан экзамендик баллдардын орточо арифметикалык маанисине эң жакын?`,
        ),
        table: {
            columns: [L("Балл", "Балл"), L("Число студентов", "Студенттердин саны")],
            rows: scores.map((s, i) => [String(s), String(counts[i])]),
        },
        ...numericOptions(values, closest, (v) =>
            v === unweighted
                ? L(
                    "Это среднее самих баллов 2, 3, 4 и 5 без учёта того, сколько студентов получили каждый балл. Каждый балл нужно умножить на число студентов.",
                    "Бул 2, 3, 4 жана 5 баллдарынын өзүнүн орточосу, ар бир баллды канча студент алганы эсепке алынган эмес. Ар бир баллды студенттердин санына көбөйтүү керек.",
                )
                : L(
                    `Среднее равно ${sum}/${total} ≈ ${num(Math.round(mean * 1000) / 1000)}, поэтому ближайшее значение — ${num(closest)}, а не ${num(v)}.`,
                    `Орточо маани ${sum}/${total} ≈ ${num(Math.round(mean * 1000) / 1000)}, ошондуктан эң жакын маани — ${num(closest)}, ${num(v)} эмес.`,
                ),
        ),
        hints: [
            L(
                "Среднее арифметическое = сумма всех баллов / число студентов. Каждый балл встречается столько раз, сколько студентов его получили.",
                "Орточо арифметикалык маани = бардык баллдардын суммасы / студенттердин саны. Ар бир балл аны канча студент алса, ошончо жолу кездешет.",
            ),
            L(
                `Сумма баллов: ${scores.map((s, i) => `${s} · ${counts[i]}`).join(" + ")} = ${sum}.`,
                `Баллдардын суммасы: ${scores.map((s, i) => `${s} · ${counts[i]}`).join(" + ")} = ${sum}.`,
            ),
        ],
        solution: L(
            `Сумма баллов: ${scores.map((s, i) => `${s} · ${counts[i]}`).join(" + ")} = ${sum}. Среднее: ${sum} / ${total} ≈ ${num(Math.round(mean * 1000) / 1000)}. Ближайшее из чисел — ${num(closest)}.`,
            `Баллдардын суммасы: ${scores.map((s, i) => `${s} · ${counts[i]}`).join(" + ")} = ${sum}. Орточо маани: ${sum} / ${total} ≈ ${num(Math.round(mean * 1000) / 1000)}. Сандардын ичинен эң жакыны — ${num(closest)}.`,
        ),
    };
};

/** Two successive percentage changes. */
const twoStepPercent = (taskId: string) => (seed: number): ChoiceQuestion => {
    const rng = createRng(seed);
    const [p, q] = [pick(rng, [10, 20, 25, 30, 40, 50]), pick(rng, [10, 20, 25, 30, 40, 50])];
    const correct = ((100 + p) * (100 - q)) / 100;
    const added = 100 + p - q;
    const swapped = ((100 - p) * (100 + q)) / 100;
    const wrongSign = 100 + p - q + (p * q) / 100;

    const explanations = new Map<number, Localized>([
        [added, L(
            `Проценты нельзя просто сложить: снижение на ${q}% считается от уже повышенной цены, а не от первоначальной.`,
            `Пайыздарды жөн эле кошууга болбойт: ${q}% төмөндөтүү баштапкы баадан эмес, көтөрүлгөн баадан эсептелет.`,
        )],
        [swapped, L(
            "Перепутаны направления изменений: сначала цену повысили, затем снизили.",
            "Өзгөрүүлөрдүн багыттары чаташып калган: адегенде баа көтөрүлүп, андан кийин төмөндөтүлгөн.",
        )],
        [wrongSign, L(
            `Знак последнего слагаемого: (100 + ${p})(100 − ${q})/100 = 100 + ${p} − ${q} − ${p}·${q}/100.`,
            `Акыркы кошулуучунун белгиси: (100 + ${p})(100 − ${q})/100 = 100 + ${p} − ${q} − ${p}·${q}/100.`,
        )],
    ]);
    const values = [correct];
    for (const v of [added, swapped, wrongSign, correct - 5, correct + 5, correct - 10, correct + 10]) {
        if (values.length === 5) break;
        if (v > 0 && !values.includes(v)) values.push(v);
    }

    return {
        id: `gen:${taskId}:${seed}`,
        skillId: taskId,
        difficulty: 2,
        prompt: L(
            `Цену товара сначала повысили на ${p}%, а затем снизили на ${q}%. Сколько процентов от первоначальной цены составляет новая цена?`,
            `Товардын баасын адегенде ${p}% көтөрүп, андан кийин ${q}% төмөндөтүштү. Жаңы баа баштапкы баанын канча пайызын түзөт?`,
        ),
        ...numericOptions(values, correct, (v) => explanations.get(v) ?? L(
            `Новая цена составляет ${num(correct)}% от первоначальной: (100 + ${p})/100 · (100 − ${q})/100 · 100%.`,
            `Жаңы баа баштапкы баанын ${num(correct)}% түзөт: (100 + ${p})/100 · (100 − ${q})/100 · 100%.`,
        ), "%"),
        hints: [
            L(
                `Повышение на ${p}% — это умножение цены на ${num((100 + p) / 100)}, снижение на ${q}% — умножение на ${num((100 - q) / 100)}.`,
                `${p}% көтөрүү — бааны ${num((100 + p) / 100)} санына көбөйтүү, ${q}% төмөндөтүү — ${num((100 - q) / 100)} санына көбөйтүү.`,
            ),
            f(`${num((100 + p) / 100)} · ${num((100 - q) / 100)} = ${num(correct / 100)}.`),
        ],
        solution: L(
            `Пусть первоначальная цена равна 100%. После повышения: 100 · ${num((100 + p) / 100)} = ${num(100 + p)}%. После снижения: ${num(100 + p)} · ${num((100 - q) / 100)} = ${num(correct)}%.`,
            `Баштапкы баа 100% болсун. Көтөрүлгөндөн кийин: 100 · ${num((100 + p) / 100)} = ${num(100 + p)}%. Төмөндөтүлгөндөн кийин: ${num(100 + p)} · ${num((100 - q) / 100)} = ${num(correct)}%.`,
        ),
    };
};

/* ───────────── Task types ───────────── */

interface TypeIntuition {
    essence: Localized;
    focus: Localized;
    attention: Localized;
}

/** Every generated question gets the task type's intuition as hints and as the explanation. */
const withIntuition = (make: (taskId: string) => (seed: number) => ChoiceQuestion, intuition: TypeIntuition) => (taskId: string) => {
    const generate = make(taskId);
    const parts = intuition;
    return (seed: number): ChoiceQuestion => ({
        ...generate(seed),
        hints: [parts.essence, parts.focus, parts.attention],
        intuition: parts,
    });
};

const shodan = (id: string, source: Localized, category: CategoryId, title: Localized, intuition: TypeIntuition, make: (taskId: string) => (seed: number) => ChoiceQuestion): TaskType => ({
    id,
    subjectId: "math",
    gradeId: "shodan",
    source,
    category,
    title,
    generate: withIntuition(make, intuition)(id),
});

export const shodanMathTasks: TaskType[] = [
    shodan("ort-compare-fractions", COMPARISON_SECTION, "comparison", L("Обыкновенная и десятичная дробь", "Жай жана ондук бөлчөк"), {
        essence: L("Сравниваются два числа, записанные в разной форме.", "Ар кандай формада жазылган эки сан салыштырылат."),
        focus: L(
            "Приведите обе величины к одной форме: разделите числитель на знаменатель и сравните десятичные дроби поразрядно.",
            "Эки чоңдукту бир формага келтириңиз: алымды бөлүмгө бөлүп, ондук бөлчөктөрдү разряддар боюнча салыштырыңыз.",
        ),
        attention: L(
            "Конкретные числа всегда можно сравнить, поэтому ответ (Г) здесь невозможен.",
            "Конкреттүү сандарды дайыма салыштырууга болот, ошондуктан бул жерде (Г) жообу мүмкүн эмес.",
        ),
    }, fractionDecimal),
    shodan("ort-compare-logarithms", COMPARISON_SECTION, "comparison", L("Логарифмы", "Логарифмдер"), {
        essence: L(
            "Логарифмы почти никогда не вычисляются точно, но их можно зажать между соседними целыми числами.",
            "Логарифмдер дээрлик эч качан так эсептелбейт, бирок аларды коңшу бүтүн сандардын ортосуна кысып коюуга болот.",
        ),
        focus: L(
            "$\\log_a x = k$, если $a^k = x$. Если $a^k < x < a^{k+1}$, то $k < \\log_a x < k + 1$. Сравните оценки.",
            "Эгер $a^k = x$ болсо, $\\log_a x = k$. Эгер $a^k < x < a^{k+1}$ болсо, анда $k < \\log_a x < k + 1$. Баалоолорду салыштырыңыз.",
        ),
        attention: L(
            "При $a > 1$ логарифм больше $1$, когда аргумент больше основания, и меньше $1$, когда меньше.",
            "$a > 1$ болгондо аргумент негизден чоң болсо, логарифм $1$ден чоң, кичине болсо — $1$ден кичине.",
        ),
    }, logarithms),
    shodan("ort-compare-operation", COMPARISON_SECTION, "comparison", L("Новая операция", "Жаңы амал"), {
        essence: L(
            "В условии определена незнакомая операция — это просто формула, в которую нужно подставить числа.",
            "Шартта тааныш эмес амал аныкталган — бул жөн гана сандарды коюу керек болгон формула.",
        ),
        focus: L(
            "Подставьте первое число вместо $a$, второе — вместо $b$, вычислите обе величины и сравните.",
            "Биринчи санды $a$'нын ордуна, экинчисин $b$'нин ордуна коюп, эки чоңдукту тең эсептеп, салыштырыңыз.",
        ),
        attention: L(
            "Порядок чисел важен: $2 \\otimes 3$ и $3 \\otimes 2$ обычно не равны. Отрицательные числа подставляйте в скобках.",
            "Сандардын тартиби маанилүү: $2 \\otimes 3$ жана $3 \\otimes 2$ адатта барабар эмес. Терс сандарды кашаага алып коюңуз.",
        ),
    }, newOperation),
    shodan("ort-compare-condition", COMPARISON_SECTION, "comparison", L("Величины с условием", "Шарты бар чоңдуктар"), {
        essence: L(
            "Величины зависят от переменной, и ответ зависит от того, какие значения она может принимать.",
            "Чоңдуктар өзгөрмөгө көз каранды, ал эми жооп өзгөрмө кандай маанилерди ала аларына көз каранды.",
        ),
        focus: L(
            "Составьте разность А − Б, упростите её (вынесите множитель, выделите полный квадрат) и определите её знак при всех допустимых значениях.",
            "А − Б айырмасын түзүп, аны жөнөкөйлөтүңүз (көбөйтүүчүнү кашаанын сыртына чыгарыңыз, толук квадратты бөлүп алыңыз) жана бардык жол берилген маанилерде анын белгисин аныктаңыз.",
        ),
        attention: L(
            "Если знак меняется или разность может стать нулём, ответ (Г). Проверьте двумя конкретными значениями.",
            "Эгер белги өзгөрсө же айырма нөл болушу мүмкүн болсо, жооп (Г). Эки конкреттүү маани менен текшериңиз.",
        ),
    }, conditional),
    shodan("ort-mean-table", PART_TWO_SECTION, "combinatorics", L("Среднее арифметическое по таблице", "Таблица боюнча орточо арифметикалык маани"), {
        essence: L(
            "Среднее по таблице частот: каждое значение встречается столько раз, сколько указано в таблице.",
            "Жыштыктар таблицасы боюнча орточо маани: ар бир маани таблицада көрсөтүлгөн сандай жолу кездешет.",
        ),
        focus: L(
            "Умножьте каждое значение на его частоту, сложите и разделите на общее число.",
            "Ар бир маанини анын жыштыгына көбөйтүп, кошуп, жалпы санга бөлүңүз.",
        ),
        attention: L(
            "Среднее самих значений без учёта частот — типичная ошибка.",
            "Жыштыктарды эсепке албай, маанилердин өзүнүн орточосун алуу — типтүү ката.",
        ),
    }, meanFromTable),
    shodan("ort-percent-two-step", PART_TWO_SECTION, "word", L("Последовательное изменение в процентах", "Пайыз менен удаалаш өзгөрүү"), {
        essence: L("Два изменения подряд в процентах — это последовательное умножение.", "Пайыз менен катары менен болгон эки өзгөрүү — бул удаалаш көбөйтүү."),
        focus: L(
            "Повышение на $p\\%$ — умножение на $(1 + p/100)$, снижение на $q\\%$ — на $(1 - q/100)$. Перемножьте коэффициенты.",
            "$p\\%$ көтөрүү — $(1 + p/100)$ санына көбөйтүү, $q\\%$ төмөндөтүү — $(1 - q/100)$ санына көбөйтүү. Коэффициенттерди көбөйтүңүз.",
        ),
        attention: L(
            "Проценты нельзя складывать: второе изменение берётся от уже изменённой величины.",
            "Пайыздарды кошууга болбойт: экинчи өзгөрүү мурунтан өзгөргөн чоңдуктан алынат.",
        ),
    }, twoStepPercent),
];
