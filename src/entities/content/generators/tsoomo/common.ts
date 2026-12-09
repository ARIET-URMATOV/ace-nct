import type { AnswerField, AnswerMistake, Localized, Problem, Question, QuestionOption, Drawing } from "../../model/types";
import { pick, type Rng } from "../random";

/**
 * Shared pieces for ЦООМО variant generators: bilingual text, names, number formatting
 * and a builder that turns an intuition (Суть, Главный фокус, На что обратить внимание, Решение)
 * into a question whose first three parts double as hints.
 *
 * Kyrgyz texts are drafts and should be reviewed by a native-speaking math teacher.
 */

/** Russian and Kyrgyz text. */
export const L = (ru: string, ky: string): { ru: string; ky: string } => ({ ru, ky });

export interface Person {
    ru: string;
    ky: string;
    female: boolean;
}

const male = ["Данияр", "Нурбек", "Тимур", "Арсен", "Бакыт", "Эрлан", "Азамат", "Канат", "Бекжан", "Эмир", "Айбек", "Улан"];
const female = ["Айгерим", "Алина", "Айдана", "Айпери", "Элина", "Мира", "Асель", "Жылдыз", "Нурия", "Сезим", "Акмарал", "Бермет"];

export const person = (rng: Rng, gender?: "m" | "f"): Person => {
    const isFemale = gender ? gender === "f" : rng() < 0.5;
    const name = pick(rng, isFemale ? female : male);
    return { ru: name, ky: name, female: isFemale };
};

/** Two different people. */
export const people = (rng: Rng, genders: ("m" | "f" | undefined)[]): Person[] => {
    const result: Person[] = [];
    for (const g of genders) {
        let p = person(rng, g);
        while (result.some((r) => r.ru === p.ru)) p = person(rng, g);
        result.push(p);
    }
    return result;
};

/**
 * Russian genitive/accusative of a name: "Данияр" → "Данияра", "Алина" → "Алины".
 * Female names ending in a consonant or "и" do not decline ("у Айгерим").
 */
export const gen = (p: Person) => {
    const n = p.ru;
    if (!p.female) return /[бвгджзйклмнпрстфхцчшщ]$/.test(n) ? `${n}а` : n;
    if (n.endsWith("я")) return `${n.slice(0, -1)}и`;
    if (n.endsWith("а")) return `${n.slice(0, -1)}${/[гкхжшщч]а$/.test(n) ? "и" : "ы"}`;
    return n;
};

/** Russian noun agreeing with a number: ru(4, ["шаг", "шага", "шагов"]) → "шага". */
export { plural as ru } from "@/shared/lib/plural";

/** Russian verb/adjective agreeing with the person: g(p, "пришёл", "пришла"). */
export const g = (p: Person, masculine: string, feminine: string) => (p.female ? feminine : masculine);

/** Number for LaTeX: decimal comma as {,}, minus as -. */
export const tex = (n: number) => {
    const rounded = Math.round(n * 1e9) / 1e9;
    return String(rounded).replace(".", "{,}");
};

/** Number for plain text: decimal comma, typographic minus. */
export const txt = (n: number) => {
    const rounded = Math.round(n * 1e9) / 1e9;
    const s = String(Math.abs(rounded)).replace(".", ",");
    return rounded < 0 ? `−${s}` : s;
};

/** Thousands separated by a thin space for big numbers in LaTeX: 3\,628\,800. */
export const big = (n: number) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, "\\,");

export const gcd = (a: number, b: number): number => (b === 0 ? Math.abs(a) : gcd(b, a % b));

/** p/q as LaTeX, reduced; whole numbers stay whole. */
export const frac = (p: number, q: number) => {
    const d = gcd(p, q) * Math.sign(q);
    const [n, m] = [p / d, q / d];
    return m === 1 ? `${n}` : `${n < 0 ? "-" : ""}\\dfrac{${Math.abs(n)}}{${m}}`;
};

export const time = (minutes: number) => {
    const m = ((minutes % 1440) + 1440) % 1440;
    return `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}`;
};

/** Binomial coefficient. */
export const C = (n: number, k: number): number => {
    if (k < 0 || k > n) return 0;
    let r = 1;
    for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
    return Math.round(r);
};

export const factorial = (n: number): number => (n <= 1 ? 1 : n * factorial(n - 1));

export interface IntuitionText {
    essence: Localized;
    focus: Localized;
    attention: Localized;
    solution: Localized;
}

type Answer =
    | { kind: "fields"; fields: AnswerField[]; answerFormat?: Localized; mistakes?: AnswerMistake[] }
    | { kind: "set"; values: number[]; format: Localized; mistakes?: AnswerMistake[] }
    | { kind: "choice"; options: { text: Localized; explanation?: Localized }[]; correct: number }
    | { kind: "proof" };

export interface TaskSpec {
    taskTypeId: string;
    seed: number;
    difficulty?: 1 | 2 | 3;
    prompt: Localized;
    figure?: Localized;
    drawing?: Drawing;
    drawingIn?: "prompt" | "aside";
    intuition: IntuitionText;
    answer: Answer;
    /** The statement as data, re-solved by scripts/verify. */
    problem?: Problem;
}

/** One number field. */
export const field = (value: number, label?: Localized, suffix?: Localized, tolerance?: number): Answer => ({
    kind: "fields",
    fields: [{ value, label, suffix, tolerance }],
});

const LETTERS = ["А", "Б", "В", "Г", "Д"];

export const task = (spec: TaskSpec): Question => {
    const { essence, focus, attention, solution } = spec.intuition;
    const base = {
        id: `gen:${spec.taskTypeId}:${spec.seed}`,
        skillId: spec.taskTypeId,
        difficulty: spec.difficulty ?? 2,
        prompt: spec.prompt,
        figure: spec.figure,
        ...(spec.drawing ? { drawing: spec.drawing, drawingIn: spec.drawingIn ?? "prompt" } : {}),
        hints: [essence, focus, attention],
        solution,
        intuition: { essence, focus, attention },
        ...(spec.problem ? { problem: spec.problem } : {}),
    };
    const a = spec.answer;
    switch (a.kind) {
        case "fields":
            return { ...base, kind: "fields", fields: a.fields, answerFormat: a.answerFormat, mistakes: a.mistakes ?? [] };
        case "set":
            return { ...base, kind: "set", values: a.values, answerFormat: a.format, mistakes: a.mistakes ?? [] };
        case "proof":
            return { ...base, kind: "proof" };
        case "choice": {
            const options: QuestionOption[] = a.options.map((o, i) => ({ id: LETTERS[i], text: o.text, explanation: o.explanation }));
            return { ...base, options, correctOptionId: LETTERS[a.correct] };
        }
    }
};

/** Common answer-field labels. */
export const labels = {
    x: L("$x =$", "$x =$"),
    hours: L("Часы", "Саат"),
    minutes: L("Минуты", "Мүнөт"),
    km: L("км", "км"),
};
