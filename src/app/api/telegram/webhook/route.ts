import { timingSafeEqual } from "node:crypto";
import { botConfigured, sendMessage } from "@/entities/telegram/api";
import { handleUpdate, type TelegramUpdate } from "@/entities/telegram/server";
import { json, readJson, withDb } from "../../account";

const secretMatches = (given: string | null) => {
    const expected = Buffer.from(process.env.TELEGRAM_WEBHOOK_SECRET ?? "");
    const actual = Buffer.from(given ?? "");
    return expected.length > 0 && actual.length === expected.length && timingSafeEqual(actual, expected);
};

/**
 * POST /api/telegram/webhook — updates from Telegram. Telegram sends the secret set with setWebhook
 * (scripts/telegram-setup.ts) in a header; anything else is refused.
 */
export const POST = async (request: Request) => {
    if (!botConfigured() || !secretMatches(request.headers.get("x-telegram-bot-api-secret-token"))) return json({ error: "forbidden" }, 403);
    const update = await readJson(request, 100_000);
    if (typeof update !== "object" || update === null) return json({ ok: true });
    return withDb(async (db) => {
        const reply = await handleUpdate(db, update as TelegramUpdate);
        if (reply) await sendMessage(reply.chatId, reply.text);
        // Telegram only needs a 200; anything else makes it retry the same update.
        return json({ ok: true });
    });
};
