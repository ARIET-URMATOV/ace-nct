"use client"
import { useState } from "react";
import { ChevronLeft, ChevronRight, Snowflake } from "lucide-react";
import { getQuestionsForSkill, getSkillsForSubject } from "@/entities/content";
import { dayKey, FREEZE_EVERY, getPracticeDays, getSolvedByDifficulty, getStreaks, MAX_FREEZES } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { ShareProgress } from "@/features/share/ShareProgress";
import { TelegramReminders } from "@/features/telegram/TelegramReminders";
import { DailyPlan } from "./DailyPlan";

const difficultyNames = {
    1: L("Базовый уровень", "Базалык деңгээл"),
    2: L("Средний уровень", "Орто деңгээл"),
    3: L("Сложный уровень", "Татаал деңгээл"),
} as const;
const weekdays = { ru: ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"], ky: ["Дш", "Шш", "Шр", "Бш", "Жм", "Иш", "Жк"] };
// The Kyrgyz long format reads "2026-ж., ноябрь"; the calendar heading wants "ноябрь 2026" in both languages.
const monthFormats = {
    ru: new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" }),
    ky: { format: (d: Date) => `${new Intl.DateTimeFormat("ky-KG", { month: "long" }).format(d)} ${d.getFullYear()}` },
};

const days = (n: number) => L(`${n} ${plural(n, ["день", "дня", "дней"])}`, `${n} күн`);

const Solved = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const questions = getSkillsForSubject(subjectId).flatMap((s) => getQuestionsForSkill(s.id));
    const byDifficulty = getSolvedByDifficulty(progress.attempts, questions);
    const l = useLocalize();
    const solved = Object.values(byDifficulty).reduce((n, d) => n + d.solved, 0);

    return (
        <section className="border border-rule bg-sheet" aria-labelledby="solved-title">
            <h2 id="solved-title" className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">{l(L("Решено задач", "Чыгарылган маселелер"))}</h2>
            <div className="px-5 py-5">
                <p className="font-serif text-4xl font-semibold text-graphite">
                    {solved}<span className="text-xl text-pencil font-normal"> / {questions.length}</span>
                </p>
                <dl className="mt-5 space-y-3">
                    {Object.entries(byDifficulty).map(([level, { solved, total }]) => (
                        <div key={level}>
                            <div className="flex justify-between text-sm">
                                <dt className="text-pencil">{l(difficultyNames[Number(level) as 1 | 2 | 3])}</dt>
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
    const l = useLocalize();
    const locale = l(L("ru", "ky")) as "ru" | "ky";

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
                <button type="button" onClick={() => setMonthOffset((m) => m - 1)} aria-label={l(L("Предыдущий месяц", "Мурунку ай"))} className="w-9 h-9 grid place-items-center text-pencil hover:text-graphite">
                    <ChevronLeft className="w-4 h-4" />
                </button>
                <h2 id="calendar-title" className="text-sm font-semibold text-graphite capitalize">{monthFormats[locale].format(first)}</h2>
                <button
                    type="button"
                    onClick={() => setMonthOffset((m) => m + 1)}
                    disabled={monthOffset >= 0}
                    aria-label={l(L("Следующий месяц", "Кийинки ай"))}
                    className="w-9 h-9 grid place-items-center text-pencil hover:text-graphite disabled:opacity-30"
                >
                    <ChevronRight className="w-4 h-4" />
                </button>
            </div>

            <div className="px-4 py-4">
                <div className="grid grid-cols-7 gap-1 text-center text-xs text-pencil" aria-hidden="true">
                    {weekdays[locale].map((d) => <span key={d} className="py-1">{d}</span>)}
                </div>
                <ol className="grid grid-cols-7 gap-1 text-center text-sm">
                    {Array.from({ length: leading }, (_, i) => <li key={`e${i}`} aria-hidden="true" />)}
                    {Array.from({ length: daysInMonth }, (_, i) => {
                        const date = new Date(first.getFullYear(), first.getMonth(), i + 1);
                        const key = dayKey(date);
                        const done = practiced.has(key);
                        const frozen = streaks.frozen.has(key);
                        const isToday = key === todayKey;
                        return (
                            <li
                                key={key}
                                className={`relative aspect-square grid place-items-center tabular-nums ${
                                    done ? "bg-pen text-on-pen font-semibold" : frozen ? "bg-gold-soft text-graphite" : "text-graphite"
                                } ${isToday ? "outline outline-2 -outline-offset-2 outline-graphite" : ""}`}
                            >
                                <span className="sr-only">
                                    {done ? l(L("Занимались: ", "Машыктыңыз: ")) : frozen ? l(L("Заморозка: ", "Тоңдуруу: ")) : ""}
                                </span>
                                {i + 1}
                                {frozen && <Snowflake className="absolute top-0.5 right-0.5 w-2.5 h-2.5 text-gold" aria-hidden="true" />}
                            </li>
                        );
                    })}
                </ol>
            </div>

            <dl className="grid grid-cols-3 border-t border-rule">
                <div className="px-4 py-3 border-r border-rule">
                    <dt className="text-xs text-pencil">{l(L("Текущая серия", "Учурдагы катар"))}</dt>
                    <dd className="mt-1 font-semibold text-graphite">{l(days(streaks.current))}</dd>
                </div>
                <div className="px-4 py-3 border-r border-rule">
                    <dt className="text-xs text-pencil">{l(L("Лучшая серия", "Эң мыкты катар"))}</dt>
                    <dd className="mt-1 font-semibold text-graphite">{l(days(streaks.best))}</dd>
                </div>
                <div className="px-4 py-3">
                    <dt className="text-xs text-pencil">{l(L("Заморозки", "Тоңдуруулар"))}</dt>
                    <dd className="mt-1 inline-flex items-center gap-1.5 font-semibold text-graphite tabular-nums">
                        <Snowflake className="w-3.5 h-3.5 text-gold" aria-hidden="true" />
                        {streaks.freezes} / {MAX_FREEZES}
                    </dd>
                </div>
            </dl>
            <p className="border-t border-rule px-4 py-3 text-xs leading-relaxed text-pencil">
                {l(L(
                    `Решайте хотя бы одну задачу в день, чтобы серия не прерывалась. За каждые ${FREEZE_EVERY} дней подряд даётся заморозка: она сохранит серию, если вы пропустите день. В запасе — не больше ${MAX_FREEZES}.`,
                    `Катар үзүлбөшү үчүн күнүнө жок дегенде бир маселе чыгарыңыз. Ар бир ${FREEZE_EVERY} күн катары менен бир тоңдуруу берилет: бир күн өткөрүп жиберсеңиз, ал катарды сактап калат. Запаста — ${MAX_FREEZES}ден ашпайт.`,
                ))}
            </p>
        </section>
    );
};

export const ProgressPanel = ({ subjectId }: { subjectId: string }) => (
    <div className="space-y-6">
        <DailyPlan subjectId={subjectId} />
        <Solved subjectId={subjectId} />
        <Calendar />
        <TelegramReminders />
        <ShareProgress subjectId={subjectId} />
    </div>
);
