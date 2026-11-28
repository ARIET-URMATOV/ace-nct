import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getSubject, getSubjects } from "@/entities/content";
import { getLocalize, L } from "@/shared/lib/text";
import { DiagnosticTest } from "@/features/diagnostic/DiagnosticTest";

type Props = { params: Promise<{ subjectId: string }> };

export const generateStaticParams = () => getSubjects().map((s) => ({ subjectId: s.id }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const subject = getSubject((await params).subjectId);
    const l = await getLocalize();
    return { title: subject ? `${l(L("Входной тест", "Кирүү тести"))}: ${l(subject.title)} — AceNCT` : "AceNCT" };
};

export default async function DiagnosticPage({ params }: Props) {
    const subject = getSubject((await params).subjectId);
    if (!subject) notFound();
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));

    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">
                {t("Входной тест", "Кирүү тести")}: {l(subject.title)}
            </h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t("Тест определяет, какие темы курса вы уже знаете, и показывает, с какой темы начать обучение.", "Тест курстун кайсы темаларын билериңизди аныктап, окууну кайсы темадан баштоо керектигин көрсөтөт.")}
            </p>
            <DiagnosticTest subjectId={subject.id} />
        </div>
    );
}
