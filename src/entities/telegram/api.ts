/**
 * The Telegram Bot API, as much as reminders need. Configured by environment variables:
 *   TELEGRAM_BOT_TOKEN     — from @BotFather
 *   TELEGRAM_BOT_USERNAME  — the bot's username without "@", for t.me links
 *   TELEGRAM_WEBHOOK_SECRET — any random string; Telegram sends it back with every update
 * Without them the site simply does not offer reminders.
 */

export const botConfigured = () =>
    Boolean(process.env.TELEGRAM_BOT_TOKEN && process.env.TELEGRAM_BOT_USERNAME && process.env.TELEGRAM_WEBHOOK_SECRET);

export const botLink = (code: string) => `https://t.me/${process.env.TELEGRAM_BOT_USERNAME}?start=${code}`;

export type SendResult = "sent" | "blocked" | "failed";

/** Sends a plain-text message. "blocked" means the student blocked the bot or deleted the chat. */
export const sendMessage = async (chatId: string, text: string): Promise<SendResult> => {
    try {
        const res = await fetch(`https://api.telegram.org/bot${process.env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ chat_id: chatId, text, link_preview_options: { is_disabled: true } }),
        });
        if (res.ok) return "sent";
        return res.status === 403 ? "blocked" : "failed";
    } catch {
        return "failed";
    }
};
