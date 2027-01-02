"use client"
import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Check, Link2, Swords } from "lucide-react";
import type { Submission } from "@/entities/content/lib/check";
import { saveAttempt } from "@/entities/progress/store/progressStore";
import { useAccount } from "@/features/account/AccountProvider";
import { AnswerInput, ExamReview } from "@/features/exam/ExamSession";
import { buildExam, formatClock, hasAnswer, isRight, type ExamAnswers, type ExamQuestion } from "@/features/exam/model";
import { Statement } from "@/features/practice/QuestionCard";
import { MAX_NAME } from "@/features/share/card";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { duelWinner, getDuelFormat, type DuelView } from "./model";

const primary = "px-5 py-2.5 rounded-sm bg-pen text-on-pen font-medium text-center hover:opacity-90 disabled:opacity-40";
const secondary = "px-5 py-2.5 rounded-sm border border-graphite text-graphite font-medium text-center hover:bg-paper disabled:opacity-40";
const field = "mt-1.5 w-full px-3 py-2 border border-rule bg-sheet text-graphite focus:border-graphite focus:outline-none";

const text = {
    loading: L("Загрузка дуэли…", "Дуэль жүктөлүүдө…"),
    notFound: L("Дуэль не найдена. Возможно, ссылка неполная.", "Дуэль табылган жок. Шилтеме толук эмес болушу мүмкүн."),
    unavailable: L("Дуэли сейчас недоступны. Попробуйте позже.", "Дуэлдер азыр жеткиликсиз. Кийинчерээк аракет кылыңыз."),
    error: L("Не получилось связаться с сервером. Проверьте интернет и попробуйте ещё раз.", "Сервер менен байланышуу мүмкүн болгон жок. Интернетти текшерип, кайра аракет кылыңыз."),
    locked: L("Слишком много дуэлей за час. Попробуйте позже.", "Бир саатта өтө көп дуэль. Кийинчерээк аракет кылыңыз."),
    full: L("В этой дуэли уже два участника.", "Бул дуэлде эки катышуучу бар."),
    expired: L("Срок дуэли истёк: на неё даётся неделя.", "Дуэлдин мөөнөтү бүттү: ага бир жума берилет."),
    challenge: (name: string) => L(`${name} вызывает вас на дуэль`, `${name} сизди дуэлге чакырат`),
    yourName: L("Ваше имя", "Атыңыз"),
    accept: L("Принять вызов", "Чакырууну кабыл алуу"),
    rules: L(
        "Задачи у обоих одинаковые. Побеждает тот, кто решит больше; при равенстве — кто быстрее. Время идёт с момента, когда вы нажмёте «Начать».",
        "Маселелер экөөңүздө тең бирдей. Көбүрөөк чыгарган жеңет; тең болсо — тезирээк чыгарган. Убакыт «Баштоо» баскычын басканда башталат.",
    ),
    sendLink: L("Отправьте эту ссылку сопернику:", "Бул шилтемени атаандашыңызга жөнөтүңүз:"),
    copy: L("Скопировать", "Көчүрүү"),
    copied: L("Скопировано", "Көчүрүлдү"),
    start: L("Начать", "Баштоо"),
    timeLeft: L("Осталось", "Калды"),
    back: L("Назад", "Артка"),
    next: L("Далее", "Кийинки"),
    finish: L("Завершить", "Аяктоо"),
    sending: L("Отправляем ответы…", "Жооптор жөнөтүлүүдө…"),
    retry: L("Отправить ещё раз", "Кайра жөнөтүү"),
    waiting: L("Соперник ещё не закончил. Результат появится здесь сам.", "Атаандашыңыз али бүтө элек. Натыйжа бул жерде өзү чыгат."),
    waitingJoin: L("Соперник ещё не принял вызов.", "Атаандашыңыз чакырууну али кабыл ала элек."),
    win: L("Вы победили!", "Сиз жеңдиңиз!"),
    lose: L("Победил соперник", "Атаандашыңыз жеңди"),
    draw: L("Ничья", "Тең чыгуу"),
    result: L("Итог дуэли", "Дуэлдин жыйынтыгы"),
    rematch: L("Реванш", "Реванш"),
    newDuel: L("Новая дуэль", "Жаңы дуэль"),
    spectator: L("Это дуэль двух других учеников.", "Бул башка эки окуучунун дуэли."),
    notPlayed: L("не сыграл(а)", "ойногон жок"),
    late: L("Ответы пришли на сервер уже после окончания времени, поэтому не засчитаны.", "Жооптор серверге убакыт бүткөндөн кийин келди, ошондуктан эсептелген жок."),
};

