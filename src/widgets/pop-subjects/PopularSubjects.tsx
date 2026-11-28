import Link from 'next/link';
import { getQuestionsForSkill, getSkillsForSubject, getSubjects, localize } from '@/entities/content';
import { plural } from '@/shared/lib/plural';
import { Section } from '@/shared/ui/Section';

/** Subjects that are planned but have no questions yet. */
const upcoming = ["Русский язык", "Кыргызский язык", "Физика", "Химия", "Биология", "История", "География", "Английский язык"];

const PopularSubjects = () => (
    <Section
        title="Предметы"
        lead="Предмет добавляется только тогда, когда у каждой задачи есть полный разбор."
    >
        {getSubjects().map((subject) => {
            const skills = getSkillsForSubject(subject.id);
            const questionCount = skills.reduce((n, s) => n + getQuestionsForSkill(s.id).length, 0);
            return (
                <article key={subject.id} className="border border-rule bg-sheet">
                    <div className="flex flex-wrap items-baseline justify-between gap-4 border-b border-rule px-5 py-4">
                        <h3 className="font-serif text-2xl font-semibold text-graphite">{localize(subject.title)}</h3>
                        <span className="text-sm text-pencil">
                            {skills.length} {plural(skills.length, ["тема", "темы", "тем"])}, {questionCount} {plural(questionCount, ["задача", "задачи", "задач"])}
                        </span>
                    </div>
                    <ol className="grid sm:grid-cols-2 gap-x-8 px-5 py-4">
                        {skills.map((s, i) => (
                            <li key={s.id} className="flex gap-3 py-1.5 text-graphite">
                                <span className="w-5 text-pencil tabular-nums">{i + 1}.</span>
                                {localize(s.title)}
                            </li>
                        ))}
                    </ol>
                    <div className="border-t border-rule px-5 py-4 flex flex-wrap items-center gap-x-6 gap-y-3">
                        <Link href={`/subjects/${subject.id}`} className="inline-block px-5 py-2.5 rounded-sm font-medium bg-pen text-on-pen hover:opacity-90">
                            Открыть курс
                        </Link>
                        <Link href={`/diagnostic/${subject.id}`} className="text-graphite underline decoration-rule underline-offset-[6px] hover:decoration-pen">
                            Пройти входной тест
                        </Link>
                    </div>
                </article>
            );
        })}

        <h3 className="mt-10 font-semibold text-graphite">В подготовке</h3>
        <ul className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-x-6 gap-y-2 text-pencil">
            {upcoming.map((name) => <li key={name}>{name}</li>)}
        </ul>
    </Section>
);

export default PopularSubjects;
