import { getSkill, getStaticQuestion, type Localized } from "@/entities/content";
import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

const question = getStaticQuestion("linear-equations-1")!;
const skill = getSkill(question.skillId)!;
const wrongId = "a";
const wrong = question.options.find((o) => o.id === wrongId)!;

const notes: { title: Localized; text: Localized }[] = [
    {
        title: L("Подсказки по одной", "Кеңештер бирден"),
        text: L("Сначала направление, затем почти полное решение. Ответ, данный с подсказкой, засчитывается наполовину.", "Адегенде багыт, андан кийин дээрлик толук чыгарылыш. Кеңеш менен берилген жооп жарымы гана эсептелет."),
    },
    {
        title: L("Отметка уверенности", "Ишенимди белгилөө"),
        text: L("Перед ответом вы указываете, уверены ли в нём. Угаданный ответ возвращается на повторение: удача не считается знанием.", "Жооп берерден мурун ага ишенесизби же жокпу көрсөтөсүз. Болжолдоп табылган жооп кайталоого кайтат: ийгилик билим катары эсептелбейт."),
    },
    {
        title: L("Разбор выбранного варианта", "Тандалган вариантты талдоо"),
        text: L("Объясняется не только правильный ответ, но и то, почему неверен именно выбранный вариант и откуда берётся такая ошибка.", "Туура жооп гана эмес, тандалган вариант эмне үчүн туура эмес экени жана мындай ката кайдан келип чыгары да түшүндүрүлөт."),
    },
    {
        title: L("Теория рядом", "Теория жанында"),
        text: L("Краткая теория по теме открывается прямо из разбора ошибки.", "Тема боюнча кыскача теория катаны талдоодон түз эле ачылат."),
    },
];

/** Footnote marker, matched by the numbered notes beside the exercise. */
const Ref = ({ n }: { n: number }) => (
    <sup className="ml-1 font-semibold text-gold" aria-hidden="true">{n}</sup>
);

const QuestionAnatomy = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
    <Section
        title={t("Что происходит после ответа", "Жооп бергенден кийин эмне болот")}
        lead={t("Каждая задача построена так, чтобы вы поняли тему, а не просто увидели правильный ответ.", "Ар бир маселе туура жоопту көрүү үчүн эмес, теманы түшүнүү үчүн түзүлгөн.")}
    >
        <div className="grid gap-10 xl:grid-cols-[minmax(0,480px)_1fr] xl:gap-12">
            <figure>
                <div className="border border-rule bg-sheet">
                    <div className="flex items-baseline justify-between gap-4 border-b border-rule px-5 py-3 text-sm">
                        <span className="font-semibold text-graphite">{t("Задача 4.1", "4.1-маселе")}</span>
                        <span className="text-pencil">{l(skill.title)}</span>
                    </div>
                    <div className="px-5 py-5 space-y-4">
                        <p className="font-serif text-xl text-graphite">{l(question.prompt)}</p>
                        <p className="text-sm leading-relaxed">
                            <span className="text-pencil">{t("Подсказка 1", "1-кеңеш")}: </span>
                            <span className="marker text-graphite">{l(question.hints[0])}</span>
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
                                    <span className={o.id === wrongId ? "line-through decoration-redpen" : ""}>{l(o.text)}</span>
                                </li>
                            ))}
                        </ul>
                        <p className="text-sm text-pencil">{t("Ответ дан с отметкой «уверен»", "Жооп «ишенем» белгиси менен берилди")}<Ref n={2} /></p>
                    </div>
                    <div className="border-t border-rule px-5 py-4 space-y-2">
                        <p className="font-semibold text-redpen">{t("Неверно.", "Туура эмес.")}</p>
                        <p className="leading-relaxed text-graphite">{l(wrong.explanation!)}<Ref n={3} /></p>
                        <p className="text-pen font-medium">{t("Теория", "Теория")}: {l(skill.title)}<Ref n={4} /></p>
                    </div>
                </div>
                <figcaption className="mt-3 text-sm text-pencil">
                    <span className="font-semibold text-gold">{t("Рис. 2.", "2-сүрөт.")}</span> {t("Задача после неверного ответа", "Туура эмес жооптон кийинки маселе")}
                </figcaption>
            </figure>

            <ol className="space-y-6 border-t border-rule pt-6 xl:border-t-0 xl:pt-0">
                {notes.map((note, i) => (
                    <li key={note.title.ru} className="grid grid-cols-[28px_1fr]">
                        <span className="font-semibold text-gold">{i + 1}</span>
                        <div>
                            <h3 className="font-semibold text-graphite">{l(note.title)}</h3>
                            <p className="mt-1 leading-relaxed text-pencil">{l(note.text)}</p>
                        </div>
                    </li>
                ))}
            </ol>
        </div>
    </Section>
    );
};

export default QuestionAnatomy;
