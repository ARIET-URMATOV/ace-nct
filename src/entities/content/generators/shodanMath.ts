import type { CategoryId, ChoiceQuestion, Localized, QuestionOption, TaskType } from "../model/types";
import { log, num } from "./format";
import { createRng, int, pick, shuffle, type Rng } from "./random";

const t = (ru: string): Localized => ({ ru });

/* ───────────── ОРТ, часть I: сравнение величин ───────────── */

export type Relation = "А" | "Б" | "В" | "Г";

const relationText: Record<Relation, string> = {
    А: "Величина в колонке А больше",
    Б: "Величина в колонке Б больше",
    В: "Величины равны",
    Г: "Невозможно определить",
};

const compareNumbers = (a: number, b: number): Relation => (a > b ? "А" : a < b ? "Б" : "В");

const COMPARISON_PROMPT = t("Сравните величины в колонках А и Б.");

const COMPARISON_SECTION = t("ОРТ, основной тест, часть I: сравнение величин");

interface ComparisonSpec {
    id: string;
    skillId: string;
    difficulty: 1 | 2 | 3;
    a: string;
    b: string;
    condition?: string;
    answer: Relation;
    hints: Localized[];
    solution: Localized;
    /** Explanations for specific wrong answers; the rest get a generic one. */
    wrong?: Partial<Record<Relation, string>>;
}

const genericWrong = (chosen: Relation, answer: Relation): string => {
    if (answer === "Г") return "Соотношение зависит от значений переменных: подберите два допустимых значения, при которых ответ получается разным.";
    if (chosen === "Г") return "Здесь обе величины определены однозначно, поэтому их всегда можно сравнить. Ответ «Г» выбирают, только если при разных допустимых значениях соотношение меняется.";
    if (chosen === "В") return "Величины не равны: вычислите обе и сравните результаты.";
    return "Сравнение выполнено в обратную сторону: вычислите обе величины ещё раз.";
};

const comparison = (spec: ComparisonSpec): ChoiceQuestion => ({
    id: spec.id,
    skillId: spec.skillId,
    difficulty: spec.difficulty,
    prompt: COMPARISON_PROMPT,
    columns: { a: t(spec.a), b: t(spec.b) },
    condition: spec.condition ? t(spec.condition) : undefined,
    options: (Object.keys(relationText) as Relation[]).map((r): QuestionOption => ({
        id: r,
        text: t(relationText[r]),
        explanation: r === spec.answer ? undefined : t(spec.wrong?.[r] ?? genericWrong(r, spec.answer)),
    })),
    correctOptionId: spec.answer,
    hints: spec.hints,
    solution: spec.solution,
});

/** Comparison answer phrased for solutions. */
const verdict: Record<Relation, string> = {
    А: "величина в колонке А больше. Ответ: (А).",
    Б: "величина в колонке Б больше. Ответ: (Б).",
    В: "величины равны. Ответ: (В).",
    Г: "сравнить величины невозможно. Ответ: (Г).",
};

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
            t("Переведите обыкновенную дробь в десятичную: разделите числитель на знаменатель."),
            t(`${fraction} = ${num(exact / 1000)}. Теперь сравните десятичные дроби поразрядно.`),
        ],
        solution: t(`${fraction} = ${p} : ${q} = ${num(exact / 1000)}. Сравниваем ${num(exact / 1000)} и ${decimalText} поразрядно: ${
            exact === shown ? "числа совпадают" : `${num(Math.max(exact, shown) / 1000)} > ${num(Math.min(exact, shown) / 1000)}`
        }, значит, ${verdict[answer]}`),
        wrong: {
            В: answer === "В" ? undefined : `${fraction} = ${num(exact / 1000)}, а это не ${decimalText}: числа различаются в одном из разрядов после запятой.`,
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
                t("Сравните каждый логарифм с единицей: logₐ x > 1, если x > a (при a > 1)."),
                t(`${log(small, big)} > 1, так как ${big} > ${small}; ${log(big, small)} < 1, так как ${small} < ${big}.`),
            ],
            solution: t(`${log(small, big)} — показатель степени, в которую нужно возвести ${small}, чтобы получить ${big}; так как ${big} > ${small}¹, он больше 1. ${log(big, small)} меньше 1, так как ${small} < ${big}¹. Значит, ${verdict[answer]}`),
            wrong: {
                Г: "Логарифмы с конкретными основаниями и аргументами — это конкретные числа, их всегда можно сравнить.",
                [answer === "А" ? "Б" : "А"]: "Сравните оба логарифма с единицей: логарифм больше 1, когда аргумент больше основания.",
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
            hints: [t("Представьте аргумент каждого логарифма как степень его основания."), t(`${x ** k} = ${x}^${k}, ${y ** k} = ${y}^${k}.`)],
            solution: t(`${log(x, x ** k)} = ${k}, так как ${x}^${k} = ${x ** k}; ${log(y, y ** k)} = ${k}, так как ${y}^${k} = ${y ** k}. Значит, ${verdict.В}`),
            wrong: { Г: "Оба логарифма вычисляются точно: это конкретные числа." },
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
            t(`Найдите, между какими целыми числами лежит ${between}: ${baseA}^${k} = ${baseA ** k}, ${baseA}^${k + 1} = ${baseA ** (k + 1)}.`),
            t(`${exact} = ${m}, так как ${baseB}^${m} = ${baseB ** m}.`),
        ],
        solution: t(`${baseA ** k} < ${x} < ${baseA ** (k + 1)}, поэтому ${k} < ${between} < ${k + 1}. ${exact} = ${m}. Значит, ${verdict[answer]}`),
        wrong: { В: `${between} не целое число, так как ${x} не является степенью числа ${baseA}, а ${exact} = ${m}.` },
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
        condition: `Для любых чисел a и b операция ${symbol} определена так: a ${symbol} b = ${op.rule}.`,
        answer,
        hints: [
            t("Подставьте в правую часть определения первое число вместо a и второе вместо b."),
            t(`${expr(x, y)} = ${num(left)}.`),
        ],
        solution: t(`${expr(x, y)} = ${substitute(op.template, x, y)} = ${num(left)}${swap ? `; ${expr(y, x)} = ${substitute(op.template, y, x)} = ${num(right)}` : ""}. Сравниваем ${num(left)} и ${num(right)}: ${verdict[answer]}`),
        wrong: swap && answer !== "В"
            ? { [answer === "А" ? "Б" : "А"]: "Порядок важен: a — это число слева от знака операции, b — справа. Проверьте подстановку." }
            : undefined,
    });
};

