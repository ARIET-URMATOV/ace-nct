export type Locale = "ru" | "ky";

/** Russian is required; Kyrgyz falls back to Russian until it is written. */
export type Localized = { ru: string; ky?: string };

export interface Subject {
    id: string;
    title: Localized;
    description: Localized;
}

export interface Skill {
    id: string;
    subjectId: string;
    title: Localized;
    /** Skills a student should be solid in before this one. */
    prerequisites: string[];
    /** Short theory card shown before practice and linked from every mistake. */
    theory: Localized;
}

export interface QuestionOption {
    id: string;
    text: Localized;
    /** For wrong options: why a student might pick it and why it is wrong. */
    explanation?: Localized;
}

/** A small table shown under the prompt, e.g. a frequency table. */
export interface QuestionTable {
    columns: Localized[];
    rows: string[][];
}

/**
 * The explanation of an exam task, in four parts: what the task is really about,
 * the key trick, the trap to watch for, and the full solution. The first three
 * double as hints opened one at a time.
 */
export interface Intuition {
    essence: Localized;
    focus: Localized;
    attention: Localized;
}

interface QuestionBase {
    id: string;
    /** The skill or task type the question trains. */
    skillId: string;
    difficulty: 1 | 2 | 3;
    /** May contain LaTeX between $…$. */
    prompt: Localized;
    /** Extra given information, e.g. "x > 1" for a comparison task. */
    condition?: Localized;
    table?: QuestionTable;
    /** Text description of a drawing, until drawings exist. */
    figure?: Localized;
    /** Revealed one at a time, from a gentle nudge to almost the answer. */
    hints: Localized[];
    solution: Localized;
    intuition?: Intuition;
    /** The statement as data for the independent solver (scripts/verify); never shown. */
    problem?: Problem;
}

/**
 * A task statement as plain data: which solver re-solves it and with what numbers.
 * For a choice question, `choices` holds each option as a sympy expression, in the order of the options.
 */
export interface Problem {
    solver: string;
    choices?: string[];
    [key: string]: unknown;
}

/** Multiple choice. With `columns` it is an ОРТ-style comparison of two quantities. */
export interface ChoiceQuestion extends QuestionBase {
    kind?: "choice";
    columns?: { a: Localized; b: Localized };
    options: QuestionOption[];
    correctOptionId: string;
}

/** A typical wrong answer to a free-answer question, recognised and explained. */
export interface AnswerMistake {
    values: number[];
    explanation: Localized;
}

/** One input box. The student may type an expression: 27/13, 4√13, 1 + 3π/2, 33 1/3. */
export interface AnswerField {
    /** Shown before the box, may contain LaTeX: "$x =$", "Сыновей". */
    label?: Localized;
    /** Shown after the box: "км", "%". */
    suffix?: Localized;
    value: number;
    /** Absolute tolerance for approximate answers; exact answers are compared to 1e-9. */
    tolerance?: number;
}

/** Free answer in one or more labelled boxes, checked by value. */
export interface FieldsQuestion extends QuestionBase {
    kind: "fields";
    fields: AnswerField[];
    answerFormat?: Localized;
    mistakes: AnswerMistake[];
}

/** Free answer: a set of numbers in any order, e.g. all roots of an equation. */
export interface SetQuestion extends QuestionBase {
    kind: "set";
    values: number[];
    answerFormat: Localized;
    mistakes: AnswerMistake[];
}

/** A proof: the student compares their solution with the reference one and marks the result. */
export interface ProofQuestion extends QuestionBase {
    kind: "proof";
}

export type Question = ChoiceQuestion | FieldsQuestion | SetQuestion | ProofQuestion;

export const isChoice = (q: Question): q is ChoiceQuestion => q.kind === undefined || q.kind === "choice";

/** Exam-level grades after the "Основа" course: Shodan (1-Dan), Nidan (2-Dan), Sandan (3-Dan). Names stay in English. */
export type GradeId = "shodan" | "nidan" | "sandan";

export interface Grade {
    id: GradeId;
    /** "1-Dan". */
    rank: Localized;
    /** "Shodan". */
    title: Localized;
    /** Which exams the tasks of this grade resemble. */
    exams: Localized;
    description: Localized;
    available: boolean;
}

export type { CategoryId } from "../data/categories";
import type { CategoryId } from "../data/categories";

/**
 * One exam task type: the task from the bank and, once written, a generator
 * of variants with other names and numbers but the same solving algorithm.
 */
export interface TaskType {
    id: string;
    subjectId: string;
    gradeId: GradeId;
    /** Internal reference to the original task; not shown to students. */
    source: Localized;
    /** The topic group it is listed under. */
    category: CategoryId;
    /** The task's own topic within the group, e.g. "Время, часы". */
    title: Localized;
    /** The exam task it trains, e.g. ОГЭ task 21. */
    exam?: { id: "oge" | "ege"; number: number };
    /** The task as it appears in the bank. */
    original?: Question;
    generate?: (seed: number) => Question;
}

export const localize = (text: Localized, locale: Locale = "ru") =>
    (locale === "ky" && text.ky) || text.ru;
