import { Section } from "@/shared/ui/Section";

const rows = [
    { aspect: "Разбор ответа", usual: "Показывает правильный ответ", ours: "Объясняет, почему неверен выбранный вариант" },
    { aspect: "Угаданный ответ", usual: "Засчитывается как верный", ours: "Возвращается на повторение" },
    { aspect: "Ошибки", usual: "Решены и забыты", ours: "Повторяются через 1, 3 и 7 дней" },
    { aspect: "Порядок тем", usual: "Произвольный", ours: "От базовых тем к сложным" },
    { aspect: "Если задача не решается", usual: "Разбор нужно искать самостоятельно", ours: "Подсказки по одной и теория рядом" },
];

const Comparison = () => (
    <Section
        title="Отличие от сборника тестов"
        lead="Сборник проверяет, знаете ли вы ответ. Курс помогает понять, почему ответ именно такой."
    >
        <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left border-collapse bg-sheet border border-rule">
                <caption className="caption-bottom pt-3 text-left text-sm text-pencil">
                    <span className="font-semibold text-gold">Таблица 1.</span> Сравнение обычного сборника тестов и курса AceNCT
                </caption>
                <thead>
                    <tr className="border-b-2 border-graphite text-sm">
                        <th scope="col" className="w-[30%] px-4 py-3 font-semibold text-pencil">Критерий</th>
                        <th scope="col" className="w-[35%] px-4 py-3 font-semibold text-pencil">Сборник тестов</th>
                        <th scope="col" className="w-[35%] px-4 py-3 font-semibold text-pen">AceNCT</th>
                    </tr>
                </thead>
                <tbody>
                    {rows.map((row) => (
                        <tr key={row.aspect} className="border-b border-rule align-top">
                            <th scope="row" className="px-4 py-4 font-semibold text-graphite">{row.aspect}</th>
                            <td className="px-4 py-4 text-pencil">{row.usual}</td>
                            <td className="px-4 py-4 text-graphite">{row.ours}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
        </div>
    </Section>
);

export default Comparison;
