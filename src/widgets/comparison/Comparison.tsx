import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

const rows = [
    { aspect: L("Разбор ответа", "Жоопту талдоо"), usual: L("Показывает правильный ответ", "Туура жоопту көрсөтөт"), ours: L("Объясняет, почему неверен выбранный вариант", "Тандалган вариант эмне үчүн туура эмес экенин түшүндүрөт") },
    { aspect: L("Угаданный ответ", "Болжолдоп табылган жооп"), usual: L("Засчитывается как верный", "Туура катары эсептелет"), ours: L("Возвращается на повторение", "Кайталоого кайтат") },
    { aspect: L("Ошибки", "Каталар"), usual: L("Решены и забыты", "Чыгарылып, унутулат"), ours: L("Повторяются через 1, 3 и 7 дней", "1, 3 жана 7 күндөн кийин кайталанат") },
    { aspect: L("Порядок тем", "Темалардын тартиби"), usual: L("Произвольный", "Каалагандай"), ours: L("От базовых тем к сложным", "Базалык темалардан татаалга") },
    { aspect: L("Если задача не решается", "Маселе чыкпаса"), usual: L("Разбор нужно искать самостоятельно", "Талдоону өзүңүз издешиңиз керек"), ours: L("Подсказки по одной и теория рядом", "Кеңештер бирден жана теория жанында") },
];

const Comparison = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
        <Section
            title={t("Отличие от сборника тестов", "Тесттер жыйнагынан айырмасы")}
            lead={t("Сборник проверяет, знаете ли вы ответ. Курс помогает понять, почему ответ именно такой.", "Жыйнак жоопту билесизби же жокпу текшерет. Курс жооп эмне үчүн так ушундай экенин түшүнүүгө жардам берет.")}
        >
            <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left border-collapse bg-sheet border border-rule">
                    <caption className="caption-bottom pt-3 text-left text-sm text-pencil">
                        <span className="font-semibold text-gold">{t("Таблица 1.", "1-таблица.")}</span> {t("Сравнение обычного сборника тестов и курса AceNCT", "Кадимки тесттер жыйнагы менен AceNCT курсун салыштыруу")}
                    </caption>
                    <thead>
                        <tr className="border-b-2 border-graphite text-sm">
                            <th scope="col" className="w-[30%] px-4 py-3 font-semibold text-pencil">{t("Критерий", "Критерий")}</th>
                            <th scope="col" className="w-[35%] px-4 py-3 font-semibold text-pencil">{t("Сборник тестов", "Тесттер жыйнагы")}</th>
                            <th scope="col" className="w-[35%] px-4 py-3 font-semibold text-pen">AceNCT</th>
                        </tr>
                    </thead>
                    <tbody>
                        {rows.map((row) => (
                            <tr key={row.aspect.ru} className="border-b border-rule align-top">
                                <th scope="row" className="px-4 py-4 font-semibold text-graphite">{l(row.aspect)}</th>
                                <td className="px-4 py-4 text-pencil">{l(row.usual)}</td>
                                <td className="px-4 py-4 text-graphite">{l(row.ours)}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </Section>
    );
};

export default Comparison;
