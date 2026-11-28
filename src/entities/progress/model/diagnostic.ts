/**
 * Entrance test: two questions per skill, base skills first. A skill is not tested
 * when one of its prerequisites turned out to be a gap, since its result would say nothing new.
 */

export const QUESTIONS_PER_SKILL = 2;

export type DiagnosticResult = "known" | "partial" | "gap" | "skipped";

interface DiagnosticSkill {
    id: string;
    prerequisites: string[];
}

export interface DiagnosticPlan {
    /** Skills in test order (prerequisites before dependants) with the questions to ask. */
    steps: { skillId: string; questionIds: string[] }[];
}

/** question id → answered correctly. */
export type DiagnosticAnswers = Record<string, boolean>;

/**
 * Picks the easiest questions of each skill, keeping the skills in an order where every
 * prerequisite comes before the skills that rest on it.
 */
export const buildDiagnostic = (
    skills: (DiagnosticSkill & { depth: number })[],
    questionsBySkill: Record<string, { id: string; difficulty: number }[]>,
): DiagnosticPlan => ({
    steps: [...skills]
        .sort((a, b) => a.depth - b.depth)
        .map((s) => ({
            skillId: s.id,
            questionIds: [...(questionsBySkill[s.id] ?? [])]
                .sort((a, b) => a.difficulty - b.difficulty)
                .slice(0, QUESTIONS_PER_SKILL)
                .map((q) => q.id),
        }))
        .filter((step) => step.questionIds.length > 0),
});

const resultOf = (step: DiagnosticPlan["steps"][number], answers: DiagnosticAnswers): DiagnosticResult | null => {
    if (step.questionIds.some((id) => !(id in answers))) return null;
    const correct = step.questionIds.filter((id) => answers[id]).length;
    if (correct === step.questionIds.length) return "known";
    return correct === 0 ? "gap" : "partial";
};

/** Result per skill so far; unfinished skills are absent. */
export const getDiagnosticResults = (
    plan: DiagnosticPlan,
    skills: DiagnosticSkill[],
    answers: DiagnosticAnswers,
): Record<string, DiagnosticResult> => {
    const byId = new Map(skills.map((s) => [s.id, s]));
    const results: Record<string, DiagnosticResult> = {};
    for (const step of plan.steps) {
        const blocked = byId.get(step.skillId)!.prerequisites.some((p) => results[p] === "gap" || results[p] === "skipped");
        if (blocked) {
            results[step.skillId] = "skipped";
            continue;
        }
        const result = resultOf(step, answers);
        if (result === null) break;
        results[step.skillId] = result;
    }
    return results;
};

/** The next question to ask, or null when the test is complete. */
export const getNextDiagnosticQuestion = (
    plan: DiagnosticPlan,
    skills: DiagnosticSkill[],
    answers: DiagnosticAnswers,
): { skillId: string; questionId: string } | null => {
    const results = getDiagnosticResults(plan, skills, answers);
    const step = plan.steps.find((s) => !(s.skillId in results));
    if (!step) return null;
    return { skillId: step.skillId, questionId: step.questionIds.find((id) => !(id in answers))! };
};

/**
 * Where to start studying: the first skill in course order that is not known yet and
 * whose prerequisites are at least partially known. Null when everything is known.
 */
export const recommendStart = (
    plan: DiagnosticPlan,
    skills: DiagnosticSkill[],
    results: Record<string, DiagnosticResult>,
): string | null => {
    const byId = new Map(skills.map((s) => [s.id, s]));
    for (const step of plan.steps) {
        if (results[step.skillId] === "known") continue;
        const ready = byId.get(step.skillId)!.prerequisites.every((p) => results[p] === "known" || results[p] === "partial");
        if (ready) return step.skillId;
    }
    return null;
};