/** A comparison whose answer depends on a condition; samples let the tests verify the answer. */
export interface ConditionCase {
    a: string;
    b: string;
    condition: string;
    answer: Relation;
    why: string;
    /** For tests: random admissible values and both quantities as functions of them. */
    sample: (rng: Rng) => number[];
    valueA: (v: number[]) => number;
    valueB: (v: number[]) => number;
}

const uniform = (rng: Rng, min: number, max: number) => min + rng() * (max - min);

export const conditionCases = (k: number): ConditionCase[] => [
    {
        a: "x²", b: `${k}x`, condition: "x — любое действительное число", answer: "Г",
        why: `x² − ${k}x = x(x − ${k}): при x = ${2 * k} это больше нуля, при x = ${num(k / 2)} — меньше. Соотношение зависит от x.`,
        sample: (r) => [uniform(r, -10, 10)], valueA: ([x]) => x * x, valueB: ([x]) => k * x,
    },
    {
        a: "x²", b: `${k}x`, condition: `x > ${k}`, answer: "А",
        why: `x² − ${k}x = x(x − ${k}) > 0 при x > ${k}, так как оба множителя положительны.`,
        sample: (r) => [uniform(r, k + 0.001, k + 20)], valueA: ([x]) => x * x, valueB: ([x]) => k * x,
    },
    {
        a: "x²", b: `${k}x`, condition: `0 < x < ${k}`, answer: "Б",
        why: `x² − ${k}x = x(x − ${k}) < 0 при 0 < x < ${k}: первый множитель положителен, второй отрицателен.`,
        sample: (r) => [uniform(r, 0.001, k - 0.001)], valueA: ([x]) => x * x, valueB: ([x]) => k * x,
    },
    {
        a: `x² + ${k * k}`, b: `${2 * k}x`, condition: "x — любое действительное число", answer: "Г",
        why: `x² + ${k * k} − ${2 * k}x = (x − ${k})² ≥ 0: при x = ${k} величины равны, при остальных x величина в колонке А больше.`,
        sample: (r) => [r() < 0.3 ? k : uniform(r, -10, 10)], valueA: ([x]) => x * x + k * k, valueB: ([x]) => 2 * k * x,
    },
    {
        a: `x² + ${k * k}`, b: `${2 * k}x`, condition: `x ≠ ${k}`, answer: "А",
        why: `x² + ${k * k} − ${2 * k}x = (x − ${k})² > 0 при x ≠ ${k}.`,
        sample: (r) => [uniform(r, -10, 10) + (r() < 0.5 ? 0.001 : 0)], valueA: ([x]) => x * x + k * k, valueB: ([x]) => 2 * k * x,
    },
    {
        a: `${k}/x`, b: "x", condition: `x > ${Math.ceil(Math.sqrt(k))}`, answer: "Б",
        why: `При x > ${Math.ceil(Math.sqrt(k))} выполняется x² > ${k}, поэтому ${k}/x < x.`,
        sample: (r) => [uniform(r, Math.ceil(Math.sqrt(k)) + 0.001, 30)], valueA: ([x]) => k / x, valueB: ([x]) => x,
    },
    {
        a: "|x| + x", b: "0", condition: "x — любое действительное число", answer: "Г",
        why: "При x ≤ 0 сумма |x| + x равна 0, при x > 0 она больше 0. Соотношение зависит от x.",
        sample: (r) => [uniform(r, -10, 10)], valueA: ([x]) => Math.abs(x) + x, valueB: () => 0,
    },
    {
        a: "|x| + x", b: "0", condition: "x < 0", answer: "В",
        why: "При x < 0 модуль |x| = −x, поэтому |x| + x = −x + x = 0.",
        sample: (r) => [uniform(r, -10, -0.001)], valueA: ([x]) => Math.abs(x) + x, valueB: () => 0,
    },
    {
        a: "sin α + cos β", b: "−2", condition: "α и β — любые действительные числа", answer: "Г",
        why: "−1 ≤ sin α ≤ 1 и −1 ≤ cos β ≤ 1, поэтому −2 ≤ sin α + cos β ≤ 2. Сумма может быть равна −2 (α = −π/2, β = π) или больше −2.",
        sample: (r) => [r() < 0.3 ? -Math.PI / 2 : uniform(r, -7, 7), r() < 0.3 ? Math.PI : uniform(r, -7, 7)],
        valueA: ([a, b]) => Math.sin(a) + Math.cos(b), valueB: () => -2,
    },
    {
        a: "sin α + cos β", b: String(k + 2), condition: "α и β — любые действительные числа", answer: "Б",
        why: `sin α + cos β ≤ 1 + 1 = 2 < ${k + 2} при любых α и β.`,
        sample: (r) => [uniform(r, -7, 7), uniform(r, -7, 7)], valueA: ([a, b]) => Math.sin(a) + Math.cos(b), valueB: () => k + 2,
    },
];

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
            t("Перенесите всё в одну часть: рассмотрите разность величин из колонок А и Б."),
            t("Определите знак разности при всех значениях из условия. Если знак бывает разным или разность может быть равна нулю, ответ — (Г)."),
        ],
        solution: t(`${c.why} Значит, ${verdict[c.answer]}`),
    });
};

