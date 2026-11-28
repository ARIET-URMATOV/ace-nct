"use client"
import Link from "next/link";
import { useTranslations } from "next-intl";
import { getGrades, getTaskTypes } from "@/entities/content";
import { getSkillMastery } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useLocalize } from "@/shared/hooks/useLocalize";

/** Основа → Shodan → Nidan → Sandan: where the student is and what comes next. */
export const GradeLadder = ({ subjectId }: { subjectId: string }) => {
    const t = useTranslations("Grade");
    const l = useLocalize();
    const progress = useProgress();
    const masteredIn = (gradeId: Parameters<typeof getTaskTypes>[1]) =>
        getTaskTypes(subjectId, gradeId).filter((type) => getSkillMastery(progress.attempts, type.id).level === "mastered").length;

    const steps = [
        { key: "foundation", rank: t("foundationRank"), title: t("foundation"), exams: t("foundationExams"), description: t("foundationDescription"), href: null as string | null, count: null as number | null, mastered: 0, available: true },
        ...getGrades().map((g) => ({
            key: g.id,
            rank: l(g.rank),
            title: l(g.title),
            exams: l(g.exams),
            description: l(g.description),
            href: g.available ? `/subjects/${subjectId}/grades/${g.id}` : null,
            count: g.available ? getTaskTypes(subjectId, g.id).length : null,
            mastered: g.available ? masteredIn(g.id) : 0,
            available: g.available,
        })),
    ];

    return (
        <section aria-labelledby="ladder-title" className="mb-12">
            <h2 id="ladder-title" className="font-serif text-2xl font-semibold text-graphite mb-4">{t("ladderTitle")}</h2>
            <ol className="grid gap-px bg-rule border border-rule sm:grid-cols-2 lg:grid-cols-4">
                {steps.map((s) => (
                    <li key={s.key} className={`bg-sheet p-5 flex flex-col ${s.available ? "" : "text-pencil"}`}>
                        <span className="text-sm text-gold font-semibold">{s.rank}</span>
                        <span className={`mt-1 font-serif text-2xl font-semibold ${s.available ? "text-graphite" : "text-pencil"}`}>{s.title}</span>
                        <span className="mt-1 text-sm text-pencil">{s.exams}</span>
                        <p className="mt-3 text-sm leading-relaxed text-pencil flex-1">{s.description}</p>
                        {s.count !== null && (
                            <div className="mt-4">
                                <div className="h-1 bg-rule" aria-hidden="true">
                                    <div className="h-full bg-pen" style={{ width: `${(s.mastered / s.count) * 100}%` }} />
                                </div>
                                <p className="mt-1.5 text-xs text-pencil">
                                    {s.mastered === s.count ? t("earned") : t("masteredOf", { done: s.mastered, total: s.count })}
                                </p>
                            </div>
                        )}
                        <span className="mt-4 text-sm">
                            {s.href ? (
                                <Link href={s.href} className="text-pen font-medium underline underline-offset-4">
                                    {t("open")} · {t("tasks", { count: s.count ?? 0 })}
                                </Link>
                            ) : s.available ? (
                                <span className="font-medium text-graphite">{t("current")}</span>
                            ) : (
                                <span>{t("soon")}</span>
                            )}
                        </span>
                    </li>
                ))}
            </ol>
        </section>
    );
};
