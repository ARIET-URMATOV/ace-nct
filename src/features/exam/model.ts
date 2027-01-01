import { getQuestion, getTaskTypes, type GradeId, type Localized, type Question } from "@/entities/content";
import { checkAnswer, type Submission } from "@/entities/content/lib/check";
import { createRng, int, pick } from "@/entities/content/generators/random";

export interface ExamItem {
    /** Each variant is drawn from one of these task types, picked at random when there are several. */
    taskTypeIds: string[];
    count: number;
}

export interface ExamPart {
    title: Localized;
    items: ExamItem[];
}

export interface ExamSpec {
    id: string;
    /** The rank whose tasks the exam is made of; the page links back to it. */
    gradeId: GradeId;
    title: Localized;
    minutes: number;
    /** Number of the first task as in the real exam: ОГЭ part 2 starts at 20. */
    firstNumber?: number;
    /** What is special about this exam, shown with the common rules before the start. */
    notes: Localized[];
    parts: ExamPart[];
}

const L = (ru: string, ky: string): Localized => ({ ru, ky });

/**
 * A shortened ОРТ math test: the comparison part first, then five-option tasks, one timer.
 * It grows to the full length as more ОРТ task types are written.
 */
export const ortMathExam: ExamSpec = {
    id: "ort-math",
    gradeId: "shodan",
    title: L("Пробный тест ОРТ: математика", "ЖРТ сыноо тести: математика"),
    minutes: 30,
    notes: [L("Это сокращённая версия теста. Полная версия появится, когда будут готовы все типы задач ОРТ.", "Бул тесттин кыскартылган версиясы. Толук версия ЖРТнын бардык маселе түрлөрү даяр болгондо кошулат.")],
    parts: [
        {
            title: L("Часть I. Сравнение величин", "I бөлүк. Чоңдуктарды салыштыруу"),
            items: [
                { taskTypeIds: ["ort-compare-fractions"], count: 3 },
                { taskTypeIds: ["ort-compare-logarithms"], count: 3 },
                { taskTypeIds: ["ort-compare-operation"], count: 3 },
                { taskTypeIds: ["ort-compare-condition"], count: 3 },
            ],
        },
        {
            title: L("Часть II. Выбор ответа", "II бөлүк. Жооп тандоо"),
            items: [
                { taskTypeIds: ["ort-mean-table"], count: 4 },
                { taskTypeIds: ["ort-percent-two-step"], count: 4 },
            ],
        },
    ],
};

/** Every generated task type for one task number of an exam, drawn from once. */
const examTask = (exam: "oge" | "ege", number: number): ExamItem => ({
    taskTypeIds: getTaskTypes("math", "nidan").filter((t) => t.exam?.id === exam && t.exam.number === number && t.generate).map((t) => t.id),
    count: 1,
});

/** ОГЭ part 2: tasks 20–25, one of each, drawn from all task types written for that number. */
export const ogeMathExam: ExamSpec = {
    id: "oge-math",
    gradeId: "nidan",
    title: L("Пробный ОГЭ: математика, часть 2", "ОГЭ сыноосу: математика, 2-бөлүк"),
    minutes: 120,
    firstNumber: 20,
    notes: [
        L("На экзамене задания второй части оцениваются по записи решения. Здесь проверяется только ответ, поэтому записывайте решение полностью на бумаге.", "Экзаменде экинчи бөлүктүн тапшырмалары чыгарылыштын жазылышы боюнча бааланат. Бул жерде жооп гана текшерилет, ошондуктан чыгарылышты кагазга толук жазыңыз."),
        L("Задание 24 — доказательство. После завершения сравните своё доказательство с образцом и отметьте результат сами.", "24-тапшырма — далилдөө. Аяктагандан кийин далилдөөңүздү үлгү менен салыштырып, натыйжаны өзүңүз белгилеңиз."),
    ],
    parts: [
        {
            title: L("Часть 2. Развёрнутый ответ", "2-бөлүк. Толук жооп"),
            items: [20, 21, 22, 23, 24, 25].map((n) => examTask("oge", n)),
        },
    ],
};

