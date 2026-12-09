import type { CategoryId, Localized, Question, TaskType } from "../../model/types";
import { num } from "../format";
import { figureFor, hasFigure } from "./figures";

/**
 * Shared pieces for Nidan generators: ОГЭ and ЕГЭ part 2 task types.
 * Every generated task carries `problem`, its statement as data, which scripts/verify
 * re-solves with sympy independently of the generator's own arithmetic.
 *
 * Kyrgyz texts are drafts and should be reviewed by a native-speaking math teacher.
 */

export { L, task, field, frac, gcd, tex } from "../tsoomo/common";
export { num };

export type Generator = (taskTypeId: string) => (seed: number) => Question;

/** A formula: the same in both languages. */
export const f = (text: string): Localized => ({ ru: text, ky: text });

/** Number for LaTeX: decimal comma as {,}. */
export const t = (n: number) => {
    const rounded = Math.round(n * 1e9) / 1e9;
    return String(rounded).replace(".", "{,}");
};

/** "+ 5" or "− 5" for writing a sum after another term in plain text. */
export const signed = (n: number) => (n < 0 ? `− ${num(-n)}` : `+ ${num(n)}`);

/** "+ 5" or "- 5" inside LaTeX. */
export const sgn = (n: number) => (n < 0 ? `- ${t(-n)}` : `+ ${t(n)}`);

export interface ExamRef {
    id: "oge" | "ege";
    number: number;
}

export const oge = (number: number): ExamRef => ({ id: "oge", number });
export const ege = (number: number): ExamRef => ({ id: "ege", number });

const examName = (exam: ExamRef) => (exam.id === "oge" ? "ОГЭ" : "ЕГЭ профильного уровня");

/** One Nidan task type with its generator. */
export const nidanType = (
    id: string,
    exam: ExamRef,
    category: CategoryId,
    title: Localized,
    make: Generator,
): TaskType => ({
    id,
    subjectId: "math",
    gradeId: "nidan",
    source: { ru: `${examName(exam)}, часть 2, задание ${exam.number}` },
    exam,
    category,
    title,
    generate: withFigure(id, make(id)),
});

/** Adds the type's drawing (see figures.ts), shown on request: on the exam the student draws it. */
const withFigure = (id: string, generate: (seed: number) => Question) => {
    if (!hasFigure(id)) return generate;
    return (seed: number): Question => {
        const q = generate(seed);
        const drawing = figureFor(id, q.problem);
        return drawing ? { ...q, drawing, drawingIn: "aside" } : q;
    };
};

/** All roots for a "set" answer, as on the exam: "−2; 3". */
export const ROOTS_FORMAT: Localized = {
    ru: "Запишите все корни через точку с запятой в любом порядке, например: −2; 3. Если корней нет, оставьте поле пустым.",
    ky: "Бардык тамырларды каалаган тартипте үтүрлүү чекит менен бөлүп жазыңыз, мисалы: −2; 3. Тамырлар жок болсо, талааны бош калтырыңыз.",
};
