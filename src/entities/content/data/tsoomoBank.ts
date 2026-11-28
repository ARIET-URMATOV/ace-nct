import type { AnswerField, Intuition, Localized, Question, QuestionOption, TaskType } from "../model/types";
import bank from "./tsoomo-olympiad.json";
import { tsoomoKy, type KyrgyzProblem } from "./tsoomoKy";
import type { CategoryId } from "./categories";

/**
 * ЦООМО olympiad bank (district round, grades 10–11, 2023–2026): the tasks exactly as in
 * tsoomo-olympiad.json, plus the answer keys the site needs to check answers.
 * Kyrgyz texts live in tsoomoKy*.ts (drafts awaiting review) and fall back to Russian where missing.
 */

interface BankProblem {
    id: string;
    modeled_on: string;
    day: number;
    topic: string;
    format: "short_answer" | "full_solution";
    statement: string;
    answer: string;
    intuition: string;
    figure?: string;
}

type AnswerKey =
    | { kind: "fields"; fields: AnswerField[] }
    | { kind: "set"; values: number[]; format: Localized }
    | { kind: "choice"; options: { text: Localized; explanation?: Localized }[]; correct: number }
    | { kind: "proof" };

/** Kyrgyz for the short labels and units used in answer keys. */
const kyLabels: Record<string, string> = {
    "Часы": "Саат", "Минуты": "Мүнөт", "Часов": "Саат", "Минут": "Мүнөт",
    "Сыновей": "Уулдар", "Дочерей": "Кыздар", "Ответ:": "Жооп:",
    "Наименьшее $n$": "Эң кичине $n$", "Наибольшее $n$": "Эң чоң $n$",
    "ч": "саат", "мин": "мүнөт", "шагов": "кадам",
};

const ru = (text: string): Localized => ({ ru: text, ky: kyLabels[text] ?? text });
const L = (ruText: string, kyText: string): Localized => ({ ru: ruText, ky: kyText });

/** A single number field. */
const n = (value: number, suffix?: string, label?: string, tolerance?: number): AnswerKey => ({
    kind: "fields",
    fields: [{ value, suffix: suffix ? ru(suffix) : undefined, label: label ? ru(label) : undefined, tolerance }],
});

/** Several labelled fields, e.g. hours and minutes. */
const many = (...fields: [string, number, string?][]): AnswerKey => ({
    kind: "fields",
    fields: fields.map(([label, value, suffix]) => ({ label: ru(label), value, suffix: suffix ? ru(suffix) : undefined })),
});

