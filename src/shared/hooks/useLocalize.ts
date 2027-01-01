"use client"
import { useLocale } from "next-intl";
// From the model, not the content index: the index loads every task generator, and this hook is on every page.
import { localize, type Localized } from "@/entities/content/model/types";
import { toLocale } from "@/i18n/locale";

/** Content text in the language the student chose (Kyrgyz falls back to Russian where missing). */
export const useLocalize = () => {
    const locale = toLocale(useLocale());
    return Object.assign((text: Localized) => localize(text, locale), { locale });
};
