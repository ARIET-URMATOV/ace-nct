import { grades } from "./data/grades";
import { mathQuestions, mathSkills, mathSubject } from "./data/math";
import { russianQuestions, russianSkills, russianSubject } from "./data/russian";
import { tsoomoTaskTypes } from "./data/tsoomoBank";
import { tsoomoGenerators } from "./generators/tsoomo";
import { nidanTasks } from "./generators/nidan";
import { sandanTasks } from "./generators/sandan";
import { shodanMathTasks } from "./generators/shodanMath";
import type { ChoiceQuestion, GradeId, Question, Skill, Subject, TaskType } from "./model/types";

export * from "./model/types";
export { randomSeed } from "./generators/random";

const subjects: Subject[] = [mathSubject, russianSubject];
const skills: Skill[] = [...mathSkills, ...russianSkills];
const questions: ChoiceQuestion[] = [...mathQuestions, ...russianQuestions];

/** Bank tasks get their variant generator attached when one has been written. */
const taskTypes: TaskType[] = [
    ...tsoomoTaskTypes.map((t) => (tsoomoGenerators[t.id] ? { ...t, generate: tsoomoGenerators[t.id](t.id) } : t)),
    ...shodanMathTasks,
    ...nidanTasks,
    ...sandanTasks,
];

export const getSubjects = () => subjects;
export const getSubject = (id: string) => subjects.find((s) => s.id === id);

export const getSkill = (id: string) => skills.find((s) => s.id === id);
export const getSkillsForSubject = (subjectId: string) =>
    skills.filter((s) => s.subjectId === subjectId);

/** A hand-written question of the "Основа" course. */
export const getStaticQuestion = (id: string) => questions.find((q) => q.id === id);
export const getQuestionsForSkill = (skillId: string) =>
    questions.filter((q) => q.skillId === skillId);

export const getGrades = () => grades;
export const getGrade = (id: string) => grades.find((g) => g.id === id);

export const getTaskType = (id: string) => taskTypes.find((t) => t.id === id);
export const getTaskTypes = (subjectId: string, gradeId?: GradeId) =>
    taskTypes.filter((t) => t.subjectId === subjectId && (!gradeId || t.gradeId === gradeId));

/**
 * Any question by id:
 * "bank:<task type>" — the task from the bank;
 * "gen:<task type>:<seed>" — a generated variant, rebuilt exactly from its seed;
 * anything else — a hand-written "Основа" question.
 */
export const getQuestion = (id: string): Question | undefined => {
    if (id.startsWith("bank:")) return getTaskType(id.slice(5))?.original;
    if (id.startsWith("gen:")) {
        const [, taskTypeId, seed] = id.split(":");
        return getTaskType(taskTypeId)?.generate?.(Number(seed));
    }
    return getStaticQuestion(id);
};

/** Whether an id names a real question, without generating it: cheap enough for thousands of ids. */
export const questionExists = (id: string): boolean => {
    if (id.startsWith("bank:")) return Boolean(getTaskType(id.slice(5))?.original);
    if (id.startsWith("gen:")) {
        const [, taskTypeId, seed, extra] = id.split(":");
        return extra === undefined && /^(0|[1-9]\d{0,9})$/.test(seed ?? "") && Number(seed) < 2 ** 32 && Boolean(getTaskType(taskTypeId)?.generate);
    }
    return Boolean(getStaticQuestion(id));
};

export const getSkillCount = () => skills.length;
export const getQuestionCount = () => questions.length;

/** Longest chain of prerequisites below a skill: base topics are 0. */
export const getSkillDepth = (skill: Skill): number =>
    skill.prerequisites.length === 0
        ? 0
        : 1 + Math.max(...skill.prerequisites.map((id) => getSkillDepth(getSkill(id)!)));
