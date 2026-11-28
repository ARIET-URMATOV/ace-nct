"use client"
import Link from "next/link";
import { Check } from "lucide-react";
import { getSkill, getSkillDepth, getSkillsForSubject } from "@/entities/content";
import { dayKey, getDailyPlan, getExamPace } from "@/entities/progress";
import { setExamDate, useProgress } from "@/entities/progress/store/progressStore";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";

const Task = ({ done, children }: { done: boolean; children: React.ReactNode }) => {
    const l = useLocalize();
    return (
    <li className="flex gap-3">
        <span
            className={`mt-0.5 w-5 h-5 shrink-0 grid place-items-center border ${done ? "bg-pen border-pen text-on-pen" : "border-pencil"}`}
            aria-label={done ? l(L("выполнено", "аткарылды")) : l(L("не выполнено", "аткарылган жок"))}
        >
            {done && <Check className="w-3.5 h-3.5" strokeWidth={3} />}
        </span>
        <span className={`leading-snug ${done ? "text-pencil line-through" : "text-graphite"}`}>{children}</span>
    </li>
    );
};

/** Today's plan: due reviews and one session on the next topic, plus the pace to the exam date. */
export const DailyPlan = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const now = useNow();
    const l = useLocalize();

    if (!now) return <section className="border border-rule bg-sheet h-[220px]" aria-hidden="true" />;

    const skills = [...getSkillsForSubject(subjectId)].sort((a, b) => getSkillDepth(a) - getSkillDepth(b));
    const plan = getDailyPlan(progress, skills, now);
    const pace = getExamPace(progress, skills.map((s) => s.id), now);
    const nextSkill = plan.nextSkillId ? getSkill(plan.nextSkillId) : null;
    const reviewsDone = plan.reviewsDue === 0;

    return (
        <section className="border border-rule bg-sheet" aria-labelledby="plan-title">
            <h2 id="plan-title" className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">{l(L("План на сегодня", "Бүгүнкү план"))}</h2>
            <ol className="px-5 py-4 space-y-3">
                <Task done={reviewsDone}>
                    {reviewsDone ? (
                        l(L("Повторение ошибок: на сегодня задач нет", "Каталарды кайталоо: бүгүнгө маселе жок"))
                    ) : (
                        <Link href="/review" className="underline underline-offset-4 hover:text-pen">
                            {l(L(`Повторить ${plan.reviewsDue} ${plural(plan.reviewsDue, ["задачу", "задачи", "задач"])} из тетради ошибок`, `Каталар дептеринен ${plan.reviewsDue} маселени кайталоо`))}
                        </Link>
                    )}
                </Task>
                <Task done={plan.practisedToday}>
                    {nextSkill ? (
                        <Link href={`/practice/${nextSkill.id}`} className="underline underline-offset-4 hover:text-pen">
                            {l(L("Занятие по теме", "Сабак, тема:"))} «{l(nextSkill.title)}»
                        </Link>
                    ) : (
                        l(L("Все темы курса освоены", "Курстун бардык темалары өздөштүрүлдү"))
                    )}
                </Task>
            </ol>

            <div className="border-t border-rule px-5 py-4">
                <label htmlFor="exam-date" className="block text-xs text-pencil">{l(L("Дата экзамена", "Экзамендин күнү"))}</label>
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
                            {l(L("Сбросить", "Тазалоо"))}
                        </button>
                    )}
                </div>
                {pace && (
                    <p className="mt-3 text-sm leading-relaxed text-graphite">
                        {pace.daysLeft > 0 ? (
                            <>
                                {l(L(`До экзамена ${pace.daysLeft} ${plural(pace.daysLeft, ["день", "дня", "дней"])}.`, `Экзаменге ${pace.daysLeft} күн калды.`))}{" "}
                                {pace.remaining === 0
                                    ? l(L("Все темы освоены: продолжайте повторение.", "Бардык темалар өздөштүрүлдү: кайталоону улантыңыз."))
                                    : l(L(
                                        `Осталось освоить ${pace.remaining} ${plural(pace.remaining, ["тему", "темы", "тем"])}: примерно ${pace.perWeek} в неделю.`,
                                        `Дагы ${pace.remaining} теманы өздөштүрүү керек: жумасына болжол менен ${pace.perWeek}.`,
                                    ))}
                            </>
                        ) : pace.daysLeft === 0
                            ? l(L("Экзамен сегодня. Удачи!", "Экзамен бүгүн. Ийгилик!"))
                            : l(L("Дата экзамена прошла. Укажите новую дату.", "Экзамендин күнү өтүп кетти. Жаңы күндү көрсөтүңүз."))}
                    </p>
                )}
            </div>
        </section>
    );
};
