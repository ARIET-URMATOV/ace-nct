import type { Attempt, ProgressState, ReviewItem, SkillMastery } from "./types";

const DAY = 24 * 60 * 60 * 1000;

/** Days until the next review after each successful one; after the last, the question leaves the notebook. */
export const REVIEW_INTERVAL_DAYS = [1, 3, 7];

/** Mastery is judged on the most recent attempts, so old mistakes stop counting once fixed. */
const RECENT_ATTEMPTS = 6;
const MASTERED_MIN_ATTEMPTS = 5;

/** How much an attempt proves the student knows the skill. */
export const attemptWeight = (a: Pick<Attempt, "correct" | "confident" | "hintsUsed">) => {
    if (!a.correct) return 0;
    if (!a.confident || a.hintsUsed > 0) return 0.5;
    return 1;
};

export const getSkillMastery = (attempts: Attempt[], skillId: string): SkillMastery => {
    const forSkill = attempts.filter((a) => a.skillId === skillId);
    if (forSkill.length === 0) return { level: "not-started", score: 0, attempts: 0 };

    const recent = forSkill.slice(-RECENT_ATTEMPTS);
    const score = recent.reduce((sum, a) => sum + attemptWeight(a), 0) / recent.length;

    const level =
        score >= 0.85 && forSkill.length >= MASTERED_MIN_ATTEMPTS ? "mastered"
            : score >= 0.6 ? "solid"
                : "learning";

    return { level, score, attempts: forSkill.length };
};

/**
 * Prerequisites to go back to when a student is struggling with a skill:
 * the skill has a low score after a few attempts and the prerequisite is not solid yet.
 */
export const getWeakPrerequisites = (
    attempts: Attempt[],
    skill: { id: string; prerequisites: string[] },
): string[] => {
    const mastery = getSkillMastery(attempts, skill.id);
    if (mastery.attempts < 3 || mastery.score >= 0.5) return [];
    return skill.prerequisites.filter((id) => {
        const level = getSkillMastery(attempts, id).level;
        return level === "not-started" || level === "learning";
    });
};

/**
 * Updates the mistakes notebook after an answer.
 * A wrong answer or a lucky guess puts the question on a 1-day review;
 * a confident correct answer to a due review moves it to the next interval or removes it.
 */
export const updateReviews = (
    reviews: Record<string, ReviewItem>,
    attempt: Attempt,
): Record<string, ReviewItem> => {
    // A topic the student has not studied yet is not something to review.
    if (attempt.source === "diagnostic") return reviews;
    const existing = reviews[attempt.questionId];
    const knewIt = attemptWeight(attempt) === 1;

    if (!knewIt) {
        return {
            ...reviews,
            [attempt.questionId]: { questionId: attempt.questionId, step: 0, dueAt: attempt.at + REVIEW_INTERVAL_DAYS[0] * DAY },
        };
    }

    // Answering again before it is due does not advance it: spacing is what makes it stick.
    if (!existing || attempt.at < existing.dueAt) return reviews;

    const nextStep = existing.step + 1;
    const rest = { ...reviews };
    delete rest[attempt.questionId];
    if (nextStep >= REVIEW_INTERVAL_DAYS.length) return rest;

    return {
        ...rest,
        [attempt.questionId]: { questionId: attempt.questionId, step: nextStep, dueAt: attempt.at + REVIEW_INTERVAL_DAYS[nextStep] * DAY },
    };
};

export const recordAttempt = (state: ProgressState, attempt: Attempt): ProgressState => ({
    ...state,
    attempts: [...state.attempts, attempt],
    reviews: updateReviews(state.reviews, attempt),
});

export const getDueReviews = (state: ProgressState, now: number) =>
    Object.values(state.reviews)
        .filter((r) => r.dueAt <= now)
        .sort((a, b) => a.dueAt - b.dueAt);

/**
 * Order for a practice session: never-seen questions first (easiest first),
 * then ones the student got wrong last time, then the rest, least recently seen first.
 */
export const orderQuestions = <Q extends { id: string; difficulty: number }>(
    questions: Q[],
    attempts: Attempt[],
): Q[] => {
    const last = new Map<string, Attempt>();
    for (const a of attempts) last.set(a.questionId, a);

    const rank = (q: Q) => {
        const a = last.get(q.id);
        if (!a) return 0;
        return attemptWeight(a) < 1 ? 1 : 2;
    };

    return [...questions].sort(
        (x, y) =>
            rank(x) - rank(y) ||
            (last.get(x.id)?.at ?? 0) - (last.get(y.id)?.at ?? 0) ||
            x.difficulty - y.difficulty,
    );
};

/** Questions answered correctly at least once, per difficulty level. */
export const getSolvedByDifficulty = (
    attempts: Attempt[],
    questions: { id: string; difficulty: number }[],
): Record<number, { solved: number; total: number }> => {
    const solvedIds = new Set(attempts.filter((a) => a.correct).map((a) => a.questionId));
    const result: Record<number, { solved: number; total: number }> = {};
    for (const q of questions) {
        const entry = (result[q.difficulty] ??= { solved: 0, total: 0 });
        entry.total++;
        if (solvedIds.has(q.id)) entry.solved++;
    }
    return result;
};

/** Calendar day in the student's local time zone, e.g. "2026-11-28". */
export const dayKey = (time: number | Date) => {
    const d = new Date(time);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export const getPracticeDays = (attempts: Attempt[]) => new Set(attempts.map((a) => dayKey(a.at)));

/** Practice days in a row that earn one streak freeze. */
export const FREEZE_EVERY = 7;
/** Freezes kept in reserve at most. */
export const MAX_FREEZES = 2;

/**
 * Consecutive practice days, with streak freezes. Every FREEZE_EVERY practice days in a row earn a
 * freeze (at most MAX_FREEZES in reserve); a missed day spends one instead of breaking the streak,
 * and does not add to its length. With no freeze left the streak breaks and the reserve is lost.
 * The current streak is still alive if the student practised yesterday but not yet today.
 * Everything is derived from the practice days, so two devices always agree.
 */
export const getStreaks = (days: Set<string>, now: number) => {
    const shift = (key: string, by: number) => {
        const [y, m, d] = key.split("-").map(Number);
        return dayKey(new Date(y, m - 1, d + by));
    };

    const today = dayKey(now);
    const frozen = new Set<string>();
    let current = 0;
    let best = 0;
    let freezes = 0;
    let sinceEarned = 0;
    if (days.size === 0) return { current, best, freezes, frozen };

    // Today counts once practised; until then it cannot break or freeze anything.
    const last = days.has(today) ? today : shift(today, -1);
    for (let day = [...days].sort()[0]; day <= last; day = shift(day, 1)) {
        if (days.has(day)) {
            current++;
            best = Math.max(best, current);
            if (++sinceEarned === FREEZE_EVERY) {
                freezes = Math.min(MAX_FREEZES, freezes + 1);
                sinceEarned = 0;
            }
        } else if (current > 0 && freezes > 0) {
            freezes--;
            frozen.add(day);
        } else {
            current = 0;
            freezes = 0;
            sinceEarned = 0;
        }
    }

    return { current, best, freezes, frozen };
};
