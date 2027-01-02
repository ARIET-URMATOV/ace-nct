import { createHash, randomBytes } from "node:crypto";
import { and, eq, isNull, lt, or } from "drizzle-orm";
import { loadProgress } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import { telegramCodes, telegramLinks } from "@/shared/db/schema";
import { bishkekDay } from "@/shared/lib/bishkek";
import { reminderText } from "./model";

const CODE_MINUTES = 15;
const sha256 = (value: string) => createHash("sha256").update(value).digest("hex");
const toLocale = (value: string) => (value === "ky" ? "ky" : "ru");

/** A one-time code for the bot's start link; replaces any earlier code of the student. */
export const createLinkCode = async (db: BankDb, userId: string, locale: string, now = new Date()) => {
    const code = randomBytes(18).toString("base64url");
    await db.delete(telegramCodes).where(or(eq(telegramCodes.userId, userId), lt(telegramCodes.expiresAt, now)));
    await db.insert(telegramCodes).values({ codeHash: sha256(code), userId, locale: toLocale(locale), expiresAt: new Date(now.getTime() + CODE_MINUTES * 60_000) });
    return code;
};

export const isLinked = async (db: BankDb, userId: string) =>
    (await db.select({ userId: telegramLinks.userId }).from(telegramLinks).where(eq(telegramLinks.userId, userId))).length > 0;

export const unlink = (db: BankDb, userId: string) => db.delete(telegramLinks).where(eq(telegramLinks.userId, userId));

/** What the bot answers, per language. */
const replies = {
    ru: {
        linked: "Готово: напоминания включены. Каждый вечер, если вы ещё не занимались, я напомню. Выключить — команда /stop.",
        badCode: "Ссылка устарела или уже использована. Откройте страницу курса на acenct.com и нажмите «Включить напоминания» ещё раз.",
        hello: "Здравствуйте! Я напоминаю ученикам AceNCT позаниматься. Чтобы включить напоминания, войдите на acenct.com, откройте страницу курса и нажмите «Включить напоминания».",
        stopped: "Напоминания выключены. Включить снова можно на странице курса.",
        help: "Я умею только напоминать о занятиях. Выключить напоминания — /stop.",
    },
    ky: {
        linked: "Даяр: эскертүүлөр күйгүзүлдү. Ар кечте, эгер али машыкпасаңыз, эскертем. Өчүрүү — /stop буйругу.",
        badCode: "Шилтеменин мөөнөтү өттү же ал колдонулган. acenct.com сайтындагы курстун барагын ачып, «Эскертүүлөрдү күйгүзүү» баскычын кайра басыңыз.",
        hello: "Саламатсызбы! Мен AceNCT окуучуларына машыгууну эскертем. Эскертүүлөрдү күйгүзүү үчүн acenct.com сайтына кирип, курстун барагын ачып, «Эскертүүлөрдү күйгүзүү» баскычын басыңыз.",
        stopped: "Эскертүүлөр өчүрүлдү. Курстун барагында кайра күйгүзсөңүз болот.",
        help: "Мен машыгуу тууралуу эскертүүнү гана билем. Эскертүүлөрдү өчүрүү — /stop.",
    },
};

export interface TelegramUpdate {
    message?: { chat?: { id?: number | string }; text?: string; from?: { language_code?: string } };
}

/**
 * Handles one update from Telegram and returns the reply to send, if any.
 * "/start <code>" links the chat to the student who asked for the code; "/stop" unlinks it.
 */
export const handleUpdate = async (db: BankDb, update: TelegramUpdate, now = new Date()): Promise<{ chatId: string; text: string } | null> => {
    const chat = update.message?.chat?.id;
    const text = update.message?.text?.trim() ?? "";
    if (chat === undefined || chat === null) return null;
    const chatId = String(chat);
    const guess = update.message?.from?.language_code === "ky" ? "ky" : "ru";

    const start = /^\/start(?:@\w+)?(?:\s+([A-Za-z0-9_-]{1,64}))?$/.exec(text);
    if (start) {
        const code = start[1];
        if (!code) return { chatId, text: replies[guess].hello };
        const [row] = await db.delete(telegramCodes).where(eq(telegramCodes.codeHash, sha256(code))).returning();
        if (!row || row.expiresAt <= now) return { chatId, text: replies[guess].badCode };
        const locale = toLocale(row.locale);
        // One chat belongs to one student: linking it again moves it.
        await db.delete(telegramLinks).where(eq(telegramLinks.chatId, chatId));
        await db.insert(telegramLinks).values({ userId: row.userId, chatId, locale, linkedAt: now })
            .onConflictDoUpdate({ target: telegramLinks.userId, set: { chatId, locale, linkedAt: now, lastRemindedDay: null } });
        return { chatId, text: replies[locale].linked };
    }

    const [link] = await db.select({ locale: telegramLinks.locale }).from(telegramLinks).where(eq(telegramLinks.chatId, chatId));
    const locale = link ? toLocale(link.locale) : guess;
    if (/^\/stop(?:@\w+)?$/.test(text)) {
        await db.delete(telegramLinks).where(eq(telegramLinks.chatId, chatId));
        return { chatId, text: replies[locale].stopped };
    }
    return { chatId, text: replies[locale].help };
};

/**
 * Sends today's reminders. Each student is claimed for the day before the message goes out, so a
 * cron run that is retried, or two running at once, never send the same reminder twice.
 */
export const sendReminders = async (
    db: BankDb,
    send: (chatId: string, text: string) => Promise<"sent" | "blocked" | "failed">,
    now = new Date(),
) => {
    const today = bishkekDay(now.getTime());
    const links = await db.select().from(telegramLinks)
        .where(or(isNull(telegramLinks.lastRemindedDay), lt(telegramLinks.lastRemindedDay, today)));
    let sent = 0;
    let failed = 0;
    for (const link of links) {
        // Claimed before the work: a retried or parallel run skips this student, whatever happens below.
        const claimed = await db.update(telegramLinks).set({ lastRemindedDay: today })
            .where(and(eq(telegramLinks.userId, link.userId), or(isNull(telegramLinks.lastRemindedDay), lt(telegramLinks.lastRemindedDay, today))))
            .returning({ userId: telegramLinks.userId });
        if (claimed.length === 0) continue;
        // One student's bad data or a network error must not stop everyone else's reminder.
        try {
            const text = reminderText(await loadProgress(db, link.userId), now.getTime(), toLocale(link.locale));
            if (!text) continue;
            const result = await send(link.chatId, text);
            if (result === "sent") sent++;
            // The student blocked the bot: stop writing to them.
            if (result === "blocked") await unlink(db, link.userId);
        } catch (error) {
            failed++;
            console.error(`reminder for ${link.userId} failed`, error);
        }
    }
    return { checked: links.length, sent, failed };
};
