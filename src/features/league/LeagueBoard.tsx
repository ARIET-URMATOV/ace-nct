"use client"
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Trophy } from "lucide-react";
import { DAILY_CAP, FULL_POINTS, HALF_POINTS, type LeagueEntry } from "@/entities/league/model";
import { useAccount } from "@/features/account/AccountProvider";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { useNow } from "@/shared/hooks/useNow";
import { L } from "@/shared/lib/bilingual";
import { plural } from "@/shared/lib/plural";

interface League {
    week: string;
    endsAt: number;
    member: boolean;
    entries: LeagueEntry[];
    lastWeek: LeagueEntry[];
}

const primary = "px-5 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90 disabled:opacity-40";

const text = {
    loading: L("Загрузка таблицы…", "Таблица жүктөлүүдө…"),
    unavailable: L("Лига сейчас недоступна. Попробуйте позже.", "Лига азыр жеткиликсиз. Кийинчерээк аракет кылыңыз."),
    signIn: L(
        "Лига — для учеников с аккаунтом: очки считаются по прогрессу, сохранённому на сервере. Войдите или зарегистрируйтесь — это бесплатно.",
        "Лига — аккаунту бар окуучулар үчүн: упайлар серверде сакталган прогресс боюнча эсептелет. Кириңиз же катталыңыз — бул акысыз.",
    ),
    signInLink: L("Войти", "Кирүү"),
    join: L("Участвовать в лиге", "Лигага катышуу"),
    joinNote: L(
        "Таблицу видят только ученики с аккаунтом; в ней будет имя из вашего аккаунта. Выйти из лиги можно в любой момент — тогда ваши строки удалятся из всех недель.",
        "Таблицаны аккаунту бар окуучулар гана көрөт; анда аккаунтуңуздагы атыңыз болот. Лигадан каалаган убакта чыгууга болот — анда сиздин саптарыңыз бардык жумалардан өчүрүлөт.",
    ),
    leave: L("Выйти из лиги", "Лигадан чыгуу"),
    empty: L("На этой неделе очков пока ни у кого нет. Решите задачу — и вы первый.", "Бул жумада азырынча эч кимде упай жок. Маселе чыгарыңыз — жана сиз биринчисиз."),
    place: L("Место", "Орун"),
    name: L("Ученик", "Окуучу"),
    points: L("Очки", "Упай"),
    you: L("вы", "сиз"),
    lastWeek: L("Призёры прошлой недели", "Өткөн жуманын байгелүүлөрү"),
    rulesTitle: L("Как начисляются очки", "Упайлар кантип эсептелет"),
    rules: [
        L(`${FULL_POINTS} очков за задачу, решённую уверенно и без подсказок; ${HALF_POINTS} — если наугад или с подсказкой.`, `Ишенимдүү жана кеңешсиз чыгарылган маселе үчүн ${FULL_POINTS} упай; болжолдоп же кеңеш менен чыгарылса — ${HALF_POINTS}.`),
        L("Каждая задача приносит очки один раз за неделю — повторять одно и то же бесполезно.", "Ар бир маселе жумасына бир жолу гана упай берет — бир эле нерсени кайталоонун пайдасы жок."),
        L(`Не больше ${DAILY_CAP} очков в день: важнее заниматься каждый день, чем много за один вечер.`, `Күнүнө ${DAILY_CAP} упайдан ашпайт: бир кечте көп эмес, күн сайын окуу маанилүүрөөк.`),
        L("Неделя — с понедельника по воскресенье по времени Бишкека. В понедельник таблица начинается заново.", "Жума — Бишкек убактысы боюнча дүйшөмбүдөн жекшембиге чейин. Дүйшөмбүдө таблица кайрадан башталат."),
    ],
};

const timeLeft = (ms: number) => {
    const hours = Math.max(0, Math.floor(ms / 3_600_000));
    const days = Math.floor(hours / 24);
    const rest = hours % 24;
    return days > 0
        ? L(`До конца недели: ${days} ${plural(days, ["день", "дня", "дней"])} ${rest} ч`, `Жуманын аягына чейин: ${days} күн ${rest} саат`)
        : L(`До конца недели: ${rest} ${plural(rest, ["час", "часа", "часов"])}`, `Жуманын аягына чейин: ${rest} саат`);
};

