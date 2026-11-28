import type { Locale } from "@/entities/content";

export const locales: Locale[] = ["ru", "ky"];
export const LOCALE_COOKIE = "locale";

export const toLocale = (value: string | undefined): Locale => (value === "ky" ? "ky" : "ru");
