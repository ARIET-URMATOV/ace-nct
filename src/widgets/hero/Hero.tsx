import Link from "next/link";
import { getQuestionCount, getSkill, getSkillCount, getStaticQuestion, isChoice } from "@/entities/content";
import { plural } from "@/shared/lib/plural";
import { getLocalize, L } from "@/shared/lib/text";
import { HeroDemo } from "./HeroDemo";

const text = {
    eyebrow: L("Бесплатная подготовка к ОРТ и ОГЭ", "ЖРТ жана ОГЭге акысыз даярдык"),
    title: L("Понимание предмета — основа любого экзамена", "Предметти түшүнүү — каалаган экзамендин негизи"),
    lead: L(
        "Темы изучаются последовательно, от базовых к сложным. Каждая ошибка разбирается и возвращается на повторение, пока материал не будет усвоен.",
        "Темалар базалыктан татаалга карай ырааты менен окулат. Ар бир ката талдоого алынып, материал өздөштүрүлгөнгө чейин кайталоого кайтып келет.",
    ),
    start: L("Начать обучение", "Окууну баштоо"),
    method: L("Как устроен курс", "Курс кантип түзүлгөн"),
    repeats: L("дней — интервалы повторения ошибок", "күн — каталарды кайталоонун аралыктары"),
    cost: L("стоимость: без тарифов и рекламы", "баасы: тарифсиз жана жарнамасыз"),
};

/** The exercise in the hero. Looked up here, on the server, so the page ships only this one question. */
const demoQuestion = () => {
    const q = getStaticQuestion("fractions-1");
    if (!q || !isChoice(q)) throw new Error("The hero demo needs the choice question fractions-1");
    return q;
};

const Hero = async () => {
    const demo = demoQuestion();
    const l = await getLocalize();
    const ky = l.locale === "ky";
    const facts = [
        {
            value: String(getSkillCount()),
            label: ky ? "математика боюнча ырааты менен түзүлгөн тема" : `${plural(getSkillCount(), ["тема", "темы", "тем"])} по математике, выстроенных по порядку`,
        },
        {
            value: String(getQuestionCount()),
            label: ky ? "ар бир жооп вариантынын талдоосу менен маселе" : `${plural(getQuestionCount(), ["задача", "задачи", "задач"])} с разбором каждого варианта ответа`,
        },
        { value: "1, 3, 7", label: l(text.repeats) },
        { value: "0 сом", label: l(text.cost) },
    ];

    return (
        <section>
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20 grid gap-12 lg:grid-cols-[1fr_minmax(0,500px)] lg:gap-20 lg:items-start">
                <div className="max-w-2xl">
                    <p className="text-pen font-medium">{l(text.eyebrow)}</p>
                    <h1 className="mt-4 font-serif text-[42px] leading-[1.08] sm:text-[60px] font-semibold tracking-[-0.015em] text-graphite">
                        {l(text.title)}
                    </h1>
                    <p className="mt-6 text-lg leading-relaxed text-pencil max-w-xl">{l(text.lead)}</p>
                    <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
                        <Link href="/subjects" className="px-6 py-3 rounded-sm text-[17px] font-medium bg-pen text-on-pen hover:opacity-90">
                            {l(text.start)}
                        </Link>
                        <Link href="#method" className="text-[17px] text-graphite underline decoration-rule underline-offset-[6px] hover:decoration-pen">
                            {l(text.method)}
                        </Link>
                    </div>
                </div>
                <HeroDemo question={demo} skillTitle={getSkill(demo.skillId)!.title} />
            </div>

            <div className="border-t border-rule">
                <dl className="max-w-[1200px] mx-auto grid grid-cols-2 lg:grid-cols-4 gap-px bg-rule">
                    {facts.map((f) => (
                        <div key={f.value} className="bg-sheet px-4 sm:px-6 py-7 flex flex-col-reverse justify-end">
                            <dt className="mt-2 text-sm leading-snug text-pencil max-w-[220px]">{f.label}</dt>
                            <dd className="font-serif text-4xl font-semibold text-graphite">{f.value}</dd>
                        </div>
                    ))}
                </dl>
            </div>
        </section>
    );
};

export default Hero;