const answerKeys: Record<string, AnswerKey> = {
    // ЦООМО 2025–2026
    "ALT-01": many(["Часы", 7], ["Минуты", 20]),
    "ALT-02": n(10 ** 300, undefined, "Ответ:"),
    "ALT-03": many(["Сыновей", 3], ["Дочерей", 4]),
    "ALT-04": n(8, undefined, "$c =$"),
    "ALT-05": n(105, "км"),
    "ALT-06": n(10, undefined, "$x =$"),
    "ALT-07": {
        kind: "choice",
        correct: 1,
        options: [
            {
                text: L("Во всех трёх магазинах цена одинаковая", "Үч дүкөндө тең баа бирдей"),
                explanation: L("Две скидки подряд — это умножение на $0{,}7$ и на $0{,}8$, то есть на $0{,}56$: общая скидка $44\\%$, а не $50\\%$.", "Катары менен эки арзандатуу — $0{,}7$ жана $0{,}8$ ге, башкача айтканда $0{,}56$ га көбөйтүү: жалпы арзандатуу $44\\%$, $50\\%$ эмес."),
            },
            { text: L("Дешевле в «Гамме» — $1200$ сомов; в «Альфе» и «Бете» — по $1344$ сома", "«Гаммада» арзан — $1200$ сом; «Альфа» менен «Бетада» — $1344$ сомдон") },
            {
                text: L("Дешевле всего в «Альфе» — $1344$ сома", "Эң арзаны «Альфада» — $1344$ сом"),
                explanation: L("Порядок скидок не важен: умножение перестановочно, поэтому в «Альфе» и «Бете» цена одна и та же.", "Арзандатуулардын тартиби маанилүү эмес: көбөйтүү орун алмаштыруучу, ошондуктан «Альфа» менен «Бетада» баа бирдей."),
            },
            {
                text: L("Дешевле в «Альфе» и «Бете» — по $1200$ сомов", "«Альфа» менен «Бетада» арзан — $1200$ сомдон"),
                explanation: L("Скидки $30\\%$ и $20\\%$ нельзя складывать: вторая берётся от уже сниженной цены. $2400\\cdot0{,}7\\cdot0{,}8 = 1344$.", "$30\\%$ жана $20\\%$ арзандатууларды кошууга болбойт: экинчиси кемиген баадан алынат. $2400\\cdot0{,}7\\cdot0{,}8 = 1344$."),
            },
        ],
    },
    "ALT-08": n(240, "шагов"),
    "ALT-09": n(0),
    "ALT-10": {
        kind: "choice",
        correct: 0,
        options: [
            { text: L("$x = \\dfrac{\\pi k}{2},\\ k \\in \\mathbb{Z}$", "$x = \\dfrac{\\pi k}{2},\\ k \\in \\mathbb{Z}$") },
            {
                text: L("$x = \\pi k,\\ k \\in \\mathbb{Z}$", "$x = \\pi k,\\ k \\in \\mathbb{Z}$"),
                explanation: L("Это только случай $\\sin^2x = 0$. Второй корень $t = 3$ даёт $\\sin^2x = 1$, то есть ещё $x = \\tfrac{\\pi}{2} + \\pi k$.", "Бул $\\sin^2x = 0$ учуру гана. Экинчи тамыр $t = 3$ $\\sin^2x = 1$ ди, башкача айтканда дагы $x = \\tfrac{\\pi}{2} + \\pi k$ ны берет."),
            },
            {
                text: L("$x = \\dfrac{\\pi}{2} + \\pi k,\\ k \\in \\mathbb{Z}$", "$x = \\dfrac{\\pi}{2} + \\pi k,\\ k \\in \\mathbb{Z}$"),
                explanation: L("Это только случай $\\sin^2x = 1$. Корень $t = 1$ даёт ещё $\\sin^2x = 0$, то есть $x = \\pi k$.", "Бул $\\sin^2x = 1$ учуру гана. $t = 1$ тамыры дагы $\\sin^2x = 0$ ду, башкача айтканда $x = \\pi k$ ны берет."),
            },
            {
                text: L("$x = \\dfrac{\\pi}{4} + \\dfrac{\\pi k}{2},\\ k \\in \\mathbb{Z}$", "$x = \\dfrac{\\pi}{4} + \\dfrac{\\pi k}{2},\\ k \\in \\mathbb{Z}$"),
                explanation: L("При $\\sin^2x = \\tfrac12$ левая часть равна $2\\sqrt3 \\approx 3{,}46$, а не $4$. Решите уравнение $t + \\tfrac3t = 4$.", "$\\sin^2x = \\tfrac12$ болгондо сол жагы $2\\sqrt3 \\approx 3{,}46$, $4$ эмес. $t + \\tfrac3t = 4$ теңдемесин чыгаргыла."),
            },
        ],
    },
    "ALT-11": n(172),
    "ALT-12": n(80, "км"),
    "ALT-13": n(3),
    "ALT-14": n(100 / 3, "%", undefined, 0.05),
    "ALT-15": n(10),
    "ALT-16": n(0, undefined, "$x =$"),
    "ALT-17": n(31),
    "ALT-18": n(2 ** (27 / 13), undefined, "$x =$"),
    "ALT-19": n(20853),
    "ALT-20": n(180, "°"),
    "ALT-21": n(5),
    "ALT-22": { kind: "proof" },
    "ALT-23": n(45),
    "ALT-24": n(8, undefined, "$x =$"),
    // ЦООМО 2024–2025
    "ALT-25": n(4),
    "ALT-26": n(22 / 15),
    "ALT-27": n(7272372),
    "ALT-28": n(4, undefined, "$x + y =$"),
    "ALT-29": n(81, "кг"),
    "ALT-30": n(45),
    "ALT-31": n(25, "мин"),
    "ALT-32": n(3 / 7),
    "ALT-33": n(4, "ч"),
    "ALT-34": n(15),
    "ALT-35": n(3),
    "ALT-36": n(0),
    "ALT-37": n(14),
    "ALT-38": many(["Часов", 12], ["Минут", 40]),
    "ALT-39": n(0),
    "ALT-40": n(Math.cbrt(32 * Math.sqrt(3)), undefined, "$a =$", 0.01),
    "ALT-41": n(1 + (3 * Math.PI) / 2),
    "ALT-42": n(20),
    "ALT-43": n(297 / 100),
    "ALT-44": n((4 * Math.sqrt(3) - 3) / 10, undefined, "$\\cos\\angle MNK =$"),
    "ALT-45": n(15),
    "ALT-46": n(226),
    "ALT-47": n(1, undefined, "$XY : YP =$", undefined),
    "ALT-48": { kind: "proof" },
    // ЦООМО 2023–2024
    "ALT-49": n(92),
    "ALT-50": n(5),
    "ALT-51": n(576),
    "ALT-52": n(35, "г"),
    "ALT-53": n(400, "м"),
    "ALT-54": many(["Наименьшее $n$", 33], ["Наибольшее $n$", 48]),
    "ALT-55": n(Math.sqrt(208), undefined, "$PK =$"),
    "ALT-56": n(9820),
    "ALT-57": n(11, undefined, "$f(7) =$"),
    "ALT-58": n(2, undefined, "$a =$"),
    "ALT-59": n(18, "см"),
    "ALT-60": n(-3 / 2),
    "ALT-61": n(811),
    "ALT-62": n(3),
    "ALT-63": n(3, undefined, "$x =$"),
    "ALT-64": n(12),
    "ALT-65": n(-1, undefined, "$x + y =$"),
    "ALT-66": n(23),
    "ALT-67": n(30),
    "ALT-68": n(4),
    "ALT-69": n(73 / 16),
    "ALT-70": { kind: "proof" },
    "ALT-71": n(70, "°"),
    "ALT-72": {
        kind: "set",
        values: [0, 1, 2],
        format: L("Перечислите все возможные количества нулей через точку с запятой, например: 1; 3.", "Нөлдөрдүн бардык мүмкүн болгон сандарын үтүрлүү чекит менен жазгыла, мисалы: 1; 3."),
    },
};

