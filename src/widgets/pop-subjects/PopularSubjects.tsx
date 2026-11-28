import Link from 'next/link';
import { getQuestionsForSkill, getSkillsForSubject, getSubjects } from '@/entities/content';
import { plural } from '@/shared/lib/plural';
import { getLocalize, L } from '@/shared/lib/text';
import { Section } from '@/shared/ui/Section';

/** Subjects that are planned but have no questions yet. */
const upcoming = [
    L("Русский язык", "Орус тили"),
    L("Кыргызский язык", "Кыргыз тили"),
    L("Физика", "Физика"),
    L("Химия", "Химия"),
    L("Биология", "Биология"),
    L("История", "Тарых"),
    L("География", "География"),
    L("Английский язык", "Англис тили"),
];

const PopularSubjects = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    const ky = l.locale === "ky";
    return (
        <Section
            title={t("Предметы", "Предметтер")}
            lead={t("Предмет добавляется только тогда, когда у каждой задачи есть полный разбор.", "Предмет ар бир маселенин толук талдоосу болгондо гана кошулат.")}
        >
            {getSubjects().map((subject) => {
                const skills = getSkillsForSubject(subject.id);
                const questionCount = skills.reduce((n, s) => n + getQuestionsForSkill(s.id).length, 0);
                return (
                    <article key={subject.id} className="border border-rule bg-sheet">
                        <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-rule px-5 py-4">
                            <h3 className="font-serif text-2xl font-semibold text-graphite">{l(subject.title)}</h3>
                            <span className="text-sm text-pencil">
                                {ky
                                    ? `${skills.length} тема, ${questionCount} маселе`
                                    : `${skills.length} ${plural(skills.length, ["тема", "темы", "тем"])}, ${questionCount} ${plural(questionCount, ["задача", "задачи", "задач"])}`}
                            </span>
                        </div>
                        <ol className="grid sm:grid-cols-2 gap-x-8 px-5 py-4">
                            {skills.map((s, i) => (
                                <li key={s.id} className="flex gap-3 py-1.5 text-graphite">
                                    <span className="w-5 text-pencil tabular-nums">{i + 1}.</span>
                                    {l(s.title)}
                                </li>
                            ))}
                        </ol>
                        <div className="border-t border-rule px-5 py-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                            <Link href={`/subjects/${subject.id}`} className="inline-block px-5 py-2.5 rounded-sm font-medium bg-pen text-on-pen hover:opacity-90">
                                {t("Открыть курс", "Курсту ачуу")}
                            </Link>
                            <Link href={`/diagnostic/${subject.id}`} className="text-graphite underline decoration-rule underline-offset-[6px] hover:decoration-pen">
                                {t("Пройти входной тест", "Кирүү тестин тапшыруу")}
                            </Link>
                        </div>
                    </article>
                );
            })}

            <h3 className="mt-10 font-semibold text-graphite">{t("В подготовке", "Даярдалууда")}</h3>
            <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-pencil">
                {upcoming.map((name) => <li key={name.ru}>{l(name)}</li>)}
            </ul>
        </Section>
    );
};

export default PopularSubjects;
