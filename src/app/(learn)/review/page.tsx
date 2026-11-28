import type { Metadata } from "next";
import { ReviewPractice } from "@/features/practice/ReviewPractice";
import { getLocalize, L } from "@/shared/lib/text";

export const generateMetadata = async (): Promise<Metadata> => {
    const l = await getLocalize();
    return { title: `${l(L("Тетрадь ошибок", "Каталар дептери"))} — AceNCT` };
};

export default async function ReviewPage() {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">{t("Тетрадь ошибок", "Каталар дептери")}</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t("Задачи, в которых вы ошиблись или ответили наугад, возвращаются через 1, 3 и 7 дней, чтобы материал сохранился до экзамена.", "Ката кетирген же болжолдоп жооп берген маселелериңиз материал экзаменге чейин эсте калышы үчүн 1, 3 жана 7 күндөн кийин кайтып келет.")}
            </p>
            <ReviewPractice />
        </div>
    );
}
