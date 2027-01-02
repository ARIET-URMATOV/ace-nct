"use client"
import { useEffect, useState } from "react";
import { BellRing } from "lucide-react";
import { useAccount } from "@/features/account/AccountProvider";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";

const text = {
    title: L("Напоминания в Telegram", "Telegram'дагы эскертүүлөр"),
    about: L(
        "Каждый вечер, если вы ещё не занимались, бот напомнит решить задачу, чтобы серия не прервалась.",
        "Ар кечте, эгер али машыкпасаңыз, бот катар үзүлбөшү үчүн маселе чыгарууну эскертет.",
    ),
    on: L("Включить напоминания", "Эскертүүлөрдү күйгүзүү"),
    opened: L("Откройте Telegram и нажмите «Старт» в чате с ботом. Ссылка действует 15 минут.", "Telegram'ды ачып, бот менен чатта «Старт» баскычын басыңыз. Шилтеме 15 мүнөт жарактуу."),
    check: L("Я нажал(а) «Старт»", "«Старт» бастым"),
    linked: L("Напоминания включены.", "Эскертүүлөр күйгүзүлгөн."),
    off: L("Выключить", "Өчүрүү"),
    error: L("Не получилось. Попробуйте ещё раз.", "Болгон жок. Кайра аракет кылыңыз."),
};

const button = "inline-flex items-center gap-2 px-4 py-2 rounded-sm border border-graphite text-graphite text-sm font-medium hover:bg-paper disabled:opacity-40";

/** Turns the evening Telegram reminders on and off; shown only to signed-in students when the bot is set up. */
export const TelegramReminders = () => {
    const l = useLocalize();
    const { user } = useAccount();
    const [state, setState] = useState<{ available: boolean; linked: boolean } | null>(null);
    const [opened, setOpened] = useState(false);
    const [error, setError] = useState(false);
    const [busy, setBusy] = useState(false);

    const refresh = () =>
        fetch("/api/telegram/link", { cache: "no-store" })
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null);

    useEffect(() => {
        if (!user) return;
        let live = true;
        refresh().then((data) => {
            if (live && data) setState(data);
        });
        return () => { live = false; };
    }, [user]);

    if (!user || !state?.available) return null;

    const turnOn = async () => {
        setBusy(true);
        setError(false);
        // Opened before the request, so the browser does not treat the new tab as a pop-up.
        const tab = window.open("", "_blank");
        try {
            const res = await fetch("/api/telegram/link", { method: "POST" });
            const data = res.ok ? ((await res.json()) as { url: string }) : null;
            if (!data) throw new Error();
            if (tab) tab.location.href = data.url;
            else window.location.href = data.url;
            setOpened(true);
        } catch {
            tab?.close();
            setError(true);
        }
        setBusy(false);
    };
    const check = async () => {
        const data = await refresh();
        if (data) setState(data);
        if (data?.linked) setOpened(false);
    };
    const turnOff = async () => {
        setBusy(true);
        const res = await fetch("/api/telegram/link", { method: "DELETE" }).catch(() => null);
        if (res?.ok) setState({ available: true, linked: false });
        else setError(true);
        setBusy(false);
    };

    return (
        <section className="border border-rule bg-sheet" aria-labelledby="telegram-title">
            <h2 id="telegram-title" className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">{l(text.title)}</h2>
            <div className="px-5 py-4 space-y-3">
                {state.linked ? (
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="inline-flex items-center gap-2 text-sm text-graphite"><BellRing className="w-4 h-4 text-pen" aria-hidden="true" />{l(text.linked)}</p>
                        <button type="button" onClick={turnOff} disabled={busy} className="text-sm text-pencil underline underline-offset-4 hover:text-graphite">{l(text.off)}</button>
                    </div>
                ) : (
                    <>
                        <p className="text-sm leading-relaxed text-pencil">{l(text.about)}</p>
                        {opened ? (
                            <>
                                <p className="text-sm text-graphite" role="status">{l(text.opened)}</p>
                                <button type="button" onClick={check} className={button}>{l(text.check)}</button>
                            </>
                        ) : (
                            <button type="button" onClick={turnOn} disabled={busy} className={button}>
                                <BellRing className="w-4 h-4" aria-hidden="true" />
                                {l(text.on)}
                            </button>
                        )}
                    </>
                )}
                {error && <p className="text-sm text-redpen" role="alert">{l(text.error)}</p>}
            </div>
        </section>
    );
};
