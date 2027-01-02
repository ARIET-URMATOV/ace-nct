/**
 * Points the Telegram bot at the site, once after creating the bot (or when the domain changes):
 *
 *   bun scripts/telegram-setup.ts https://acenct.com
 *
 * Reads TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET from .env.local (the same values as in Vercel).
 */
const site = process.argv[2];
const token = process.env.TELEGRAM_BOT_TOKEN;
const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
if (!site || !token || !secret) {
    console.error("Usage: bun scripts/telegram-setup.ts https://your-site — with TELEGRAM_BOT_TOKEN and TELEGRAM_WEBHOOK_SECRET in .env.local");
    process.exit(1);
}

const call = async (method: string, body: unknown) => {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
    });
    const data = (await res.json()) as { ok: boolean; description?: string };
    console.log(`${method}: ${data.ok ? "ok" : data.description}`);
    if (!data.ok) process.exit(1);
};

await call("setWebhook", { url: `${site.replace(/\/$/, "")}/api/telegram/webhook`, secret_token: secret, allowed_updates: ["message"], drop_pending_updates: true });
await call("setMyCommands", { commands: [{ command: "stop", description: "Выключить напоминания" }] });
await call("setMyDescription", { description: "Напоминания AceNCT: каждый вечер, если вы ещё не занимались. Включаются на сайте, на странице курса." });
export {};
