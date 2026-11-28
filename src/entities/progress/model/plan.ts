import { dayKey, getDueReviews, getSkillMastery } from "./engine";
import type { ProgressState } from "./types";

const DAY = 24 * 60 * 60 * 1000;

interface PlanSkill {
    id: string;
    prerequisites: string[];
}

/**
 * The topic to study next: the first one in course order that is not mastered yet
 * and whose prerequisites are at least solid. Null when the whole course is mastered.
 */
export const getNextSkill = (state: ProgressState, skillsInOrder: PlanSkill[]): string | null => {
    const level = (id: string) => getSkillMastery(state.attempts, id).level;
    const next = skillsInOrder.find(
        (s) => level(s.id) !== "mastered" && s.prerequisites.every((p) => level(p) === "solid" || level(p) === "mastered"),
    );
    return next?.id ?? null;
};

export interface DailyPlan {
    reviewsDue: number;
    nextSkillId: string | null;
    /** The student already had a practice session on the next topic today. */
    practisedToday: boolean;
}

export const getDailyPlan = (state: ProgressState, skillsInOrder: PlanSkill[], now: number): DailyPlan => {
    const nextSkillId = getNextSkill(state, skillsInOrder);
    const today = dayKey(now);
    return {
        reviewsDue: getDueReviews(state, now).length,
        nextSkillId,
        practisedToday: state.attempts.some(
            (a) => a.skillId === nextSkillId && a.source !== "diagnostic" && dayKey(a.at) === today,
        ),
    };
};

/** Days left until the exam and the pace needed to master the remaining topics in time. */
export const getExamPace = (state: ProgressState, skillIds: string[], now: number) => {
    if (!state.examDate) return null;
    const [y, m, d] = state.examDate.split("-").map(Number);
    const startOfToday = new Date(new Date(now).setHours(0, 0, 0, 0)).getTime();
    const daysLeft = Math.round((new Date(y, m - 1, d).getTime() - startOfToday) / DAY);
    const remaining = skillIds.filter((id) => getSkillMastery(state.attempts, id).level !== "mastered").length;
    const weeks = Math.max(daysLeft, 1) / 7;
    return { daysLeft, remaining, perWeek: remaining === 0 ? 0 : Math.ceil(remaining / weeks) };
};
