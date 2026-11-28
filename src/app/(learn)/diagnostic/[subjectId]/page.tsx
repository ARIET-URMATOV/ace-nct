import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSubject, getSubjects, localize } from "@/entities/content";
import { DiagnosticTest } from "@/features/diagnostic/DiagnosticTest";

type Props = { params: Promise<{ subjectId: string }> };

export const generateStaticParams = () => getSubjects().map((s) => ({ subjectId: s.id }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const subject = getSubject((await params).subjectId);
    return { title: subject ? `Входной тест: ${localize(subject.title)} — AceNCT` : "AceNCT" };
};

export default async function DiagnosticPage({ params }: Props) {
    const subject = getSubject((await params).subjectId);
    if (!subject) notFound();

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">
                Входной тест: {localize(subject.title)}
            </h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                Тест определяет, какие темы курса вы уже знаете, и показывает, с какой темы начать обучение.
            </p>
            <DiagnosticTest subjectId={subject.id} />
        </div>
    );
}
