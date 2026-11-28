"use client"
import Link from "next/link";
import { getSkillsForSubject } from "@/entities/content";
import { useProgress } from "@/entities/progress/store/progressStore";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";

/** Course-page prompt: suggests the entrance test until the student has taken it. */
export const DiagnosticPrompt = ({ subjectId }: { subjectId: string }) => {
    const progress = useProgress();
    const l = useLocalize();
    const skillIds = new Set(getSkillsForSubject(subjectId).map((s) => s.id));
    const taken = progress.attempts.some((a) => a.source === "diagnostic" && skillIds.has(a.skillId));

    if (taken) {
        return (
            <p className="mb-8 text-sm text-pencil">
                {l(L("Входной тест пройден.", "Кирүү тести тапшырылды."))} <Link href={`/diagnostic/${subjectId}`} className="text-pen underline underline-offset-4">{l(L("Пройти заново", "Кайра тапшыруу"))}</Link>
            </p>
        );
    }

    return (
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-l-2 border-gold bg-gold-soft px-5 py-4">
            <p className="text-graphite">
                <span className="font-semibold">{l(L("Не знаете, с чего начать?", "Эмнеден баштоону билбейсизби?"))}</span>{" "}
                {l(L("Входной тест за 10 минут определит, какие темы вы уже знаете.", "Кирүү тести 10 мүнөттө кайсы темаларды билериңизди аныктайт."))}
            </p>
            <Link href={`/diagnostic/${subjectId}`} className="px-4 py-2 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90">
                {l(L("Пройти входной тест", "Кирүү тестин тапшыруу"))}
            </Link>
        </div>
    );
};
