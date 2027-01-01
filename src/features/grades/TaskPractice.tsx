"use client"
import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getGrade, getSubject, getTaskType, randomSeed, type Question } from "@/entities/content";
import { categories } from "@/entities/content/data/categories";
import { getSkillMastery } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { MasteryBadge } from "@/entities/progress/ui/MasteryBadge";
import { PracticeSession, type SessionSummary } from "@/features/practice/PracticeSession";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { TaskStats } from "./TaskStats";

const SESSION_SIZE = 5;

/**
 * A session for one task type: the bank task first (until it has been solved),
 * then fresh variants with new seeds. Kept outside the component: it uses randomness.
 */
const buildSession = (taskTypeId: string, solvedOriginal: boolean): Question[] => {
    const type = getTaskType(taskTypeId)!;
    const tasks: Question[] = [];
    if (type.original && (!solvedOriginal || !type.generate)) tasks.push(type.original);
    if (type.generate) while (tasks.length < SESSION_SIZE) tasks.push(type.generate(randomSeed()));
    return tasks;
};

const primary = "px-6 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90";
const secondary = "px-6 py-2.5 rounded-sm border border-graphite text-graphite font-medium text-center hover:bg-paper";

export const TaskPractice = ({ taskTypeId }: { taskTypeId: string }) => {
    const t = useTranslations("Grade");
    const l = useLocalize();
    const progress = useProgress();
    const [session, setSession] = useState<Question[] | null>(null);
    const [summary, setSummary] = useState<SessionSummary | null>(null);

    const type = getTaskType(taskTypeId)!;
    const grade = getGrade(type.gradeId)!;
    const subject = getSubject(type.subjectId)!;
    const mastery = getSkillMastery(progress.attempts, type.id);
    const gradeHref = `/subjects/${type.subjectId}/grades/${type.gradeId}`;
    const solvedOriginal = progress.attempts.some((a) => a.questionId === type.original?.id && a.correct);

    const start = () => {
        setSummary(null);
        setSession(buildSession(type.id, solvedOriginal));
    };

    return (
        <>
            <div className="mb-8">
                <nav aria-label={l({ ru: "Путь", ky: "Жол" })} className="text-sm text-pencil">
                    <Link href="/subjects" className="hover:text-graphite">{t("subjects")}</Link>
                    <span className="mx-2">/</span>
                    <Link href={`/subjects/${type.subjectId}`} className="hover:text-graphite">{l(subject.title)}</Link>
                    <span className="mx-2">/</span>
                    <Link href={gradeHref} className="hover:text-graphite">{l(grade.title)}</Link>
                </nav>
                <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-graphite">{l(type.title)}</h1>
                <p className="mt-2 text-pencil">{l(categories.find((c) => c.id === type.category)!.name)}</p>
                <TaskStats taskTypeId={type.id} />
                <div className="mt-3"><MasteryBadge level={mastery.level} /></div>
            </div>

            {session && !summary ? (
                <PracticeSession questions={session} onFinish={setSummary} />
            ) : summary ? (
                <div className="border border-rule bg-sheet">
                    <div className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{t("summary")}</div>
                    <div className="p-6 space-y-5">
                        <p className="font-serif text-3xl text-graphite">{t("result", { correct: summary.correct, total: summary.total })}</p>
                        <div className="flex flex-col sm:flex-row gap-3">
                            <button type="button" onClick={start} className={primary}>{t("again")}</button>
                            <Link href={gradeHref} className={secondary}>{t("backToGrade")}</Link>
                        </div>
                    </div>
                </div>
            ) : (
                <div className="border border-rule bg-sheet p-6 space-y-5">
                    <p className="leading-relaxed text-graphite">{type.generate ? (type.original ? t("aboutVariants") : t("aboutGenerated")) : t("aboutBank")}</p>
                    <button type="button" onClick={start} className={`w-full sm:w-auto ${primary}`}>
                        {type.generate ? t("startVariants") : t("startOne")}
                    </button>
                </div>
            )}
        </>
    );
};
