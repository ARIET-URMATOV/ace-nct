import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGrade } from "@/entities/content";
import { ExamSession } from "@/features/exam/ExamSession";
import { exams, getExam } from "@/features/exam/model";
import { getLocalize, L } from "@/shared/lib/text";

type Props = { params: Promise<{ examId: string }> };

export const generateStaticParams = () => exams.map((e) => ({ examId: e.id }));

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const exam = getExam((await params).examId);
    const l = await getLocalize();
    return { title: exam ? `${l(exam.title)} — AceNCT` : "AceNCT" };
};

export default async function ExamPage({ params }: Props) {
    const exam = getExam((await params).examId);
    if (!exam) notFound();
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));

    return (
        <>
            <nav aria-label={t("Путь", "Жол")} className="text-sm text-pencil">
                <Link href="/subjects" className="hover:text-graphite">{t("Предметы", "Предметтер")}</Link>
                <span className="mx-2">/</span>
                <Link href="/subjects/math" className="hover:text-graphite">{t("Математика", "Математика")}</Link>
                <span className="mx-2">/</span>
                <Link href={`/subjects/math/grades/${exam.gradeId}`} className="hover:text-graphite">{getGrade(exam.gradeId)?.title.ru}</Link>
            </nav>
            <h1 className="mt-3 font-serif text-3xl sm:text-4xl font-semibold text-graphite">{l(exam.title)}</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t(
                    "Проверка в условиях экзамена: время ограничено, подсказок нет, результат и разбор — после завершения.",
                    "Экзамен шартындагы текшерүү: убакыт чектелген, кеңештер жок, натыйжа жана талдоо — аяктагандан кийин.",
                )}
            </p>
            <ExamSession examId={exam.id} />
        </>
    );
}
