import Link from "next/link";
import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

const exams = [
    { name: L("НЦТ", "НЦТ"), who: L("Выпускникам 9 и 11 классов", "9 жана 11-класстардын бүтүрүүчүлөрүнө"), status: L("Доступно", "Жеткиликтүү"), later: false },
    { name: L("ОРТ", "ЖРТ"), who: L("Поступающим в вуз", "ЖОЖго тапшыруучуларга"), status: L("Доступно", "Жеткиликтүү"), later: false },
    { name: L("ОГЭ", "ОГЭ"), who: L("Выпускникам 9 класса", "9-класстын бүтүрүүчүлөрүнө"), status: L("Доступно", "Жеткиликтүү"), later: false },
    { name: L("SAT", "SAT"), who: L("Поступающим в зарубежные вузы", "Чет элдик ЖОЖдорго тапшыруучуларга"), status: L("После запуска английского языка", "Англис тили ишке киргенден кийин"), later: true },
];

const Exams = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
        <Section
            tinted
            title={t("Один предмет — разные экзамены", "Бир предмет — ар түрдүү экзамендер")}
            lead={t("Курс учит самому предмету, а не формату одного теста. Дроби и уравнения одинаковы на любом экзамене.", "Курс бир тесттин форматын эмес, предметтин өзүн үйрөтөт. Бөлчөктөр жана теңдемелер каалаган экзаменде бирдей.")}
        >
            <ul className="border-t-2 border-graphite">
                {exams.map((exam) => (
                    <li key={exam.name.ru} className="grid grid-cols-[90px_1fr] sm:grid-cols-[120px_1fr_auto] gap-x-6 gap-y-1 items-baseline border-b border-rule py-5">
                        <span className="font-serif text-3xl font-semibold text-graphite">{l(exam.name)}</span>
                        <span className="text-graphite">{l(exam.who)}</span>
                        <span className={`col-start-2 sm:col-start-auto text-sm ${exam.later ? "text-pencil" : "text-pen font-medium"}`}>{l(exam.status)}</span>
                    </li>
                ))}
            </ul>
            <p className="mt-6 text-sm text-pencil">
                {t("Уже доступен сокращённый", "Азыр кыскартылган")}{" "}
                <Link href="/exam/ort-math" className="text-pen underline underline-offset-4">{t("пробный тест ОРТ по математике", "математика боюнча ЖРТ сыноо тести")}</Link>{" "}
                {t(
                    "с таймером: 20 задач за 30 минут. Полные пробные экзамены НЦТ, ОРТ и ОГЭ появятся позже.",
                    "жеткиликтүү, таймери менен: 30 мүнөттө 20 маселе. НЦТ, ЖРТ жана ОГЭнин толук сыноо экзамендери кийинчерээк кошулат.",
                )}
            </p>
        </Section>
    );
};

export default Exams;