const Table = ({ entries, caption }: { entries: LeagueEntry[]; caption?: string }) => {
    const l = useLocalize();
    return (
        <table className="w-full text-left border-collapse">
            {caption && <caption className="pb-2 text-left font-semibold text-graphite">{caption}</caption>}
            <thead>
                <tr className="border-b-2 border-graphite text-sm text-pencil">
                    <th scope="col" className="py-2 pr-4 w-16 font-semibold">{l(text.place)}</th>
                    <th scope="col" className="py-2 pr-4 font-semibold">{l(text.name)}</th>
                    <th scope="col" className="py-2 text-right font-semibold">{l(text.points)}</th>
                </tr>
            </thead>
            <tbody>
                {entries.map((e, i) => (
                    <tr key={`${e.place}-${e.name}-${i}`} className={`border-b border-rule ${e.you ? "bg-pen-soft" : ""}`}>
                        <td className="py-2.5 pr-4 tabular-nums text-graphite">
                            <span className="inline-flex items-center gap-1.5">
                                {e.place}
                                {e.place <= 3 && <Trophy className="w-3.5 h-3.5 text-gold" aria-hidden="true" />}
                            </span>
                        </td>
                        <td className="py-2.5 pr-4 text-graphite">{e.name}{e.you && <span className="text-pencil"> ({l(text.you)})</span>}</td>
                        <td className="py-2.5 text-right tabular-nums font-semibold text-graphite">{e.points}</td>
                    </tr>
                ))}
            </tbody>
        </table>
    );
};

/** The weekly league: join or leave, this week's table, last week's winners and the rules. */
export const LeagueBoard = () => {
    const l = useLocalize();
    const now = useNow();
    const { user, ready } = useAccount();
    const [league, setLeague] = useState<League | null>(null);
    const [failed, setFailed] = useState(false);
    const [busy, setBusy] = useState(false);

    const apply = useCallback((data: League | null) => {
        if (data) setLeague(data);
        else setFailed(true);
    }, []);

    useEffect(() => {
        if (!user) return;
        let live = true;
        fetch("/api/league", { cache: "no-store" })
            .then((r) => (r.ok ? (r.json() as Promise<League>) : null))
            .catch(() => null)
            .then((data) => live && apply(data));
        return () => { live = false; };
    }, [apply, user]);

    const setMember = async (join: boolean) => {
        setBusy(true);
        try {
            const res = await fetch("/api/league", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ join }) });
            apply(res.ok ? ((await res.json()) as League) : null);
        } catch {
            apply(null);
        }
        setBusy(false);
    };

    if (!ready) return <p className="text-pencil" role="status">{l(text.loading)}</p>;
    if (!user) {
        return (
            <div className="max-w-2xl border border-rule bg-sheet px-6 py-5 space-y-4">
                <p className="text-graphite">{l(text.signIn)}</p>
                <Link href="/login?next=/league" className={`inline-block ${primary}`}>{l(text.signInLink)}</Link>
            </div>
        );
    }
    if (failed) return <p className="border border-rule bg-sheet px-6 py-5 text-graphite" role="alert">{l(text.unavailable)}</p>;
    if (!league) return <p className="text-pencil" role="status">{l(text.loading)}</p>;

    return (
        <div className="grid gap-10 lg:grid-cols-[1fr_320px] lg:items-start">
            <div className="space-y-8">
                {!league.member && (
                    <div className="border border-rule bg-sheet px-6 py-5 space-y-4">
                        <p className="text-pencil">{l(text.joinNote)}</p>
                        <button type="button" onClick={() => setMember(true)} disabled={busy} className={primary}>{l(text.join)}</button>
                    </div>
                )}

                <section aria-labelledby="league-week">
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                        <h2 id="league-week" className="font-serif text-2xl font-semibold text-graphite">{l(L("Эта неделя", "Ушул жума"))}</h2>
                        {now && <p className="text-sm text-pencil">{l(timeLeft(league.endsAt - now))}</p>}
                    </div>
                    {league.entries.length === 0
                        ? <p className="border-t-2 border-graphite pt-4 text-pencil">{l(text.empty)}</p>
                        : <Table entries={league.entries} />}
                </section>

                {league.lastWeek.length > 0 && <Table entries={league.lastWeek} caption={l(text.lastWeek)} />}

                {league.member && (
                    <button type="button" onClick={() => setMember(false)} disabled={busy} className="text-sm text-pencil underline underline-offset-4 hover:text-graphite">
                        {l(text.leave)}
                    </button>
                )}
            </div>

            <aside className="border border-rule bg-sheet">
                <h2 className="border-b border-rule px-5 py-3 text-sm font-semibold text-graphite">{l(text.rulesTitle)}</h2>
                <ul className="px-5 py-4 space-y-3 text-sm leading-relaxed text-pencil list-disc pl-9">
                    {text.rules.map((r) => <li key={r.ru}>{l(r)}</li>)}
                </ul>
            </aside>
        </div>
    );
};
