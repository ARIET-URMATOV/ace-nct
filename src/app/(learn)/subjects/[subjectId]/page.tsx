import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSubject, getSubjects, getTaskTypes } from "@/entities/content";
import { getLocalize, L } from "@/shared/lib/text";
import { SkillMap } from "@/features/skill-map/SkillMap";
import { Roadmap } from "@/features/roadmap/Roadmap";
import { ProgressPanel } from "@/features/roadmap/ProgressPanel";
import { DiagnosticPrompt } from "@/features/diagnostic/DiagnosticPrompt";
import { GradeLadder } from "@/features/grades/GradeLadder";

type Props = { params: Promise<{ subjectId: string }> };

export const generateStaticParams = () => getSubjects().map((s) => ({ subjectId: s.id }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const subject = getSubject((await params).subjectId);
    const l = await getLocalize();
    return { title: subject ? `${l(subject.title)} — AceNCT` : "AceNCT" };
};

export default async function SubjectPage({ params }: Props) {
    const subject = getSubject((await params).subjectId);
    if (!subject) notFound();
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));

    return (
        <>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">{l(subject.title)}</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t("Карта показывает, на какие темы опирается каждая следующая. Нажмите на тему, чтобы перейти к занятию.", "Карта ар бир кийинки тема кайсы темаларга таянарын көрсөтөт. Сабакка өтүү үчүн теманы басыңыз.")}
            </p>

            {/* Ranks after "Основа" exist only for subjects with exam task types. */}
            {getTaskTypes(subject.id).length > 0 && <GradeLadder subjectId={subject.id} />}
            <DiagnosticPrompt subjectId={subject.id} />

            <div className="grid gap-6 lg:grid-cols-[1fr_320px] lg:items-start">
                <figure>
                    <Roadmap subjectId={subject.id} />
                    <figcaption className="mt-3 text-sm text-pencil">
                        <span className="font-semibold text-gold">{t("Рис. 1.", "1-сүрөт.")}</span> {t("Карта курса. Полоса под названием темы показывает уровень освоения.", "Курстун картасы. Теманын аталышынын астындагы тилке өздөштүрүү деңгээлин көрсөтөт.")}
                    </figcaption>
                </figure>
                <ProgressPanel subjectId={subject.id} />
            </div>

            <h2 className="mt-16 mb-6 font-serif text-2xl font-semibold text-graphite">{t("Список тем", "Темалардын тизмеси")}</h2>
            <SkillMap subjectId={subject.id} />
        </>
    );
}
