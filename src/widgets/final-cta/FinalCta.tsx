import Link from "next/link";
import { getLocalize, L } from "@/shared/lib/text";

const FinalCta = async () => {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
    <section className="border-t border-rule bg-sheet">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-16 sm:py-20 grid gap-8 lg:grid-cols-[1fr_auto] lg:items-end">
            <div className="max-w-2xl">
                <h2 className="font-serif text-3xl sm:text-[40px] leading-[1.15] font-semibold text-graphite">
                    {t("Начните с входного теста", "Кирүү тестинен баштаңыз")}
                </h2>
                <p className="mt-4 text-lg leading-relaxed text-pencil">
                    {t(
                        "Не более 12 задач, около десяти минут, без регистрации. Тест покажет, какие темы курса вы уже знаете и с какой темы стоит начать.",
                        "12 маселеден ашпайт, болжол менен он мүнөт, каттоосуз. Тест курстун кайсы темаларын билериңизди жана кайсы темадан баштоо керектигин көрсөтөт.",
                    )}
                </p>
            </div>
            <div className="flex flex-wrap gap-x-7 gap-y-4 items-center">
                <Link href="/diagnostic/math" className="px-6 py-3 rounded-sm text-[17px] font-medium bg-pen text-on-pen hover:opacity-90">
                    {t("Пройти входной тест", "Кирүү тестин тапшыруу")}
                </Link>
                <Link href="/practice/fractions" className="text-[17px] text-graphite underline decoration-rule underline-offset-[6px] hover:decoration-pen">
                    {t("Сразу к первой теме", "Түз эле биринчи темага")}
                </Link>
            </div>
        </div>
    </section>
    );
};

export default FinalCta;
