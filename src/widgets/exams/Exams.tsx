import { Section } from "@/shared/ui/Section";

const exams = [
    { name: "НЦТ", who: "Выпускникам 9 и 11 классов", status: "Доступно" },
    { name: "ОРТ", who: "Поступающим в вуз", status: "Доступно" },
    { name: "ОГЭ", who: "Выпускникам 9 класса", status: "Доступно" },
    { name: "SAT", who: "Поступающим в зарубежные вузы", status: "После запуска английского языка" },
];

const Exams = () => (
    <Section
        tinted
        title="Один предмет — разные экзамены"
        lead="Курс учит самому предмету, а не формату одного теста. Дроби и уравнения одинаковы на любом экзамене."
    >
        <ul className="border-t-2 border-graphite">
            {exams.map((exam) => (
                <li key={exam.name} className="grid grid-cols-[90px_1fr] sm:grid-cols-[120px_1fr_auto] gap-x-6 gap-y-1 items-baseline border-b border-rule py-5">
                    <span className="font-serif text-3xl font-semibold text-graphite">{exam.name}</span>
                    <span className="text-graphite">{exam.who}</span>
                    <span className={`col-start-2 sm:col-start-auto text-sm ${exam.name === "SAT" ? "text-pencil" : "text-pen font-medium"}`}>{exam.status}</span>
                </li>
            ))}
        </ul>
        <p className="mt-6 text-sm text-pencil">
            Пробные экзамены в формате НЦТ, ОРТ и ОГЭ, с таймером и подсчётом баллов, появятся позже.
        </p>
    </Section>
);

export default Exams;
