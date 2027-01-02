import type { Metadata } from "next";
import { NewDuel } from "@/features/duel/NewDuel";
import { getLocalize, L } from "@/shared/lib/text";

export const generateMetadata = async (): Promise<Metadata> => {
    const l = await getLocalize();
    return { title: `${l(L("Дуэль", "Дуэль"))} — AceNCT` };
};

export default async function NewDuelPage() {
    const l = await getLocalize();
    const t = (ru: string, ky: string) => l(L(ru, ky));
    return (
        <div className="max-w-3xl mx-auto">
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold text-graphite">{t("Дуэль с другом", "Дос менен дуэль")}</h1>
            <p className="mt-3 mb-10 text-lg leading-relaxed text-pencil max-w-2xl">
                {t(
                    "Создайте дуэль и отправьте ссылку другу. Вы оба решите одни и те же задачи на время, когда удобно каждому; ответы проверяет сервер. Регистрация не нужна.",
                    "Дуэль түзүп, шилтемени досуңузга жөнөтүңүз. Экөөңүз тең ар кимиңизге ыңгайлуу убакта бирдей маселелерди убакытка чыгарасыздар; жоопторду сервер текшерет. Катталуу керек эмес.",
                )}
            </p>
            <NewDuel />
        </div>
    );
}
