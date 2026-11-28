"use client"
import Link from "next/link";
import { getSkill, getSkillsForSubject, localize } from "@/entities/content";
import { getDueReviews, getSkillMastery } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { MasteryBadge } from "@/entities/progress/ui/MasteryBadge";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";

/** The course syllabus: topics in order, what each rests on, and the student's level. */
export const SkillMap = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const now = useNow();
    const skills = getSkillsForSubject(subjectId);
    const dueCount = now ? getDueReviews(progress, now).length : 0;

    return (
        <div className="space-y-8">
            {dueCount > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-pen bg-pen-soft px-5 py-4">
                    <p className="text-graphite">
                        На повторение сегодня: <span className="font-semibold">{dueCount} {plural(dueCount, ["задача", "задачи", "задач"])}</span>
                    </p>
                    <Link href="/review" className="px-4 py-2 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90">
                        Перейти к повторению
                    </Link>
                </div>
            )}

            <div>
                <div className="hidden sm:grid grid-cols-[40px_1fr_1fr_150px] gap-4 border-b-2 border-graphite pb-2 text-sm font-semibold text-pencil">
                    <span>№</span>
                    <span>Тема</span>
                    <span>Опирается на</span>
                    <span>Уровень</span>
                </div>
                <ol>
                    {skills.map((skill, i) => {
                        const mastery = getSkillMastery(progress.attempts, skill.id);
                        const shakyBase = skill.prerequisites.some((id) => {
                            const level = getSkillMastery(progress.attempts, id).level;
                            return level === "not-started" || level === "learning";
                        });

                        return (
                            <li key={skill.id} className="border-b border-rule">
                                <Link
                                    href={`/practice/${skill.id}`}
                                    className="group grid grid-cols-[32px_1fr] sm:grid-cols-[40px_1fr_1fr_150px] gap-x-4 gap-y-1 py-4 hover:bg-paper"
                                >
                                    <span className="text-pencil tabular-nums sm:pl-1">{i + 1}</span>
                                    <span className="font-semibold text-graphite group-hover:text-pen underline-offset-4 group-hover:underline">
                                        {localize(skill.title)}
                                    </span>
                                    <span className="col-start-2 sm:col-start-auto text-sm sm:text-base text-pencil">
                                        {skill.prerequisites.length === 0
                                            ? "Базовая тема"
                                            : skill.prerequisites.map((id) => localize(getSkill(id)?.title ?? { ru: id })).join(", ")}
                                        {mastery.level === "not-started" && shakyBase && (
                                            <span className="block text-sm text-gold">Рекомендуется сначала изучить эти темы</span>
                                        )}
                                    </span>
                                    <span className="col-start-2 sm:col-start-auto"><MasteryBadge level={mastery.level} /></span>
                                </Link>
                            </li>
                        );
                    })}
                </ol>
            </div>
        </div>
    );
};