/* ───────────── ОРТ, часть II: выбор ответа из пяти ───────────── */

const PART_TWO_SECTION = t("ОРТ, основной тест, часть II: выбор ответа");
const LETTERS = ["А", "Б", "В", "Г", "Д"] as const;

/** Five numeric options listed in ascending order, as in the ОРТ booklet. */
const numericOptions = (values: number[], correct: number, explain: (v: number) => string, unit = "") => {
    const sorted = [...values].sort((x, y) => x - y);
    const options: QuestionOption[] = sorted.map((v, i) => ({
        id: LETTERS[i],
        text: t(`${num(v)}${unit}`),
        explanation: v === correct ? undefined : t(explain(v)),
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
        prompt: t(`В таблице показано распределение баллов на экзамене, который сдавали ${total} студентов. Какое из чисел наиболее близко к среднему арифметическому экзаменационных баллов?`),
        table: {
            columns: [t("Балл"), t("Число студентов")],
            rows: scores.map((s, i) => [String(s), String(counts[i])]),
        },
        ...numericOptions(values, closest, (v) =>
            v === unweighted
                ? "Это среднее самих баллов 2, 3, 4 и 5 без учёта того, сколько студентов получили каждый балл. Каждый балл нужно умножить на число студентов."
                : `Среднее равно ${sum}/${total} ≈ ${num(Math.round(mean * 1000) / 1000)}, поэтому ближайшее значение — ${num(closest)}, а не ${num(v)}.`,
        ),
        hints: [
            t("Среднее арифметическое = сумма всех баллов / число студентов. Каждый балл встречается столько раз, сколько студентов его получили."),
            t(`Сумма баллов: ${scores.map((s, i) => `${s} · ${counts[i]}`).join(" + ")} = ${sum}.`),
        ],
        solution: t(`Сумма баллов: ${scores.map((s, i) => `${s} · ${counts[i]}`).join(" + ")} = ${sum}. Среднее: ${sum} / ${total} ≈ ${num(Math.round(mean * 1000) / 1000)}. Ближайшее из чисел — ${num(closest)}.`),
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

    const explanations = new Map<number, string>([
        [added, `Проценты нельзя просто сложить: снижение на ${q}% считается от уже повышенной цены, а не от первоначальной.`],
        [swapped, "Перепутаны направления изменений: сначала цену повысили, затем снизили."],
        [wrongSign, `Знак последнего слагаемого: (100 + ${p})(100 − ${q})/100 = 100 + ${p} − ${q} − ${p}·${q}/100.`],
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
        prompt: t(`Цену товара сначала повысили на ${p}%, а затем снизили на ${q}%. Сколько процентов от первоначальной цены составляет новая цена?`),
        ...numericOptions(values, correct, (v) => explanations.get(v) ?? `Новая цена составляет ${num(correct)}% от первоначальной: (100 + ${p})/100 · (100 − ${q})/100 · 100%.`, "%"),
        hints: [
            t(`Повышение на ${p}% — это умножение цены на ${num((100 + p) / 100)}, снижение на ${q}% — умножение на ${num((100 - q) / 100)}.`),
            t(`${num((100 + p) / 100)} · ${num((100 - q) / 100)} = ${num(correct / 100)}.`),
        ],
        solution: t(`Пусть первоначальная цена равна 100%. После повышения: 100 · ${num((100 + p) / 100)} = ${num(100 + p)}%. После снижения: ${num(100 + p)} · ${num((100 - q) / 100)} = ${num(correct)}%.`),
    };
};

/* ───────────── Task types ───────────── */

interface TypeIntuition {
    essence: string;
    focus: string;
    attention: string;
}

/** Every generated question gets the task type's intuition as hints and as the explanation. */
const withIntuition = (make: (taskId: string) => (seed: number) => ChoiceQuestion, intuition: TypeIntuition) => (taskId: string) => {
    const generate = make(taskId);
    const parts = { essence: t(intuition.essence), focus: t(intuition.focus), attention: t(intuition.attention) };
    return (seed: number): ChoiceQuestion => ({
        ...generate(seed),
        hints: [parts.essence, parts.focus, parts.attention],
        intuition: parts,
    });
};

const shodan = (id: string, source: Localized, category: CategoryId, title: string, intuition: TypeIntuition, make: (taskId: string) => (seed: number) => ChoiceQuestion): TaskType => ({
    id,
    subjectId: "math",
    gradeId: "shodan",
    source,
    category,
    title: t(title),
    generate: withIntuition(make, intuition)(id),
});

export const shodanMathTasks: TaskType[] = [
    shodan("ort-compare-fractions", COMPARISON_SECTION, "comparison", "Обыкновенная и десятичная дробь", {
        essence: "Сравниваются два числа, записанные в разной форме.",
        focus: "Приведи обе величины к одной форме: раздели числитель на знаменатель и сравни десятичные дроби поразрядно.",
        attention: "Конкретные числа всегда можно сравнить, поэтому ответ (Г) здесь невозможен.",
    }, fractionDecimal),
    shodan("ort-compare-logarithms", COMPARISON_SECTION, "comparison", "Логарифмы", {
        essence: "Логарифмы почти никогда не вычисляются точно, но их можно зажать между соседними целыми числами.",
        focus: "$\\log_a x = k$, если $a^k = x$. Если $a^k < x < a^{k+1}$, то $k < \\log_a x < k + 1$. Сравни оценки.",
        attention: "При $a > 1$ логарифм больше $1$, когда аргумент больше основания, и меньше $1$, когда меньше.",
    }, logarithms),
    shodan("ort-compare-operation", COMPARISON_SECTION, "comparison", "Новая операция", {
        essence: "В условии определена незнакомая операция — это просто формула, в которую нужно подставить числа.",
        focus: "Подставь первое число вместо $a$, второе — вместо $b$, вычисли обе величины и сравни.",
        attention: "Порядок чисел важен: $2 \\otimes 3$ и $3 \\otimes 2$ обычно не равны. Отрицательные числа подставляй в скобках.",
    }, newOperation),
    shodan("ort-compare-condition", COMPARISON_SECTION, "comparison", "Величины с условием", {
        essence: "Величины зависят от переменной, и ответ зависит от того, какие значения она может принимать.",
        focus: "Составь разность А − Б, упрости её (вынеси множитель, выдели полный квадрат) и определи её знак при всех допустимых значениях.",
        attention: "Если знак меняется или разность может стать нулём, ответ (Г). Проверь двумя конкретными значениями.",
    }, conditional),
    shodan("ort-mean-table", PART_TWO_SECTION, "combinatorics", "Среднее арифметическое по таблице", {
        essence: "Среднее по таблице частот: каждое значение встречается столько раз, сколько указано в таблице.",
        focus: "Умножь каждое значение на его частоту, сложи и раздели на общее число.",
        attention: "Среднее самих значений без учёта частот — типичная ошибка.",
    }, meanFromTable),
    shodan("ort-percent-two-step", PART_TWO_SECTION, "word", "Последовательное изменение в процентах", {
        essence: "Два изменения подряд в процентах — это последовательное умножение.",
        focus: "Повышение на $p\\%$ — умножение на $(1 + p/100)$, снижение на $q\\%$ — на $(1 - q/100)$. Перемножь коэффициенты.",
        attention: "Проценты нельзя складывать: второе изменение берётся от уже изменённой величины.",
    }, twoStepPercent),
];
