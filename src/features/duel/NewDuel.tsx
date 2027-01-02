"use client"
import { useState } from "react";
import { useAccount } from "@/features/account/AccountProvider";
import { MAX_NAME } from "@/features/share/card";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { createDuel, type ApiError } from "./DuelSession";
import { duelFormats } from "./model";

const text = {
    format: L("Формат", "Формат"),
    yourName: L("Ваше имя — его увидит соперник", "Атыңыз — аны атаандашыңыз көрөт"),
    create: L("Создать дуэль", "Дуэль түзүү"),
    error: L("Не получилось создать дуэль. Попробуйте ещё раз.", "Дуэль түзүлгөн жок. Кайра аракет кылыңыз."),
    locked: L("Слишком много дуэлей за час. Попробуйте позже.", "Бир саатта өтө көп дуэль. Кийинчерээк аракет кылыңыз."),
    unavailable: L("Дуэли сейчас недоступны. Попробуйте позже.", "Дуэлдер азыр жеткиликсиз. Кийинчерээк аракет кылыңыз."),
};

/** Picks a format and a name, creates the duel and opens its page with the link to send. */
export const NewDuel = () => {
    const l = useLocalize();
    const { user } = useAccount();
    const [format, setFormat] = useState(duelFormats[0].id);
    const [name, setName] = useState<string | null>(null);
    const [error, setError] = useState<ApiError | null>(null);
    const [busy, setBusy] = useState(false);
    const typed = name ?? user?.name ?? "";

    const create = async () => {
        setBusy(true);
        const result = await createDuel(format, typed);
        if ("error" in result) {
            setBusy(false);
            return setError(result.error);
        }
        window.location.assign(`/duel/${result.id}`);
    };

    return (
        <form className="border border-rule bg-sheet" onSubmit={(e) => { e.preventDefault(); void create(); }}>
            <div className="px-6 py-5 space-y-5">
                <fieldset>
                    <legend className="font-semibold text-graphite">{l(text.format)}</legend>
                    <div className="mt-2 space-y-2">
                        {duelFormats.map((f) => (
                            <label key={f.id} className={`flex items-start gap-3 px-3 py-2.5 border cursor-pointer ${f.id === format ? "border-graphite bg-paper" : "border-rule hover:border-pencil"}`}>
                                <input type="radio" name="format" value={f.id} checked={f.id === format} onChange={() => setFormat(f.id)} className="mt-1 accent-[var(--pen)] w-4 h-4" />
                                <span>
                                    <span className="block font-medium text-graphite">{l(f.spec.title)}</span>
                                    <span className="block text-sm text-pencil">{l(f.about)}</span>
                                </span>
                            </label>
                        ))}
                    </div>
                </fieldset>
                <label className="block max-w-sm">
                    <span className="text-sm text-pencil">{l(text.yourName)}</span>
                    <input value={typed} maxLength={MAX_NAME} required onChange={(e) => setName(e.target.value)} className="mt-1.5 w-full px-3 py-2 border border-rule bg-sheet text-graphite focus:border-graphite focus:outline-none" />
                </label>
                {error && <p className="text-sm text-redpen" role="alert">{l(error === "locked" ? text.locked : error === "unavailable" ? text.unavailable : text.error)}</p>}
            </div>
            <div className="border-t border-rule px-6 py-4">
                <button type="submit" disabled={busy || typed.trim() === ""} className="px-5 py-2.5 rounded-sm bg-pen text-on-pen font-medium hover:opacity-90 disabled:opacity-40">{l(text.create)}</button>
            </div>
        </form>
    );
};