/** Splits "Суть: … Главный фокус: … На что обратить внимание: … Решение: …" into its parts. */
export const parseIntuition = (text: string) => {
    const part = (label: string, next?: string) => {
        const start = text.indexOf(`${label}:`);
        if (start === -1) return "";
        const from = start + label.length + 1;
        const end = next ? text.indexOf(`${next}:`, from) : -1;
        const body = text.slice(from, end === -1 ? undefined : end).trim();
        // Each part is shown as its own block, so it starts with a capital letter.
        return body.charAt(0).toUpperCase() + body.slice(1);
    };
    return {
        essence: part("Суть", "Главный фокус"),
        focus: part("Главный фокус", "На что обратить внимание"),
        attention: part("На что обратить внимание", "Решение"),
        solution: part("Решение"),
    };
};

/** Kyrgyz intuition uses the same four labels translated. */
const parseKyrgyzIntuition = (text: string) => {
    const part = (label: string, next?: string) => {
        const start = text.indexOf(`${label}:`);
        if (start === -1) return undefined;
        const from = start + label.length + 1;
        const end = next ? text.indexOf(`${next}:`, from) : -1;
        const body = text.slice(from, end === -1 ? undefined : end).trim();
        return body.charAt(0).toUpperCase() + body.slice(1);
    };
    return {
        essence: part("Маңызы", "Негизги ачкыч"),
        focus: part("Негизги ачкыч", "Эмнеге көңүл буруу керек"),
        attention: part("Эмнеге көңүл буруу керек", "Чыгарылышы"),
        solution: part("Чыгарылышы"),
    };
};

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Topic group from the bank's topic prefix ("текстовые задачи: …" → word problems). */
const categoryOf = (topic: string): CategoryId => {
    const prefix = topic.split(":")[0].trim();
    if (prefix.startsWith("доказательство")) return "proofs";
    if (prefix === "текстовые задачи") return "word";
    if (["планиметрия", "стереометрия", "координаты"].includes(prefix)) return "geometry";
    if (prefix === "тригонометрия") return "trigonometry";
    if (["функции", "квадратичная функция", "интеграл"].includes(prefix)) return "functions";
    if (["числа", "логика"].includes(prefix)) return "numbers";
    if (["комбинаторика", "вероятность"].includes(prefix)) return "combinatorics";
    return "algebra";
};

