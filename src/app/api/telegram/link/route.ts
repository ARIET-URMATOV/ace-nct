import { getLocale } from "next-intl/server";
import { botConfigured, botLink } from "@/entities/telegram/api";
import { createLinkCode, isLinked, unlink } from "@/entities/telegram/server";
import { currentUser, json, sameOrigin, withDb } from "../../account";

/** GET /api/telegram/link — whether reminders are offered at all, and whether the student has them on. */
export const GET = () => {
    if (!botConfigured()) return json({ available: false, linked: false });
    return withDb(async (db) => {
        const user = await currentUser(db);
        if (!user) return json({ error: "unauthorized" }, 401);
        return json({ available: true, linked: await isLinked(db, user.id) });
    });
};

/** POST /api/telegram/link — a fresh one-time link to the bot, which turns reminders on when opened. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    if (!botConfigured()) return json({ error: "unavailable" }, 503);
    return withDb(async (db) => {
        const user = await currentUser(db);
        if (!user) return json({ error: "unauthorized" }, 401);
        return json({ url: botLink(await createLinkCode(db, user.id, await getLocale())) });
    });
};

/** DELETE /api/telegram/link — turns reminders off. */
export const DELETE = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    return withDb(async (db) => {
        const user = await currentUser(db);
        if (!user) return json({ error: "unauthorized" }, 401);
        await unlink(db, user.id);
        return json({ linked: false });
    });
};
