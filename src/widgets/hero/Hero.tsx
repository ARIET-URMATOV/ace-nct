import Link from "next/link";
import { getQuestionCount, getSkillCount } from "@/entities/content";
import { plural } from "@/shared/lib/plural";
import { HeroDemo } from "./HeroDemo";

const facts = [
    { value: String(getSkillCount()), label: `${plural(getSkillCount(), ["тема", "темы", "тем"])} по математике, выстроенных по порядку` },
    { value: String(getQuestionCount()), label: `${plural(getQuestionCount(), ["задача", "задачи", "задач"])} с разбором каждого варианта ответа` },
    { value: "1, 3, 7", label: "дней — интервалы повторения ошибок" },
    { value: "0 сом", label: "стоимость: без тарифов и рекламы" },
];

const Hero = () => {
    return (
        <section>
            <div className="max-w-[1200px] mx-auto px-4 sm:px-6 pt-14 pb-16 sm:pt-20 sm:pb-20 grid gap-12 lg:grid-cols-[1fr_minmax(0,500px)] lg:gap-20 lg:items-start">
                <div className="max-w-2xl">
                    <p className="text-pen font-medium">Бесплатная подготовка к НЦТ, ОРТ и ОГЭ</p>
                    <h1 className="mt-4 font-serif text-[42px] leading-[1.08] sm:text-[60px] font-semibold tracking-[-0.015em] text-graphite">
                        Понимание предмета — основа любого экзамена
                    </h1>
                    <p className="mt-6 text-lg leading-relaxed text-pencil max-w-xl">
                        Темы изучаются последовательно, от базовых к сложным. Каждая ошибка разбирается
                        и возвращается на повторение, пока материал не будет усвоен.
                    </p>
                    <div className="mt-9 flex flex-wrap items-center gap-x-7 gap-y-4">
                        <Link href="/subjects" className="px-6 py-3 rounded-sm text-[17px] font-medium bg-pen text-on-pen hover:opacity-90">
                            Начать обучение
                        </Link>
                        <Link href="#method" className="text-[17px] text-graphite underline decoration-rule underline-offset-[6px] hover:decoration-pen">
                            Как устроен курс
                        </Link>
                    </div>
                </div>
                <HeroDemo />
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
