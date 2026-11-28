"use client"
import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { getQuestionsForSkill, getSkillsForSubject } from "@/entities/content";
import { dayKey, getPracticeDays, getSolvedByDifficulty, getStreaks } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";
import { DailyPlan } from "./DailyPlan";

const difficultyNames: Record<number, string> = { 1: "Базовый уровень", 2: "Средний уровень", 3: "Сложный уровень" };
const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const monthFormat = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" });

const days = (n: number) => `${n} ${plural(n, ["день", "дня", "дней"])}`;

const Solved = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const questions = getSkillsForSubject(subjectId).flatMap((s) => getQuestionsForSkill(s.id));
    const byDifficulty = getSolvedByDifficulty(progress.attempts, questions);
    const solved = Object.values(byDifficulty).reduce((n, d) => n + d.solved, 0);

    return (
        <section className="border border-rule bg-sheet" aria-labelledby="solved-title">
            <h2 id="solved-title" className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">Решено задач</h2>
            <div className="px-5 py-5">
                <p className="font-serif text-4xl font-semibold text-graphite">
                    {solved}<span className="text-xl text-pencil font-normal"> / {questions.length}</span>
                </p>
                <dl className="mt-5 space-y-3">
                    {Object.entries(byDifficulty).map(([level, { solved, total }]) => (
                        <div key={level}>
                            <div className="flex justify-between text-sm">
                                <dt className="text-pencil">{difficultyNames[Number(level)]}</dt>
                                <dd className="text-graphite tabular-nums">{solved} / {total}</dd>
                            </div>
                            <div className="mt-1.5 h-1 bg-rule" aria-hidden="true">
                                <div className="h-full bg-pen" style={{ width: `${(solved / total) * 100}%` }} />
                            </div>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
};

/** Month calendar of practice days, Monday first, with current and best streak. */
const Calendar = () => {
    const progress = useProgress();
    const now = useNow();
    const [monthOffset, setMonthOffset] = useState(0);

    if (!now) return <section className="border border-rule bg-sheet h-[420px]" aria-hidden="true" />;

    const practiced = getPracticeDays(progress.attempts);
    const streaks = getStreaks(practiced, now);
    const today = new Date(now);
    const first = new Date(today.getFullYear(), today.getMonth() + monthOffset, 1);
    const daysInMonth = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    const leading = (first.getDay() + 6) % 7;
    const todayKey = dayKey(now);

    return (
        <section className="border border-rule bg-sheet" aria-labelledby="calendar-title">
            <div className="flex items-center justify-between border-b border-rule px-2 py-1.5">
                <button type="button" onClick={() => setMonthOffset((m) => m - 1)} aria-label="Предыдущий месяц" className="w-9 h-9 grid place-items-center text-pencil hover:text-graphite">
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <h2 id="calendar-title" className="text-sm font-semibold text-graphite capitalize">{monthFormat.format(first)}</h2>
                <button
                    type="button"
                    onClick={() => setMonthOffset((m) => m + 1)}
                    disabled={monthOffset >= 0}
                    aria-label="Следующий месяц"
                    className="w-9 h-9 grid place-items-center text-pencil hover:text-graphite disabled:opacity-30"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>

            <div className="px-4 py-4">
                <div className="grid grid-cols-7 gap-1 text-center text-xs text-pencil" aria-hidden="true">
                    {weekdays.map((d) => <span key={d} className="py-1">{d}</span>)}
                </div>
                <ol className="grid grid-cols-7 gap-1 text-center text-sm">
                    {Array.from({ length: leading }, (_, i) => <li key={`e${i}`} aria-hidden="true" />)}
                    {Array.from({ length: daysInMonth }, (_, i) => {
                        const date = new Date(first.getFullYear(), first.getMonth(), i + 1);
                        const key = dayKey(date);
                        const done = practiced.has(key);
                        const isToday = key === todayKey;
                        return (
                            <li
                                key={key}
                                className={`aspect-square grid place-items-center tabular-nums ${
                                    done ? "bg-pen text-on-pen font-semibold" : "text-graphite"
                                } ${isToday ? "outline outline-2 -outline-offset-2 outline-graphite" : ""}`}
                            >
                                <span className="sr-only">{done ? "Занимались: " : ""}</span>
                                {i + 1}
                            </li>
                        );
                    })}
                </ol>
            </div>

            <dl className="grid grid-cols-2 border-t border-rule">
                <div className="px-4 py-3 border-r border-rule">
                    <dt className="text-xs text-pencil">Текущая серия</dt>
                    <dd className="mt-1 font-semibold text-graphite">{days(streaks.current)}</dd>
                </div>
                <div className="px-4 py-3">
                    <dt className="text-xs text-pencil">Лучшая серия</dt>
                    <dd className="mt-1 font-semibold text-graphite">{days(streaks.best)}</dd>
                </div>
            </dl>
            <p className="border-t border-rule px-4 py-3 text-xs leading-relaxed text-pencil">
                Решайте хотя бы одну задачу в день, чтобы серия не прерывалась.
            </p>
        </section>
    );
};

export const ProgressPanel = ({ subjectId }: { subjectId: string }) => (
    <div className="space-y-6">
        <DailyPlan subjectId={subjectId} />
        <Solved subjectId={subjectId} />
        <Calendar />
    </div>
);