/** The player's place in a duel, kept in this browser: the token proves the seat, answers survive a reload. */
interface DuelSeat {
    token: string;
    slot: number;
    answers: ExamAnswers;
}

const seatKey = (id: string) => `ace:duel:${id}`;
const readSeat = (id: string): DuelSeat | null => {
    try {
        const raw = localStorage.getItem(seatKey(id));
        return raw ? (JSON.parse(raw) as DuelSeat) : null;
    } catch {
        return null;
    }
};
const writeSeat = (id: string, seat: DuelSeat) => {
    try {
        localStorage.setItem(seatKey(id), JSON.stringify(seat));
    } catch {
        // Private mode: the duel still works until the page is closed.
    }
};

export type ApiError = "not-found" | "full" | "expired" | "locked" | "unavailable" | "network" | "bad-request" | "forbidden";

const post = async <T,>(url: string, body: unknown): Promise<T | { error: ApiError }> => {
    try {
        const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
        const data = await res.json().catch(() => ({}));
        if (res.status === 503) return { error: "unavailable" };
        return res.ok ? (data as T) : { error: (data as { error?: ApiError }).error ?? "network" };
    } catch {
        return { error: "network" };
    }
};

const errorText = (error: ApiError) =>
    error === "not-found" ? text.notFound : error === "full" ? text.full : error === "expired" ? text.expired
        : error === "locked" ? text.locked : error === "unavailable" ? text.unavailable : text.error;

const duration = (ms: number) => {
    const s = Math.round(ms / 1000);
    return L(`${Math.floor(s / 60)} мин ${s % 60} с`, `${Math.floor(s / 60)} мүн ${s % 60} сек`);
};

type Loaded = { seat: DuelSeat | null } & ({ view: DuelView } | { error: ApiError });

/** The duel as this browser's player (or a visitor) sees it. */
const fetchDuel = async (id: string): Promise<Loaded> => {
    const seat = readSeat(id);
    try {
        const res = await fetch(`/api/duels/${id}`, { headers: seat ? { "X-Duel-Token": seat.token } : {}, cache: "no-store" });
        if (res.status === 404) return { seat, error: "not-found" };
        if (res.status === 503) return { seat, error: "unavailable" };
        if (!res.ok) return { seat, error: "network" };
        return { seat, view: (await res.json()) as DuelView };
    } catch {
        return { seat, error: "network" };
    }
};

/** Creates a duel and returns its id, remembering the creator's seat. Used by the new-duel form and the rematch. */
export const createDuel = async (format: string, name: string): Promise<{ id: string } | { error: ApiError }> => {
    const result = await post<{ id: string; token: string; slot: number }>("/api/duels", { format, name });
    if ("error" in result) return result;
    writeSeat(result.id, { token: result.token, slot: result.slot, answers: {} });
    return { id: result.id };
};

/** Saves the duel's answers to the student's progress, like a mock exam's. */
const saveToProgress = (questions: ExamQuestion[], answers: ExamAnswers) => {
    const at = Date.now();
    for (const q of questions) {
        const answered = hasAnswer(q, answers);
        saveAttempt({ questionId: q.question.id, skillId: q.question.skillId, correct: isRight(q, answers), confident: answered, hintsUsed: 0, at, source: "exam" });
    }
};

