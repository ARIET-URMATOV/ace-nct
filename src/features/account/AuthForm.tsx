"use client"
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useLocalize } from "@/shared/hooks/useLocalize";
import { L } from "@/shared/lib/bilingual";
import { useAccount, type AccountError } from "./AccountProvider";

const errors: Record<AccountError, ReturnType<typeof L>> = {
    "invalid-email": L("Проверьте адрес почты.", "Почтанын дарегин текшериңиз."),
    "weak-password": L("Пароль должен быть не короче 8 символов.", "Сырсөз 8 белгиден кыска болбошу керек."),
    "invalid-name": L("Укажите имя.", "Атыңызды жазыңыз."),
    "email-taken": L("Аккаунт с этой почтой уже есть. Войдите в него.", "Бул почта менен аккаунт бар. Ага кириңиз."),
    "wrong-credentials": L("Неверная почта или пароль.", "Почта же сырсөз туура эмес."),
    locked: L("Слишком много неудачных попыток. Попробуйте снова через 15 минут.", "Ийгиликсиз аракеттер өтө көп. 15 мүнөттөн кийин кайра аракет кылыңыз."),
    unavailable: L("Аккаунты сейчас недоступны. Прогресс сохраняется в этом браузере.", "Аккаунттар азыр жеткиликсиз. Прогресс ушул браузерде сакталат."),
    network: L("Нет связи с сервером. Проверьте интернет и попробуйте ещё раз.", "Сервер менен байланыш жок. Интернетти текшерип, кайра аракет кылыңыз."),
};

/**
 * Where to go after signing in: a path on this site only. The value is resolved by the URL parser
 * (browsers treat "/\\evil.com" like "//evil.com"), and anything off this origin falls back.
 */
export const safeNext = (next: string | null, origin = typeof window === "undefined" ? "http://localhost" : window.location.origin) => {
    if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) return "/subjects";
    try {
        const url = new URL(next, origin);
        return url.origin === origin ? url.pathname + url.search + url.hash : "/subjects";
    } catch {
        return "/subjects";
    }
};

const field = "mt-1.5 w-full px-3 py-2.5 rounded-sm border border-rule bg-sheet text-graphite focus:outline-none focus:border-pen focus:ring-2 focus:ring-pen/20";

export const AuthForm = ({ mode }: { mode: "login" | "signup" }) => {
    const l = useLocalize();
    const router = useRouter();
    const next = safeNext(useSearchParams().get("next"));
    const { signIn, signUp } = useAccount();
    const [error, setError] = useState<AccountError | null>(null);
    const [busy, setBusy] = useState(false);
    const signup = mode === "signup";

    const submit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const email = String(form.get("email") ?? "");
        const password = String(form.get("password") ?? "");
        setBusy(true);
        const result = signup ? await signUp(String(form.get("name") ?? ""), email, password) : await signIn(email, password);
        setBusy(false);
        if (result) setError(result);
        else router.push(next);
    };

    return (
        <div className="max-w-md mx-auto">
            <h1 className="font-serif text-4xl font-semibold text-graphite">
                {l(signup ? L("Создать аккаунт", "Аккаунт түзүү") : L("Вход", "Кирүү"))}
            </h1>
            <p className="mt-3 text-pencil leading-relaxed">
                {l(signup
                    ? L("Аккаунт сохраняет прогресс и тетрадь ошибок, чтобы продолжать с любого устройства. Это бесплатно.", "Аккаунт прогрессти жана каталар дептерин сактайт, ошондо каалаган түзмөктөн уланта аласыз. Бул акысыз.")
                    : L("Войдите, чтобы продолжить с того места, где остановились.", "Токтогон жериңизден улантуу үчүн кириңиз."))}
            </p>

            <form onSubmit={submit} className="mt-8 space-y-5" noValidate>
                {signup && (
                    <label className="block">
                        <span className="text-sm font-medium text-graphite">{l(L("Имя", "Аты"))}</span>
                        <input name="name" autoComplete="name" required maxLength={60} className={field} />
                    </label>
                )}
                <label className="block">
                    <span className="text-sm font-medium text-graphite">{l(L("Электронная почта", "Электрондук почта"))}</span>
                    <input name="email" type="email" autoComplete="email" required className={field} />
                </label>
                <label className="block">
                    <span className="text-sm font-medium text-graphite">{l(L("Пароль", "Сырсөз"))}</span>
                    <input name="password" type="password" autoComplete={signup ? "new-password" : "current-password"} required minLength={signup ? 8 : undefined} className={field} />
                    {signup && <span className="mt-1.5 block text-sm text-pencil">{l(L("Не короче 8 символов.", "8 белгиден кем эмес."))}</span>}
                </label>

                {error && (
                    <p role="alert" className="border-l-2 border-red-700 pl-3 text-sm text-red-800 dark:text-red-300">{l(errors[error])}</p>
                )}

                <button type="submit" disabled={busy} className="w-full px-6 py-3 rounded-sm text-[17px] font-medium bg-pen text-on-pen hover:opacity-90 disabled:opacity-60">
                    {busy ? l(L("Подождите…", "Күтө туруңуз…")) : l(signup ? L("Создать аккаунт", "Аккаунт түзүү") : L("Войти", "Кирүү"))}
                </button>
            </form>

            <p className="mt-6 text-pencil">
                {l(signup ? L("Уже есть аккаунт?", "Аккаунтуңуз барбы?") : L("Ещё нет аккаунта?", "Аккаунтуңуз жокпу?"))}{" "}
                <Link href={`${signup ? "/login" : "/signup"}${next !== "/subjects" ? `?next=${encodeURIComponent(next)}` : ""}`} className="text-graphite underline decoration-rule underline-offset-4 hover:decoration-pen">
                    {l(signup ? L("Войти", "Кирүү") : L("Создать аккаунт", "Аккаунт түзүү"))}
                </Link>
            </p>
        </div>
    );
};