/** ЕГЭ profile level, part 2: tasks 13–19, one of each, drawn from all task types written for that number. */
export const egeMathExam: ExamSpec = {
    id: "ege-math",
    gradeId: "nidan",
    title: L("Пробный ЕГЭ: профильная математика, часть 2", "ЕГЭ сыноосу: профилдик математика, 2-бөлүк"),
    minutes: 150,
    firstNumber: 13,
    notes: [
        L("На экзамене задания второй части оцениваются по записи решения. Здесь проверяется только ответ, поэтому записывайте решение полностью на бумаге.", "Экзаменде экинчи бөлүктүн тапшырмалары чыгарылыштын жазылышы боюнча бааланат. Бул жерде жооп гана текшерилет, ошондуктан чыгарылышты кагазга толук жазыңыз."),
        L("В заданиях 14 и 17 проверяется ответ пункта «б». Доказательство пункта «а» сравните с образцом в разборе после завершения.", "14 жана 17-тапшырмаларда «б» пунктунун жообу текшерилет. «а» пунктунун далилдөөсүн аяктагандан кийин талдоодогу үлгү менен салыштырыңыз."),
    ],
    parts: [
        {
            title: L("Часть 2. Развёрнутый ответ", "2-бөлүк. Толук жооп"),
            items: [13, 14, 15, 16, 17, 18, 19].map((n) => examTask("ege", n)),
        },
    ],
};

export const exams: ExamSpec[] = [ortMathExam, ogeMathExam, egeMathExam];
export const getExam = (id: string) => exams.find((e) => e.id === id);

export interface ExamQuestion {
    part: number;
    taskTypeId: string;
    question: Question;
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
                // A single type draws nothing extra from the seed, so ОРТ sittings keep their variants.
                const taskTypeId = item.taskTypeIds.length === 1 ? item.taskTypeIds[0] : pick(rng, item.taskTypeIds);
                const question = getQuestion(`gen:${taskTypeId}:${int(rng, 1, 2 ** 31 - 2)}`);
                if (!question) throw new Error(`Exam task ${taskTypeId} must be a generated question`);
                return { part: partIndex, taskTypeId, question };
            }),
        );
        const interleaved: ExamQuestion[] = [];
        for (let round = 0; queues.some((q) => q.length > round); round++) {
            for (const queue of queues) if (queue[round]) interleaved.push(queue[round]);
        }
        return interleaved;
    });
};

/** What the student entered, per question id. A proof gets its entry only when self-checked after the end. */
export type ExamAnswers = Record<string, Submission>;

/** A proof is written on paper and marked by the student after the exam, not answered during it. */
export const isSelfChecked = (q: ExamQuestion) => q.question.kind === "proof";

/** Whether the question has an answer to check. An empty root list counts: it means "no roots". */
export const hasAnswer = (q: ExamQuestion, answers: ExamAnswers) => {
    const a = answers[q.question.id];
    if (!a) return false;
    return a.kind === "fields" ? a.inputs.some((v) => v.trim() !== "") : true;
};

export interface ExamScore {
    correct: number;
    total: number;
    /** Questions that could have been answered during the exam but were not. */
    unanswered: number;
    /** Proofs not yet compared with the model solution. */
    pending: number;
    byPart: { correct: number; total: number }[];
    byType: { taskTypeId: string; correct: number; total: number }[];
}

export const isRight = (q: ExamQuestion, answers: ExamAnswers) =>
    hasAnswer(q, answers) && checkAnswer(q.question, answers[q.question.id]).status === "correct";

export const scoreExam = (spec: ExamSpec, questions: ExamQuestion[], answers: ExamAnswers): ExamScore => {
    const typeIds = [...new Set(questions.map((q) => q.taskTypeId))];
    const tally = (list: ExamQuestion[]) => ({ correct: list.filter((q) => isRight(q, answers)).length, total: list.length });
    return {
        ...tally(questions),
        unanswered: questions.filter((q) => !isSelfChecked(q) && !hasAnswer(q, answers)).length,
        pending: questions.filter((q) => isSelfChecked(q) && !hasAnswer(q, answers)).length,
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
