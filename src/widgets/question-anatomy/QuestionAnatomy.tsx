import { getSkill, getStaticQuestion, localize } from "@/entities/content";
import { Section } from "@/shared/ui/Section";

const question = getStaticQuestion("linear-equations-1")!;
const skill = getSkill(question.skillId)!;
const wrongId = "a";
const wrong = question.options.find((o) => o.id === wrongId)!;

const notes = [
    {
        title: "Подсказки по одной",
        text: "Сначала направление, затем почти полное решение. Ответ, данный с подсказкой, засчитывается наполовину.",
    },
    {
        title: "Отметка уверенности",
        text: "Перед ответом вы указываете, уверены ли в нём. Угаданный ответ возвращается на повторение: удача не считается знанием.",
    },
    {
        title: "Разбор выбранного варианта",
        text: "Объясняется не только правильный ответ, но и то, почему неверен именно выбранный вариант и откуда берётся такая ошибка.",
    },
    {
        title: "Теория рядом",
        text: "Краткая теория по теме открывается прямо из разбора ошибки.",
    },
];

/** Footnote marker, matched by the numbered notes beside the exercise. */
const Ref = ({ n }: { n: number }) => (
    <sup className="ml-1 font-semibold text-gold" aria-label={`примечание ${n}`}>{n}</sup>
);

const QuestionAnatomy = () => (
    <Section
        title="Что происходит после ответа"
        lead="Каждая задача построена так, чтобы вы поняли тему, а не просто увидели правильный ответ."
    >
        <div className="grid gap-10 xl:grid-cols-[minmax(0,480px)_1fr] xl:gap-12">
            <figure>
                <div className="border border-rule bg-sheet">
                    <div className="flex items-baseline justify-between gap-4 border-b border-rule px-5 py-3 text-sm">
                        <span className="font-semibold text-graphite">Задача 4.1</span>
                        <span className="text-pencil">{localize(skill.title)}</span>
                    </div>
                    <div className="px-5 py-5 space-y-4">
                        <p className="font-serif text-xl text-graphite">{localize(question.prompt)}</p>
                        <p className="text-sm leading-relaxed">
                            <span className="text-pencil">Подсказка 1: </span>
                            <span className="marker text-graphite">{localize(question.hints[0])}</span>
                            <Ref n={1} />
                        </p>
                        <ul className="space-y-1.5">
                            {question.options.map((o) => (
                                <li
                                    key={o.id}
                                    className={`flex gap-3 px-3 py-2 border text-graphite ${
                                        o.id === question.correctOptionId ? "border-pen bg-pen-soft"
                                            : o.id === wrongId ? "border-redpen bg-redpen-soft" : "border-rule"
                                    }`}
                                >
                                    <span className="w-5 text-pencil">{o.id})</span>
                                    <span className={o.id === wrongId ? "line-through decoration-redpen" : ""}>{localize(o.text)}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="text-sm text-pencil">Ответ дан с отметкой «уверен»<Ref n={2} /></p>
                    </div>
                    <div className="border-t border-rule px-5 py-4 space-y-2">
                        <p className="font-semibold text-redpen">Неверно.</p>
                        <p className="leading-relaxed text-graphite">{localize(wrong.explanation!)}<Ref n={3} /></p>
                        <p className="text-pen font-medium">Теория: {localize(skill.title)}<Ref n={4} /></p>
                    </div>
                </div>
                <figcaption className="mt-3 text-sm text-pencil">
                    <span className="font-semibold text-gold">Рис. 2.</span> Задача после неверного ответа
                </figcaption>
            </figure>

            <ol className="space-y-6 border-t border-rule pt-6 xl:border-t-0 xl:pt-0">
                {notes.map((note, i) => (
                    <li key={note.title} className="grid grid-cols-[28px_1fr]">
                        <span className="font-semibold text-gold">{i + 1}</span>
                        <div>
                            <h3 className="font-semibold text-graphite">{note.title}</h3>
                            <p className="mt-1 leading-relaxed text-pencil">{note.text}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    </Section>
);

export default QuestionAnatomy;
