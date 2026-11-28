"use client"
import { useLocale } from "next-intl";
import { useRouter } from "next/navigation";
import { LOCALE_COOKIE, toLocale } from "@/i18n/locale";

const options = [
    { locale: "ru", label: "Рус", name: "Русский" },
    { locale: "ky", label: "Кырг", name: "Кыргызча" },
] as const;

/** Remembered for a year; the server reads it to pick the language. */
const saveLocale = (locale: string) => {
    document.cookie = `${LOCALE_COOKIE}=${locale}; path=/; max-age=31536000; samesite=lax`;
};

export const LanguageSwitch = () => {
    const current = toLocale(useLocale());
    const router = useRouter();

    const choose = (locale: string) => {
        saveLocale(locale);
        router.refresh();
    };

    return (
        <div className="flex border border-rule text-sm" role="group" aria-label="Язык / Тил">
            {options.map((o) => (
                <button
                    key={o.locale}
                    type="button"
                    lang={o.locale}
                    aria-label={o.name}
                    aria-pressed={current === o.locale}
                    onClick={() => choose(o.locale)}
                    className="px-2.5 py-1.5 text-pencil hover:text-graphite aria-pressed:bg-graphite aria-pressed:text-sheet"
                >
                    {o.label}
                </button>
            ))}
        </div>
    );
};
