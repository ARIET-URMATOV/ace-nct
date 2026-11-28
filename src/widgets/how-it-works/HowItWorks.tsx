import type { Localized } from "@/entities/content";
import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

const steps = [
    {
        title: L("Выбор темы", "Теманы тандоо"),
        text: L("Темы выстроены в порядке зависимости: каждая опирается на предыдущие. Если тема не усваивается, система укажет, какую базовую тему стоит повторить.", "Темалар көз карандылык тартибинде түзүлгөн: ар бири мурункуларга таянат. Эгер тема өздөштүрүлбөсө, система кайсы базалык теманы кайталоо керектигин көрсөтөт."),
    },
    {
        title: L("Решение задач", "Маселелерди чыгаруу"),
        text: L("Подсказки открываются по одной: сначала направление, затем почти полное решение. Перед ответом вы отмечаете, уверены ли в нём. Ответ наугад не засчитывается как знание.", "Кеңештер бирден ачылат: адегенде багыт, андан кийин дээрлик толук чыгарылыш. Жооп берерден мурун ага ишенесизби же жокпу белгилейсиз. Болжолдоп берилген жооп билим катары эсептелбейт."),
    },
    {
        title: L("Повторение ошибок", "Каталарды кайталоо"),
        text: L("Каждая ошибка заносится в тетрадь ошибок и возвращается через 1, 3 и 7 дней. Задача снимается с повторения, когда решена уверенно на каждом интервале.", "Ар бир ката каталар дептерине жазылып, 1, 3 жана 7 күндөн кийин кайтып келет. Маселе ар бир аралыкта ишенимдүү чыгарылганда кайталоодон алынат."),
    },
];

const schedule = [
    { day: 0, label: L("Ошибка", "Ката") },
    { day: 1, label: L("1-й повтор", "1-кайталоо") },
    { day: 3, label: L("2-й повтор", "2-кайталоо") },
    { day: 7, label: L("3-й повтор", "3-кайталоо") },
];

/** The review schedule on a day axis, to scale. */
const Schedule = ({ l }: { l: (t: Localized) => string }) => (
    <figure className="mt-12 border-t border-rule pt-6">
        <ol className="sm:hidden grid grid-cols-4 gap-2 text-sm">
            {schedule.map((s) => (
                <li key={s.day} className={`border-t-2 pt-2 ${s.day === 0 ? "border-redpen" : "border-pen"}`}>
                    <span className="block font-semibold text-graphite">{l(L(`День ${s.day}`, `${s.day}-күн`))}</span>
                    <span className="block text-pencil">{l(s.label)}</span>
                </li>
            ))}
        </ol>
        <div className="hidden sm:block relative mx-2 h-16" aria-hidden="true">
            <div className="absolute left-0 right-0 top-2 h-px bg-graphite" />
            {schedule.map((s) => (
                <div key={s.day} className="absolute top-0" style={{ left: `${(s.day / 7) * 100}%` }}>
                    <span className={`block -ml-[5px] w-[11px] h-[11px] rotate-45 mt-[3px] ${s.day === 0 ? "bg-redpen" : "bg-pen"}`} />
                    <span
                        className={`absolute top-6 whitespace-nowrap text-sm ${s.day === 0 ? "-ml-[5px]" : s.day === 7 ? "-translate-x-full ml-[5px] text-right" : "-translate-x-1/2"}`}
                    >
                        <span className="block font-semibold text-graphite">{l(L(`День ${s.day}`, `${s.day}-күн`))}</span>
                        <span className="block text-pencil">{l(s.label)}</span>
                    </span>
                </div>
            ))}
        </div>
        <figcaption className="mt-6 sm:mt-8 text-sm text-pencil">
            <span className="font-semibold text-gold">{l(L("Рис. 1.", "1-сүрөт."))}</span> {l(L("Интервалы повторения задачи после ошибки", "Катадан кийин маселени кайталоонун аралыктары"))}
        </figcaption>
    </figure>
);

const HowItWorks = async () => {
    const l = await getLocalize();
    return (
    <Section id="method" title={l(L("Как устроен курс", "Курс кантип түзүлгөн"))} lead={l(L("Три этапа, которые повторяются для каждой темы.", "Ар бир тема үчүн кайталанган үч этап."))}>
        <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step, i) => (
                <li key={step.title.ru}>
                    <span className="font-serif text-5xl leading-none text-gold">{i + 1}</span>
                    <h3 className="mt-4 text-lg font-semibold text-graphite">{l(step.title)}</h3>
                    <p className="mt-2 leading-relaxed text-pencil">{l(step.text)}</p>
                </li>
            ))}
        </ol>
        <Schedule l={l} />
    </Section>
    );
};

export default HowItWorks;