const Join = ({ view, onJoined }: { view: DuelView; onJoined: () => void }) => {
    const l = useLocalize();
    const { user } = useAccount();
    const [name, setName] = useState<string | null>(null);
    const [error, setError] = useState<ApiError | null>(null);
    const [busy, setBusy] = useState(false);
    const typed = name ?? user?.name ?? "";
    const format = getDuelFormat(view.format)!;

    const join = async () => {
        setBusy(true);
        const result = await post<{ token: string; slot: number }>(`/api/duels/${view.id}`, { action: "join", name: typed });
        setBusy(false);
        if ("error" in result) return setError(result.error);
        writeSeat(view.id, { token: result.token, slot: result.slot, answers: {} });
        onJoined();
    };

    return (
        <form className="border border-rule bg-sheet" onSubmit={(e) => { e.preventDefault(); void join(); }}>
            <div className="px-6 py-5 space-y-4">
                <p className="font-serif text-2xl text-graphite">{l(text.challenge(view.players[0].name))}</p>
                <p className="text-pencil">{l(format.about)}. {l(text.rules)}</p>
                <label className="block max-w-sm">
                    <span className="text-sm text-pencil">{l(text.yourName)}</span>
                    <input value={typed} maxLength={MAX_NAME} required onChange={(e) => setName(e.target.value)} className={field} />
                </label>
                {error && <p className="text-sm text-redpen" role="alert">{l(errorText(error))}</p>}
            </div>
            <div className="border-t border-rule px-6 py-4">
                <button type="submit" disabled={busy || typed.trim() === ""} className={primary}>{l(text.accept)}</button>
            </div>
        </form>
    );
};

const CopyLink = () => {
    const l = useLocalize();
    const [copied, setCopied] = useState(false);
    const url = typeof window === "undefined" ? "" : window.location.href;
    const copy = async () => {
        try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2500);
        } catch {
            window.prompt(l(text.copy), url);
        }
    };
    return (
        <div className="space-y-2">
            <p className="text-sm text-pencil">{l(text.sendLink)}</p>
            <div className="flex flex-col sm:flex-row gap-2">
                <input readOnly value={url} onFocus={(e) => e.target.select()} className="w-full min-w-0 px-3 py-2 border border-rule bg-paper text-sm text-graphite" aria-label={l(text.sendLink)} />
                <button type="button" onClick={copy} className={`inline-flex items-center justify-center gap-2 ${secondary}`}>
                    {copied ? <Check className="w-4 h-4 text-pen" aria-hidden="true" /> : <Link2 className="w-4 h-4" aria-hidden="true" />}
                    {l(copied ? text.copied : text.copy)}
                </button>
            </div>
            <p className="sr-only" role="status">{copied ? l(text.copied) : ""}</p>
        </div>
    );
};

const Intro = ({ view, onStart, busy, error }: { view: DuelView; onStart: () => void; busy: boolean; error: ApiError | null }) => {
    const l = useLocalize();
    const format = getDuelFormat(view.format)!;
    const opponent = view.players[1 - view.you!];
    return (
        <div className="border border-rule bg-sheet">
            <div className="px-6 py-5 space-y-4">
                <p className="font-serif text-2xl text-graphite">
                    {view.players[0].name} <span className="text-pencil">vs</span> {view.players[1]?.name ?? "…"}
                </p>
                <p className="text-pencil">{l(format.about)}. {l(text.rules)}</p>
                {view.you === 0 && <CopyLink />}
                {!opponent && <p className="text-sm text-pencil">{l(text.waitingJoin)}</p>}
                {error && <p className="text-sm text-redpen" role="alert">{l(errorText(error))}</p>}
            </div>
            <div className="border-t border-rule px-6 py-4">
                <button type="button" onClick={onStart} disabled={busy} className={primary}>{l(text.start)}</button>
            </div>
        </div>
    );
};

