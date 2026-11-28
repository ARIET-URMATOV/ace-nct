"use client"
import { useState } from "react";
import Link from "next/link";
import { getQuestionsForSkill, getSkill, getSubject, type Question, type Skill } from "@/entities/content";
import { getSkillMastery, getWeakPrerequisites, orderQuestions } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { MasteryBadge } from "@/entities/progress/ui/MasteryBadge";
import { PracticeSession, type SessionSummary } from "./PracticeSession";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";


const SESSION_SIZE = 5;

const primaryButton = "px-6 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90";
const secondaryButton = "px-6 py-2.5 rounded-sm border border-graphite text-graphite font-medium text-center hover:bg-paper";

const WeakPrerequisites = ({ skillIds }: { skillIds: string[] }) => {
    const l = useLocalize();
    if (skillIds.length === 0) return null;
    return (
        <div className="border-l-2 border-gold bg-gold-soft px-5 py-4">
            <p className="font-semibold text-graphite">{l(L("Рекомендуется сначала повторить базовые темы:", "Адегенде базалык темаларды кайталоо сунушталат:"))}</p>
            <ul className="mt-2 flex flex-wrap gap-x-6 gap-y-1">
                {skillIds.map((id) => (
                    <li key={id}>
                        <Link href={`/practice/${id}`} className="text-pen underline underline-offset-4">
                            {l(getSkill(id)?.title ?? { ru: id })}
                        </Link>
                    </li>
                ))}
            </ul>
        </div>
    );
};

export const SkillPractice = ({ skill }: { skill: Skill }) => {
    const progress = useProgress();
    const l = useLocalize();
    const [session, setSession] = useState<Question[] | null>(null);
    const [summary, setSummary] = useState<SessionSummary | null>(null);

    const mastery = getSkillMastery(progress.attempts, skill.id);
    const weak = getWeakPrerequisites(progress.attempts, skill);
    const subject = getSubject(skill.subjectId);

    const start = () => {
        setSummary(null);
        setSession(orderQuestions(getQuestionsForSkill(skill.id), progress.attempts).slice(0, SESSION_SIZE));
    };

    const header = (
        <div className="mb-8">
            <nav aria-label={l(L("Путь", "Жол"))} className="text-sm text-pencil">
                <Link href="/subjects" className="hover:text-graphite">{l(L("Предметы", "Предметтер"))}</Link>
                <span className="mx-2">/</span>
                <Link href={`/subjects/${skill.subjectId}`} className="hover:text-graphite">{subject ? l(subject.title) : ""}</Link>
            </nav>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-graphite">{l(skill.title)}</h1>
            <div className="mt-3"><MasteryBadge level={mastery.level} /></div>
        </div>
    );

    if (session && !summary) {
        return (
            <>
                {header}
                <PracticeSession questions={session} onFinish={setSummary} />
            </>
        );
    }

    if (summary) {
        return (
            <>
                {header}
                <div className="border border-rule bg-sheet">
                    <div className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(L("Итоги занятия", "Сабактын жыйынтыгы"))}</div>
                    <div className="p-6 space-y-5">
                        <p className="font-serif text-3xl text-graphite">
                            {l(L(`Верно ${summary.correct} из ${summary.total}`, `${summary.total} маселеден ${summary.correct} туура`))}
                        </p>
                        {summary.correct > summary.clean && (
                            <p className="leading-relaxed text-pencil">
                                {l(L(
                                    `Верных ответов с подсказкой или наугад: ${summary.correct - summary.clean}. Эти задачи вернутся на повторение завтра.`,
                                    `Кеңеш менен же болжолдоп берилген туура жооптор: ${summary.correct - summary.clean}. Бул маселелер эртең кайталоого кайтат.`,
                                ))}
                            </p>
                        )}
                        {summary.total > summary.correct && (
                            <p className="leading-relaxed text-pencil">
                                {l(L("Ошибки внесены в", "Каталар"))}{" "}
                                <Link href="/review" className="text-pen underline underline-offset-4">{l(L("тетрадь ошибок", "каталар дептерине"))}</Link>{l(L(".", " жазылды."))}
                            </p>
                        )}
                        <WeakPrerequisites skillIds={weak} />
                        <div className="flex flex-col sm:flex-row gap-3">
                            <button type="button" onClick={start} className={primaryButton}>{l(L("Решить ещё 5 задач", "Дагы 5 маселе чыгаруу"))}</button>
                            <Link href={`/subjects/${skill.subjectId}`} className={secondaryButton}>{l(L("К списку тем", "Темалардын тизмесине"))}</Link>
                        </div>
                    </div>
                </div>
            </>
        );
    }

    return (
        <>
            {header}
            <div className="space-y-6">
                <section className="border border-rule bg-sheet" aria-labelledby="theory-title">
                    <h2 id="theory-title" className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(L("Краткая теория", "Кыскача теория"))}</h2>
                    <p className="px-6 py-5 whitespace-pre-line leading-relaxed text-graphite">{l(skill.theory)}</p>
                </section>
                <WeakPrerequisites skillIds={weak} />
                <button type="button" onClick={start} className={`w-full sm:w-auto ${primaryButton}`}>
                    {mastery.attempts === 0 ? l(L("Начать занятие", "Сабакты баштоо")) : l(L("Продолжить занятие", "Сабакты улантуу"))}
                </button>
            </div>
        </>
    );
};
