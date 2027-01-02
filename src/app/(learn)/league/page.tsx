import type { Metadata } from "next";
import { LeagueBoard } from "@/features/league/LeagueBoard";
import { getLocalize, L } from "@/shared/lib/text";

export const generateMetadata = async (): Promise<Metadata> => {
    const l = await getLocalize();
    return { title: `${l(L("Лига недели", "Жуманын лигасы"))} — AceNCT` };
};

export default async function LeaguePage() {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
        <>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">{t("Лига недели", "Жуманын лигасы")}</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t(
                    "Очки за решённые задачи за неделю. Каждый понедельник таблица начинается заново, так что догнать лидеров можно всегда.",
                    "Жума ичинде чыгарылган маселелер үчүн упайлар. Ар дүйшөмбүдө таблица кайрадан башталат, ошондуктан лидерлерди дайыма кууп жетүүгө болот.",
                )}
            </p>
            <LeagueBoard />
        </>
    );
}
