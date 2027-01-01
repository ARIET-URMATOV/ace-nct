import type { Question } from "@/entities/content";
import type { Attempt } from "@/entities/progress/model/types";

/** What the browser sends for one answer; mirrors `AnswerReport` on the server. */
export interface AnswerReport {
    taskTypeId: string;
    correct: boolean;
}

/** Same limit as the server's MAX_BATCH. */
const BATCH = 50;
const DELAY_MS = 5000;

/**
 * Whether an answer goes into the statistics, and under which task type.
 * Only the first try at a variant, without hints, of an exam task type. Retries and mistake reviews
 * would make a task look easier than it is, questions skipped in a mock exam harder; entrance-test
 * answers are course questions; a proof is marked by the student, not checked.
 */
export const toReport = (attempt: Attempt, previous: readonly Attempt[], getQuestion: (id: string) => Question | undefined): AnswerReport | null => {
    const [origin, taskTypeId] = attempt.questionId.split(":");
    if ((origin !== "gen" && origin !== "bank") || !taskTypeId) return null;
    if (attempt.hintsUsed > 0 || attempt.source === "diagnostic") return null;
    // A mock exam saves its unanswered questions as not confident: skipped, not answered.
    if (attempt.source === "exam" && !attempt.confident) return null;
    if (previous.some((a) => a.questionId === attempt.questionId)) return null;
    const question = getQuestion(attempt.questionId);
    if (!question || question.kind === "proof") return null;
    return { taskTypeId, correct: attempt.correct };
};

let queue: AnswerReport[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

/** Sends what is queued. Statistics are best effort: a failed request is dropped, never retried. */
const flush = () => {
    clearTimeout(timer);
    timer = undefined;
    while (queue.length > 0) {
        const batch = queue.slice(0, BATCH);
        queue = queue.slice(BATCH);
        fetch("/api/stats", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify(batch),
            // Lets the request finish when the student closes the page right after answering.
            keepalive: true,
        }).catch(() => {});
    }
};

let listening = false;

/**
 * Queues an answer for the statistics, if it counts; sent a few seconds later or when the page is hidden.
 * The content is imported lazily: the progress store is on every page, and the landing page must not
 * load all task generators. A page where a task was just answered has them loaded already.
 */
export const reportAttempt = async (attempt: Attempt, previous: readonly Attempt[]) => {
    if (typeof window === "undefined") return;
    const { getQuestion } = await import("@/entities/content");
    const report = toReport(attempt, previous, getQuestion);
    if (!report) return;
    queue.push(report);
    if (!listening) {
        listening = true;
        document.addEventListener("visibilitychange", () => {
            if (document.visibilityState === "hidden") flush();
        });
    }
    if (queue.length >= BATCH) flush();
    else timer ??= setTimeout(flush, DELAY_MS);
};
