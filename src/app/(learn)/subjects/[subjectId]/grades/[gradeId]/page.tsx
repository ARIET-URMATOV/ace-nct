import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getGrade, getSubject, localize } from "@/entities/content";
import { TaskTypeList } from "@/features/grades/TaskTypeList";
import { toLocale } from "@/i18n/locale";

type Props = { params: Promise<{ subjectId: string; gradeId: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const { gradeId } = await params;
    const grade = getGrade(gradeId);
    return { title: grade ? `${localize(grade.title)} — AceNCT` : "AceNCT" };
};

export default async function GradePage({ params }: Props) {
    const { subjectId, gradeId } = await params;
    const subject = getSubject(subjectId);
    const grade = getGrade(gradeId);
    if (!subject || !grade || !grade.available) notFound();
    const locale = toLocale(await getLocale());

    return (
        <>
            <p className="text-sm font-semibold text-gold">{localize(grade.rank, locale)} · {localize(grade.exams, locale)}</p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-graphite">
                {localize(grade.title, locale)}: {localize(subject.title, locale)}
            </h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">{localize(grade.description, locale)}</p>
            <TaskTypeList subjectId={subject.id} gradeId={grade.id} />
        </>
    );
}
