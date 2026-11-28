import { Section } from "@/shared/ui/Section";

const steps = [
    {
        title: "Выбор темы",
        text: "Темы выстроены в порядке зависимости: каждая опирается на предыдущие. Если тема не усваивается, система укажет, какую базовую тему стоит повторить.",
    },
    {
        title: "Решение задач",
        text: "Подсказки открываются по одной: сначала направление, затем почти полное решение. Перед ответом вы отмечаете, уверены ли в нём. Ответ наугад не засчитывается как знание.",
    },
    {
        title: "Повторение ошибок",
        text: "Каждая ошибка заносится в тетрадь ошибок и возвращается через 1, 3 и 7 дней. Задача снимается с повторения, когда решена уверенно на каждом интервале.",
    },
];

const schedule = [
    { day: 0, label: "Ошибка" },
    { day: 1, label: "1-й повтор" },
    { day: 3, label: "2-й повтор" },
    { day: 7, label: "3-й повтор" },
];

/** The review schedule on a day axis, to scale. */
const Schedule = () => (
    <figure className="mt-12 border-t border-rule pt-6">
        <ol className="sm:hidden grid grid-cols-4 gap-2 text-sm">
            {schedule.map((s) => (
                <li key={s.day} className={`border-t-2 pt-2 ${s.day === 0 ? "border-redpen" : "border-pen"}`}>
                    <span className="block font-semibold text-graphite">День {s.day}</span>
                    <span className="block text-pencil">{s.label}</span>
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
                        <span className="block font-semibold text-graphite">День {s.day}</span>
                        <span className="block text-pencil">{s.label}</span>
                    </span>
                </div>
            ))}
        </div>
        <figcaption className="mt-6 sm:mt-8 text-sm text-pencil">
            <span className="font-semibold text-gold">Рис. 1.</span> Интервалы повторения задачи после ошибки
        </figcaption>
    </figure>
);

const HowItWorks = () => (
    <Section id="method" title="Как устроен курс" lead="Три этапа, которые повторяются для каждой темы.">
        <ol className="grid gap-10 md:grid-cols-3 md:gap-8">
            {steps.map((step, i) => (
                <li key={step.title}>
                    <span className="font-serif text-5xl leading-none text-gold">{i + 1}</span>
                    <h3 className="mt-4 text-lg font-semibold text-graphite">{step.title}</h3>
                    <p className="mt-2 leading-relaxed text-pencil">{step.text}</p>
                </li>
            ))}
        </ol>
        <Schedule />
    </Section>
);

export default HowItWorks;
