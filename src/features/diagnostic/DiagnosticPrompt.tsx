"use client"
import Link from "next/link";
import { getSkillsForSubject } from "@/entities/content";
import { useProgress } from "@/entities/progress/store/progressStore";

/** Course-page prompt: suggests the entrance test until the student has taken it. */
export const DiagnosticPrompt = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const skillIds = new Set(getSkillsForSubject(subjectId).map((s) => s.id));
    const taken = progress.attempts.some((a) => a.source === "diagnostic" && skillIds.has(a.skillId));

    if (taken) {
        return (
            <p className="mb-8 text-sm text-pencil">
                Входной тест пройден. <Link href={`/diagnostic/${subjectId}`} className="text-pen underline underline-offset-4">Пройти заново</Link>
            </p>
        );
    }

    return (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-2 border-gold bg-gold-soft px-5 py-4">
            <p className="text-graphite">
                <span className="font-semibold">Не знаете, с чего начать?</span> Входной тест за 10 минут определит, какие темы вы уже знаете.
            </p>
            <Link href={`/diagnostic/${subjectId}`} className="px-4 py-2 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90">
                Пройти входной тест
            </Link>
        </div>
    );
};
