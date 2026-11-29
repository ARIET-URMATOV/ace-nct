import { getQuestion, isChoice, type ChoiceQuestion, type Localized } from "@/entities/content";
import { createRng, int } from "@/entities/content/generators/random";

export interface ExamPart {
    title: Localized;
    /** Task types and how many variants of each. */
    items: { taskTypeId: string; count: number }[];
}

export interface ExamSpec {
    id: string;
    title: Localized;
    minutes: number;
    parts: ExamPart[];
}

const L = (ru: string, ky: string): Localized => ({ ru, ky });

/**
 * A shortened ОРТ math test: the comparison part first, then five-option tasks, one timer.
 * It grows to the full length as more ОРТ task types are written.
 */
export const ortMathExam: ExamSpec = {
    id: "ort-math",
    title: L("Пробный тест ОРТ: математика", "ЖРТ сыноо тести: математика"),
    minutes: 30,
    parts: [
        {
            title: L("Часть I. Сравнение величин", "I бөлүк. Чоңдуктарды салыштыруу"),
            items: [
                { taskTypeId: "ort-compare-fractions", count: 3 },
                { taskTypeId: "ort-compare-logarithms", count: 3 },
                { taskTypeId: "ort-compare-operation", count: 3 },
                { taskTypeId: "ort-compare-condition", count: 3 },
            ],
        },
        {
            title: L("Часть II. Выбор ответа", "II бөлүк. Жооп тандоо"),
            items: [
                { taskTypeId: "ort-mean-table", count: 4 },
                { taskTypeId: "ort-percent-two-step", count: 4 },
            ],
        },
    ],
};

export const exams: ExamSpec[] = [ortMathExam];
export const getExam = (id: string) => exams.find((e) => e.id === id);

export interface ExamQuestion {
    part: number;
    taskTypeId: string;
    question: ChoiceQuestion;
}

/**
 * The questions of one sitting. The exam seed fixes every variant, so a sitting survives a reload.
 * Within a part, task types are interleaved instead of grouped.
 */
export const buildExam = (spec: ExamSpec, seed: number): ExamQuestion[] => {
    const rng = createRng(seed);
    return spec.parts.flatMap((part, partIndex) => {
        const queues = part.items.map((item) =>
            Array.from({ length: item.count }, () => {
                const question = getQuestion(`gen:${item.taskTypeId}:${int(rng, 1, 2 ** 31 - 2)}`);
                if (!question || !isChoice(question)) throw new Error(`Exam task ${item.taskTypeId} must be a generated choice question`);
                return { part: partIndex, taskTypeId: item.taskTypeId, question };
            }),
        );
        const interleaved: ExamQuestion[] = [];
        for (let round = 0; queues.some((q) => q.length > round); round++) {
            for (const queue of queues) if (queue[round]) interleaved.push(queue[round]);
        }
        return interleaved;
    });
};

/** Chosen option per question id. */
export type ExamAnswers = Record<string, string>;

export interface ExamScore {
    correct: number;
    total: number;
    unanswered: number;
    byPart: { correct: number; total: number }[];
    byType: { taskTypeId: string; correct: number; total: number }[];
}

export const isRight = (q: ExamQuestion, answers: ExamAnswers) => answers[q.question.id] === q.question.correctOptionId;

export const scoreExam = (spec: ExamSpec, questions: ExamQuestion[], answers: ExamAnswers): ExamScore => {
    const typeIds = [...new Set(questions.map((q) => q.taskTypeId))];
    const tally = (list: ExamQuestion[]) => ({ correct: list.filter((q) => isRight(q, answers)).length, total: list.length });
    return {
        ...tally(questions),
        unanswered: questions.filter((q) => !(q.question.id in answers)).length,
        byPart: spec.parts.map((_, i) => tally(questions.filter((q) => q.part === i))),
        byType: typeIds.map((taskTypeId) => ({ taskTypeId, ...tally(questions.filter((q) => q.taskTypeId === taskTypeId)) })),
    };
};

/** A sitting in progress or finished, as kept in the browser. */
export interface ExamRun {
    examId: string;
    seed: number;
    startedAt: number;
    answers: ExamAnswers;
    flagged: string[];
    /** Set when the student finishes or time runs out. */
    finishedAt?: number;
}

export const deadline = (spec: ExamSpec, run: ExamRun) => run.startedAt + spec.minutes * 60_000;

/** "mm:ss" for the countdown; never negative. */
export const formatClock = (ms: number) => {
    const seconds = Math.max(0, Math.ceil(ms / 1000));
    return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
};