/** The part of the topic after the group prefix: "текстовые задачи: время, часы" → "Время, часы". */
const ownTopic = (topic: string) => capitalize(topic.includes(":") ? topic.slice(topic.indexOf(":") + 1).trim() : topic);

/** "ЦООМО 2025-2026, 1-й день, №1" → "tsoomo-2025-d1-01". */
const taskTypeId = (p: BankProblem) => {
    const [, year, day, num] = p.modeled_on.match(/(\d{4})-\d{4}, (\d)-й день, №(\d+)/)!;
    return `tsoomo-${year}-d${day}-${num.padStart(2, "0")}`;
};

const toQuestion = (p: BankProblem, skillId: string): Question => {
    const key = answerKeys[p.id];
    const ky: Partial<KyrgyzProblem> = tsoomoKy[p.id] ?? {};
    const parts = parseIntuition(p.intuition);
    const kyParts: Partial<ReturnType<typeof parseKyrgyzIntuition>> = ky.intuition ? parseKyrgyzIntuition(ky.intuition) : {};
    const loc = (ruText: string, kyText?: string): Localized => (kyText ? { ru: ruText, ky: kyText } : { ru: ruText });

    const intuition: Intuition = {
        essence: loc(parts.essence, kyParts.essence),
        focus: loc(parts.focus, kyParts.focus),
        attention: loc(parts.attention, kyParts.attention),
    };
    const base = {
        id: `bank:${skillId}`,
        skillId,
        difficulty: (p.day === 2 ? 3 : 2) as 2 | 3,
        prompt: loc(p.statement, ky.statement),
        figure: p.figure ? loc(p.figure, ky.figure) : undefined,
        hints: [intuition.essence, intuition.focus, intuition.attention],
        solution: loc(parts.solution, kyParts.solution),
        intuition,
    };

    switch (key.kind) {
        case "fields":
            return { ...base, kind: "fields", fields: key.fields, mistakes: [] };
        case "set":
            return { ...base, kind: "set", values: key.values, answerFormat: key.format, mistakes: [] };
        case "proof":
            return { ...base, kind: "proof" };
        case "choice": {
            const letters = ["А", "Б", "В", "Г", "Д"];
            const options: QuestionOption[] = key.options.map((o, i) => ({
                id: letters[i],
                text: o.text,
                explanation: o.explanation,
            }));
            return { ...base, options, correctOptionId: letters[key.correct] };
        }
    }
};

export const bankProblems = (bank as { problems: BankProblem[] }).problems;

/** One task type per bank task; generators of variants are attached in generators/. */
export const tsoomoTaskTypes: TaskType[] = bankProblems.map((p) => {
    const id = taskTypeId(p);
    const ky: Partial<KyrgyzProblem> = tsoomoKy[p.id] ?? {};
    return {
        id,
        subjectId: "math",
        gradeId: "shodan",
        source: { ru: p.modeled_on.replace(/(\d{4})-(\d{4})/, "$1–$2") },
        category: categoryOf(p.topic),
        title: ky.topic ? { ru: ownTopic(p.topic), ky: ownTopic(ky.topic) } : { ru: ownTopic(p.topic) },
        original: toQuestion(p, id),
    };
});

/** For tests: the bank id ("ALT-01") of each task type. */
export const bankIdOf = (taskTypeIdValue: string) => bankProblems.find((p) => taskTypeId(p) === taskTypeIdValue)?.id;
