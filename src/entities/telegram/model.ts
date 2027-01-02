import { getDueReviews } from "@/entities/progress/model/engine";
import type { ProgressState } from "@/entities/progress/model/types";
import { bishkekDay } from "@/shared/lib/bishkek";
import { plural } from "@/shared/lib/plural";

/** A student who has not practised for this many days gets no more reminders until they come back. */
export const QUIET_AFTER_DAYS = 14;

const SITE = "https://acenct.com";

/** Consecutive Bishkek days with practice, counting back from yesterday. */
const streakUntilYesterday = (days: Set<number>, today: number) => {
    let n = 0;
    while (days.has(today - 1 - n)) n++;
    return n;
};

/**
 * The evening reminder for a student, or null when none is due: they practised today already, or
 * have not practised for two weeks (a reminder every evening would only be noise by then).
 */
export const reminderText = (progress: ProgressState, now: number, locale: "ru" | "ky"): string | null => {
    const today = bishkekDay(now);
    const days = new Set(progress.attempts.map((a) => bishkekDay(a.at)));
    if (days.has(today)) return null;
    const last = Math.max(-Infinity, ...days);
    if (today - last > QUIET_AFTER_DAYS) return null;

    const streak = streakUntilYesterday(days, today);
    const due = getDueReviews(progress, now).length;
    if (locale === "ky") {
        return [
            "Бүгүн сиз али машыккан жоксуз.",
            streak > 0 ? `${streak} күндүк катарыңызды сактоо үчүн жок дегенде бир маселе чыгарыңыз.` : "Бир маселе менен баштаңыз — беш мүнөт жетиштүү.",
            due > 0 ? `Каталар дептеринде ${due} маселе кайталоону күтүп турат.` : "",
            `${SITE}/subjects/math`,
        ].filter(Boolean).join("\n");
    }
    return [
        "Сегодня вы ещё не занимались.",
        streak > 0
            ? `Решите хотя бы одну задачу, чтобы сохранить серию: ${streak} ${plural(streak, ["день", "дня", "дней"])} подряд.`
            : "Начните с одной задачи — хватит пяти минут.",
        due > 0 ? `В тетради ошибок ${due} ${plural(due, ["задача ждёт", "задачи ждут", "задач ждут"])} повторения.` : "",
        `${SITE}/subjects/math`,
    ].filter(Boolean).join("\n");
};