const Running = ({ view, seat, questions, offset, onFinish }: { view: DuelView; seat: DuelSeat; questions: ExamQuestion[]; offset: number; onFinish: (answers: ExamAnswers) => void }) => {
    const l = useLocalize();
    const format = getDuelFormat(view.format)!;
    const [index, setIndex] = useState(0);
    const [answers, setAnswers] = useState<ExamAnswers>(seat.answers);
    const [now, setNow] = useState(() => Date.now());
    const deadline = view.startedAt! + format.spec.minutes * 60_000 + offset;
    const left = deadline - now;
    const current = questions[index];
    const answered = questions.filter((q) => hasAnswer(q, answers)).length;

    useEffect(() => {
        const id = setInterval(() => setNow(Date.now()), 500);
        return () => clearInterval(id);
    }, []);
    useEffect(() => {
        if (left <= 0) onFinish(answers);
    }, [left, answers, onFinish]);

    const setAnswer = (a: Submission | null) => {
        const next = { ...answers };
        if (a) next[current.question.id] = a;
        else delete next[current.question.id];
        setAnswers(next);
        writeSeat(view.id, { ...seat, answers: next });
    };

    return (
        <section className="border border-rule bg-sheet" aria-labelledby={`duel-${current.question.id}`}>
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule px-5 sm:px-6 py-3">
                <span className="text-sm font-semibold text-graphite">{l(L(`Задача ${index + 1} из ${questions.length}`, `${questions.length} маселенин ${index + 1}-си`))}</span>
                <span className="text-sm text-pencil tabular-nums">{l(L(`Отвечено ${answered}`, `Жооп берилди: ${answered}`))}</span>
                <span className={`font-serif text-2xl font-semibold tabular-nums ${left < 60_000 ? "text-redpen" : "text-graphite"}`} role="timer" aria-label={l(text.timeLeft)}>
                    {formatClock(left)}
                </span>
            </div>
            <div className="px-5 sm:px-6 py-6 space-y-5">
                <Statement question={current.question} promptId={`duel-${current.question.id}`} />
                <AnswerInput key={current.question.id} q={current} answer={answers[current.question.id]} onChange={setAnswer} />
            </div>
            <div className="border-t border-rule px-5 sm:px-6 py-4 flex flex-wrap gap-3">
                <button type="button" disabled={index === 0} onClick={() => setIndex(index - 1)} className={secondary}>{l(text.back)}</button>
                <div className="ml-auto flex gap-3">
                    {index + 1 < questions.length && <button type="button" onClick={() => setIndex(index + 1)} className={primary}>{l(text.next)}</button>}
                    <button type="button" onClick={() => onFinish(answers)} className={index + 1 < questions.length ? secondary : primary}>{l(text.finish)}</button>
                </div>
            </div>
        </section>
    );
};

