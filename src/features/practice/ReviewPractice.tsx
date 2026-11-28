"use client"
import { useState } from "react";
import Link from "next/link";
import { getQuestion, type Question } from "@/entities/content";
import { getDueReviews } from "@/entities/progress";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useNow } from "@/shared/hooks/useNow";
import { plural } from "@/shared/lib/plural";
import { PracticeSession, type SessionSummary } from "./PracticeSession";

const SESSION_SIZE = 10;

export const ReviewPractice = () => {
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
                    Повторено: верно {summary.correct} из {summary.total}
                </p>
            )}
            {due.length > 0 ? (
                <>
                    <p className="text-lg text-graphite">
                        На повторение сегодня: <span className="font-semibold">{due.length} {plural(due.length, ["задача", "задачи", "задач"])}</span>
                    </p>
                    <button type="button" onClick={start} className="w-full sm:w-auto px-6 py-2.5 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90">
                        Начать повторение
                    </button>
                </>
            ) : (
                <p className="text-graphite leading-relaxed">
                    {summary ? "Все задачи на сегодня повторены." : "На сегодня задач для повторения нет."}{" "}
                    Ошибки и ответы наугад из <Link href="/subjects" className="text-pen underline underline-offset-4">занятий</Link> появляются здесь на следующий день.
                </p>
            )}
            {waiting > 0 && (
                <p className="text-pencil">
                    Ещё {waiting} {plural(waiting, ["задача вернётся", "задачи вернутся", "задач вернутся"])} позже: повторение идёт через 1, 3 и 7 дней.
                </p>
            )}
        </div>
    );
};
