import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "next-intl/server";
import { getGrade, getSubject, localize, type GradeId, type Localized } from "@/entities/content";
import { TaskTypeList } from "@/features/grades/TaskTypeList";
import { toLocale } from "@/i18n/locale";
import { L } from "@/shared/lib/text";

/** The mock exams offered at the top of a rank's task list. */
const mockExams: Partial<Record<GradeId, { examId: string; title: Localized; about: Localized }[]>> = {
    shodan: [{
        examId: "ort-math",
        title: L("Пробный тест ОРТ", "ЖРТ сыноо тести"),
        about: L("20 задач за 30 минут, без подсказок, с разбором после завершения.", "30 мүнөттө 20 маселе, кеңешсиз, аяктагандан кийин талдоо менен."),
    }],
    nidan: [
        {
            examId: "oge-math",
            title: L("Пробный ОГЭ, часть 2", "ОГЭ сыноосу, 2-бөлүк"),
            about: L("Задания 20–25 за 120 минут, без подсказок, с разбором после завершения.", "120 мүнөттө 20–25-тапшырмалар, кеңешсиз, аяктагандан кийин талдоо менен."),
        },
        {
            examId: "ege-math",
            title: L("Пробный ЕГЭ, часть 2", "ЕГЭ сыноосу, 2-бөлүк"),
            about: L("Задания 13–19 профильного уровня за 150 минут, без подсказок, с разбором после завершения.", "150 мүнөттө профилдик деңгээлдеги 13–19-тапшырмалар, кеңешсиз, аяктагандан кийин талдоо менен."),
        },
    ],
};

type Props = { params: Promise<{ subjectId: string; gradeId: string }> };

export const generateMetadata = async ({ params }: Props): Promise<Metadata> => {
    const { gradeId } = await params;
    const grade = getGrade(gradeId);
    const locale = toLocale(await getLocale());
    return { title: grade ? `${localize(grade.title, locale)} — AceNCT` : "AceNCT" };
};

export default async function GradePage({ params }: Props) {
    const { subjectId, gradeId } = await params;
    const subject = getSubject(subjectId);
    const grade = getGrade(gradeId);
    if (!subject || !grade || !grade.available) notFound();
    const locale = toLocale(await getLocale());

    const mocks = mockExams[grade.id] ?? [];

    return (
        <>
            <p className="text-sm font-semibold text-gold">{localize(grade.rank, locale)} · {localize(grade.exams, locale)}</p>
            <h1 className="mt-2 font-serif text-3xl sm:text-4xl font-semibold text-graphite">
                {localize(grade.title, locale)}: {localize(subject.title, locale)}
            </h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">{localize(grade.description, locale)}</p>
            {mocks.length > 0 && (
                <div className="mb-10 space-y-3">
                    {mocks.map((mock) => (
                        <div key={mock.examId} className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-gold bg-gold-soft px-5 py-4">
                            <p className="text-graphite">
                                <span className="font-semibold">{localize(mock.title, locale)}.</span>{" "}
                                {localize(mock.about, locale)}
                            </p>
                            <Link href={`/exam/${mock.examId}`} className="px-4 py-2 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90">
                                {localize(L("Пройти тест", "Тестти тапшыруу"), locale)}
                            </Link>
                        </div>
                    ))}
                </div>
            )}
            <TaskTypeList subjectId={subject.id} gradeId={grade.id} />
        </>
    );
}
