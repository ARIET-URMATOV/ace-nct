"use client"
import { useState } from "react";
import Link from "next/link";
import { getQuestion, type Question } from "@/entities/content";
import { getDueReviews } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";
import { PracticeSession, type SessionSummary } from "./PracticeSession";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";


const SESSION_SIZE = 10;

export const ReviewPractice = () => {
    const l = useLocalize();
    const progress = useProgress();
    const now = useNow();
    const [session, setSession] = useState<Question[] | null>(null);
    const [summary, setSummary] = useState<SessionSummary | null>(null);

    const due = now ? getDueReviews(progress, now) : [];
    const waiting = Object.keys(progress.reviews).length - due.length;

    const start = () => {
        setSummary(null);
        const questions = getDueReviews(progress, Date.now())
            .map((r) => getQuestion(r.questionId))
            .filter((q): q is Question => q !== undefined)
            .slice(0, SESSION_SIZE);
        setSession(questions);
    };

    if (session && !summary) return <PracticeSession questions={session} onFinish={setSummary} />;

    return (
        <div className="border border-rule bg-sheet p-6 space-y-4">
            {summary && (
                <p className="font-serif text-2xl text-graphite">
                    {l(L(`Повторено: верно ${summary.correct} из ${summary.total}`, `Кайталанды: ${summary.total} маселеден ${summary.correct} туура`))}
                </p>
            )}
            {due.length > 0 ? (
                <>
                    <p className="text-lg text-graphite">
                        {l(L("На повторение сегодня:", "Бүгүн кайталоого:"))}{" "}
                        <span className="font-semibold">{l(L(`${due.length} ${plural(due.length, ["задача", "задачи", "задач"])}`, `${due.length} маселе`))}</span>
                    </p>
                    <button type="button" onClick={start} className="w-full sm:w-auto px-6 py-2.5 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90">
                        {l(L("Начать повторение", "Кайталоону баштоо"))}
                    </button>
                </>
            ) : (
                <p className="text-graphite leading-relaxed">
                    {summary ? l(L("Все задачи на сегодня повторены.", "Бүгүнкү бардык маселелер кайталанды.")) : l(L("На сегодня задач для повторения нет.", "Бүгүнгө кайталоочу маселе жок."))}{" "}
                    {l.locale === "ky" ? (
                        <>
                            <Link href="/subjects" className="text-pen underline underline-offset-4">Сабактардагы</Link> каталар жана болжолдоп
                            берилген жооптор кийинки күнү ушул жерде пайда болот.
                        </>
                    ) : (
                        <>
                            Ошибки и ответы наугад из <Link href="/subjects" className="text-pen underline underline-offset-4">занятий</Link>{" "}
                            появляются здесь на следующий день.
                        </>
                    )}
                </p>
            )}
            {waiting > 0 && (
                <p className="text-pencil">
                    {l(L(
                        `Ещё ${waiting} ${plural(waiting, ["задача вернётся", "задачи вернутся", "задач вернутся"])} позже: повторение идёт через 1, 3 и 7 дней.`,
                        `Дагы ${waiting} маселе кийинчерээк кайтат: кайталоо 1, 3 жана 7 күндөн кийин болот.`,
                    ))}
                </p>
            )}
        </div>
    );
};
