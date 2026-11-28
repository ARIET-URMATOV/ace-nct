"use client"
import Link from "next/link";
import { Check } from "lucide-react";
import { getSkill, getSkillDepth, getSkillsForSubject, localize } from "@/entities/content";
import { dayKey, getDailyPlan, getExamPace } from "@/entities/progress";
import { setExamDate, useProgress } from "@/entities/progress/store/progressStore";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";

const Task = ({ done, children }: { done: boolean; children: React.ReactNode }) => (
    <li className="flex gap-3">
        <span
            className={`mt-0.5 w-5 h-5 shrink-0 grid place-items-center border ${done ? "bg-pen border-pen text-on-pen" : "border-pencil"}`}
            aria-label={done ? "выполнено" : "не выполнено"}
        >
            {done && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
        </span>
        <span className={`leading-snug ${done ? "text-pencil line-through" : "text-graphite"}`}>{children}</span>
    </li>
);

/** Today's plan: due reviews and one session on the next topic, plus the pace to the exam date. */
export const DailyPlan = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const now = useNow();

    if (!now) return <section className="border border-rule bg-sheet h-[220px]" aria-hidden="true" />;

    const skills = [...getSkillsForSubject(subjectId)].sort((a, b) => getSkillDepth(a) - getSkillDepth(b));
    const plan = getDailyPlan(progress, skills, now);
    const pace = getExamPace(progress, skills.map((s) => s.id), now);
    const nextSkill = plan.nextSkillId ? getSkill(plan.nextSkillId) : null;
    const reviewsDone = plan.reviewsDue === 0;

    return (
        <section className="border border-rule bg-sheet" aria-labelledby="plan-title">
            <h2 id="plan-title" className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">План на сегодня</h2>
            <ol className="px-5 py-4 space-y-3">
                <Task done={reviewsDone}>
                    {reviewsDone ? (
                        "Повторение ошибок: на сегодня задач нет"
                    ) : (
                        <Link href="/review" className="underline underline-offset-4 hover:text-pen">
                            Повторить {plan.reviewsDue} {plural(plan.reviewsDue, ["задачу", "задачи", "задач"])} из тетради ошибок
                        </Link>
                    )}
                </Task>
                <Task done={plan.practisedToday}>
                    {nextSkill ? (
                        <Link href={`/practice/${nextSkill.id}`} className="underline underline-offset-4 hover:text-pen">
                            Занятие по теме «{localize(nextSkill.title)}»
                        </Link>
                    ) : (
                        "Все темы курса освоены"
                    )}
                </Task>
            </ol>

            <div className="border-t border-rule px-5 py-4">
                <label htmlFor="exam-date" className="block text-xs text-pencil">Дата экзамена</label>
                <div className="mt-1.5 flex items-center gap-3">
                    <input
                        id="exam-date"
                        type="date"
                        value={progress.examDate ?? ""}
                        min={dayKey(now)}
                        onChange={(e) => setExamDate(e.target.value || null)}
                        className="flex-1 min-w-0 px-2 py-1.5 border border-rule bg-sheet text-graphite [color-scheme:light] dark:[color-scheme:dark]"
                    />
                    {progress.examDate && (
                        <button type="button" onClick={() => setExamDate(null)} className="text-sm text-pencil hover:text-graphite">
                            Сбросить
                        </button>
                    )}
                </div>
                {pace && (
                    <p className="mt-3 text-sm leading-relaxed text-graphite">
                        {pace.daysLeft > 0 ? (
                            <>
                                До экзамена {pace.daysLeft} {plural(pace.daysLeft, ["день", "дня", "дней"])}.{" "}
                                {pace.remaining === 0
                                    ? "Все темы освоены: продолжайте повторение."
                                    : `Осталось освоить ${pace.remaining} ${plural(pace.remaining, ["тему", "темы", "тем"])}: примерно ${pace.perWeek} в неделю.`}
                            </>
                        ) : pace.daysLeft === 0 ? "Экзамен сегодня. Удачи!" : "Дата экзамена прошла. Укажите новую дату."}
                    </p>
                )}
            </div>
        </section>
    );
};