const Scoreboard = ({ view }: { view: DuelView }) => {
    const l = useLocalize();
    const winner = duelWinner(view.players);
    const headline = winner === null ? null : winner === "draw" ? text.draw : view.you === undefined ? null : winner === view.you ? text.win : text.lose;
    return (
        <section className="border border-rule bg-sheet" aria-labelledby="duel-result">
            <h2 id="duel-result" className="border-b border-rule px-6 py-3 text-sm font-semibold text-graphite">{l(text.result)}</h2>
            <div className="px-6 py-5 space-y-4">
                {headline && <p className="font-serif text-3xl font-semibold text-graphite">{l(headline)}</p>}
                {view.you === undefined && <p className="text-pencil">{l(text.spectator)}</p>}
                <table className="w-full text-left border-collapse">
                    <tbody>
                        {view.players.map((p, i) => (
                            <tr key={i} className="border-b border-rule last:border-b-0">
                                <th scope="row" className="py-3 pr-4 font-normal text-graphite">
                                    {p.name}{i === view.you ? ` (${l(L("вы", "сиз"))})` : ""}
                                    {winner === i && <Swords className="inline ml-2 w-4 h-4 text-gold" aria-label={l(L("победитель", "жеңүүчү"))} />}
                                </th>
                                <td className="py-3 pr-4 text-right tabular-nums text-graphite">
                                    {p.correct !== undefined ? `${p.correct} / ${view.total}` : "…"}
                                </td>
                                <td className="py-3 text-right text-sm text-pencil tabular-nums">
                                    {p.correct !== undefined && (p.finished && p.ms !== undefined ? l(duration(p.ms)) : l(text.notPlayed))}
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
                {view.players.length < 2 && !view.expired && <p className="text-pencil">{l(text.waitingJoin)}</p>}
                {view.players.length === 2 && winner === null && <p className="text-pencil">{l(text.waiting)}</p>}
            </div>
        </section>
    );
};

const Rematch = ({ view }: { view: DuelView }) => {
    const l = useLocalize();
    const [error, setError] = useState<ApiError | null>(null);
    const [busy, setBusy] = useState(false);
    const rematch = async () => {
        setBusy(true);
        const result = await createDuel(view.format, view.players[view.you!].name);
        setBusy(false);
        if ("error" in result) setError(result.error);
        else window.location.assign(`/duel/${result.id}`);
    };
    return (
        <div className="flex flex-wrap items-center gap-3">
            <button type="button" onClick={rematch} disabled={busy} className={primary}>{l(text.rematch)}</button>
            <Link href="/duel" className={secondary}>{l(text.newDuel)}</Link>
            {error && <p className="text-sm text-redpen" role="alert">{l(errorText(error))}</p>}
        </div>
    );
};

/** A duel page: accept the challenge, wait for the start, solve against the clock, see who won. */
export const DuelSession = ({ id }: { id: string }) => {
    const l = useLocalize();
    const [view, setView] = useState<DuelView | null>(null);
    const [error, setError] = useState<ApiError | null>(null);
    const [seat, setSeat] = useState<DuelSeat | null>(null);
    const [offset, setOffset] = useState(0);
    const [busy, setBusy] = useState(false);
    const [pending, setPending] = useState<ExamAnswers | null>(null);
    const [late, setLate] = useState(false);

    const apply = useCallback((result: Loaded) => {
        setSeat(result.seat);
        if ("error" in result) return setError(result.error);
        setOffset(Date.now() - result.view.now);
        setView(result.view);
        setError(null);
    }, []);
    const load = useCallback(async () => apply(await fetchDuel(id)), [id, apply]);

    useEffect(() => {
        let live = true;
        fetchDuel(id).then((result) => live && apply(result));
        return () => { live = false; };
    }, [id, apply]);

    const questions = useMemo(() => {
        const format = view && getDuelFormat(view.format);
        return format && view.seed !== undefined ? buildExam(format.spec, view.seed) : [];
    }, [view]);

    const me = view?.you !== undefined ? view.players[view.you] : undefined;
    const decided = view ? duelWinner(view.players) !== null || view.expired : false;

    // While waiting for the opponent, check again every few seconds.
    useEffect(() => {
        if (!view || decided || (me && me.started && !me.finished)) return;
        if (!me && view.players.length === 2) return;
        const timer = setInterval(() => void load(), 5000);
        return () => clearInterval(timer);
    }, [view, me, decided, load]);

    const start = async () => {
        if (!seat) return;
        setBusy(true);
        const result = await post<{ seed: number }>(`/api/duels/${id}`, { action: "start", token: seat.token });
        setBusy(false);
        if ("error" in result) return setError(result.error);
        await load();
    };

    const finish = useCallback(async (answers: ExamAnswers) => {
        if (!seat || pending) return;
        setPending(answers);
        const result = await post<{ correct: number; late: boolean }>(`/api/duels/${id}`, { action: "finish", token: seat.token, answers });
        // "bad-request" after a reload means the result was already saved.
        if ("error" in result && result.error !== "bad-request") {
            setError(result.error);
            return;
        }
        if (!("error" in result)) {
            setLate(result.late);
            if (!result.late) saveToProgress(questions, answers);
        }
        setPending(null);
        await load();
    }, [seat, pending, id, questions, load]);

    if (error && !view) return <p className="border border-rule bg-sheet px-6 py-5 text-graphite" role="alert">{l(errorText(error))}</p>;
    if (!view) return <p className="text-pencil" role="status">{l(text.loading)}</p>;

    if (pending) {
        return (
            <div className="border border-rule bg-sheet px-6 py-5 space-y-4" role="status">
                <p className="text-graphite">{l(error ? errorText(error) : text.sending)}</p>
                {error && <button type="button" onClick={() => { const a = pending; setPending(null); setError(null); void finish(a); }} className={primary}>{l(text.retry)}</button>}
            </div>
        );
    }

    if (!me) {
        if (view.players.length < 2 && !view.expired) return <Join view={view} onJoined={() => void load()} />;
        return (
            <div className="space-y-6">
                <Scoreboard view={view} />
                <Link href="/duel" className={primary}>{l(text.newDuel)}</Link>
            </div>
        );
    }

    if (!me.started) {
        if (view.expired) return <Scoreboard view={view} />;
        return <Intro view={view} onStart={start} busy={busy} error={error} />;
    }

    if (!me.finished && seat) return <Running view={view} seat={seat} questions={questions} offset={offset} onFinish={finish} />;

    return (
        <div className="space-y-10">
            {late && <p className="border-l-2 border-redpen pl-4 text-graphite" role="alert">{l(text.late)}</p>}
            <Scoreboard view={view} />
            {decided && <Rematch view={view} />}
            {questions.length > 0 && view.answers !== undefined && (
                <ExamReview spec={getDuelFormat(view.format)!.spec} questions={questions} answers={view.answers as ExamAnswers} />
            )}
        </div>
    );
};
