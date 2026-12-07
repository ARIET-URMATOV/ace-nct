import { recordAttempt } from "./engine";
import { emptyProgress, type Attempt, type ProgressState } from "./types";

/**
 * Progress from two places — this browser and the account on the server — merged into one.
 * Attempts are joined (the same answer recorded twice counts once) and replayed in time order,
 * so the mistakes notebook comes out exactly as if all answers were given on one device.
 */

const key = (a: Attempt) => `${a.at}|${a.questionId}|${a.correct ? 1 : 0}`;

export const mergeProgress = (base: ProgressState, incoming: ProgressState): ProgressState => {
    const seen = new Map<string, Attempt>();
    for (const a of [...base.attempts, ...incoming.attempts]) if (!seen.has(key(a))) seen.set(key(a), a);
    const attempts = [...seen.values()].sort((a, b) => a.at - b.at);
    const replayed = attempts.reduce(recordAttempt, emptyProgress());
    // The exam date: the newer copy wins, and a cleared date stays cleared only if set there.
    const examDate = incoming.examDate ?? base.examDate;
    return examDate ? { ...replayed, examDate } : replayed;
};

/** Limits for progress sent by a browser. */
export const MAX_ATTEMPTS = 20_000;

const isAttempt = (a: unknown): a is Attempt => {
    if (!a || typeof a !== "object") return false;
    const x = a as Record<string, unknown>;
    return typeof x.questionId === "string" && x.questionId.length <= 200
        && typeof x.skillId === "string" && x.skillId.length <= 200
        && typeof x.correct === "boolean" && typeof x.confident === "boolean"
        && Number.isInteger(x.hintsUsed) && (x.hintsUsed as number) >= 0 && (x.hintsUsed as number) <= 10
        && Number.isFinite(x.at) && (x.at as number) > 0
        && (x.source === undefined || x.source === "practice" || x.source === "diagnostic" || x.source === "exam");
};

/**
 * Untrusted progress (from a request body) reduced to what the site understands, or null.
 * Only attempts and the exam date are taken; the notebook is always rebuilt from attempts.
 */
export const parseProgress = (value: unknown): ProgressState | null => {
    if (!value || typeof value !== "object") return null;
    const v = value as Record<string, unknown>;
    if (v.version !== 1 || !Array.isArray(v.attempts) || v.attempts.length > MAX_ATTEMPTS) return null;
    if (!v.attempts.every(isAttempt)) return null;
    const examDate = typeof v.examDate === "string" && /^\d{4}-\d{2}-\d{2}$/.test(v.examDate) ? v.examDate : undefined;
    const attempts = (v.attempts as Attempt[]).map(({ questionId, skillId, correct, confident, hintsUsed, at, source }) =>
        (source ? { questionId, skillId, correct, confident, hintsUsed, at, source } : { questionId, skillId, correct, confident, hintsUsed, at }));
    return mergeProgress(emptyProgress(), { version: 1, attempts, reviews: {}, examDate });
};
