import Link from "next/link";
import { getLocalize, L } from "@/shared/lib/text";
import { Section } from "@/shared/ui/Section";

const exams = [
    { name: L("ОРТ", "ЖРТ"), who: L("Поступающим в вуз", "ЖОЖго тапшыруучуларга"), status: L("Доступно", "Жеткиликтүү"), later: false },
    { name: L("ОГЭ", "ОГЭ"), who: L("Выпускникам 9 класса", "9-класстын бүтүрүүчүлөрүнө"), status: L("Доступно", "Жеткиликтүү"), later: false },
    { name: L("ЕГЭ", "ЕГЭ"), who: L("Выпускникам 11 класса: профильная математика", "11-класстын бүтүрүүчүлөрүнө: профилдик математика"), status: L("Доступно", "Жеткиликтүү"), later: false },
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
                {t("Уже доступны пробные тесты с таймером и разбором:", "Таймери жана талдоосу бар сыноо тесттери азыр жеткиликтүү:")}{" "}
                <Link href="/exam/ort-math" className="text-pen underline underline-offset-4">{t("ОРТ по математике", "математика боюнча ЖРТ")}</Link>{" "}
                {t("(20 задач за 30 минут),", "(30 мүнөттө 20 маселе),")}{" "}
                <Link href="/exam/oge-math" className="text-pen underline underline-offset-4">{t("вторая часть ОГЭ", "ОГЭнин экинчи бөлүгү")}</Link>{" "}
                {t("(задания 20–25 за 120 минут) и", "(120 мүнөттө 20–25-тапшырмалар) жана")}{" "}
                <Link href="/exam/ege-math" className="text-pen underline underline-offset-4">{t("вторая часть ЕГЭ", "ЕГЭнин экинчи бөлүгү")}</Link>{" "}
                {t("(задания 13–19 за 150 минут). Полные пробные экзамены появятся позже.", "(150 мүнөттө 13–19-тапшырмалар). Толук сыноо экзамендери кийинчерээк кошулат.")}
            </p>
        </Section>
    );
};

export default Exams;
