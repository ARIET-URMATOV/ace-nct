import type { Metadata } from "next";
import { DuelSession } from "@/features/duel/DuelSession";
import { getLocalize, L } from "@/shared/lib/text";

type Props = { params: Promise<{ id: string }> };

export const generateMetadata = async (): Promise<Metadata> => {
    const l = await getLocalize();
    const title = l(L("Вызов на дуэль", "Дуэлге чакыруу"));
    const description = l(L("Решите те же задачи быстрее соперника. Бесплатно, без регистрации.", "Ошол эле маселелерди атаандашыңыздан тезирээк чыгарыңыз. Акысыз, катталбастан."));
    return { title: `${title} — AceNCT`, description, robots: { index: false }, openGraph: { title, description } };
};

export default async function DuelPage({ params }: Props) {
    const { id } = await params;
    const l = await getLocalize();
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="mb-8 font-serif text-3xl sm:text-4xl font-semibold text-graphite">{l(L("Дуэль", "Дуэль"))}</h1>
            <DuelSession id={id} />
        </div>
    );
}
