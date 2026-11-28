import { getLocale } from "next-intl/server";
import { localize, type Localized } from "@/entities/content";
import { toLocale } from "@/i18n/locale";

export { L } from "./bilingual";

/** For server components: returns a function that picks the student's language. */
export const getLocalize = async () => {
    const locale = toLocale(await getLocale());
    return Object.assign((text: Localized) => localize(text, locale), { locale });
};
