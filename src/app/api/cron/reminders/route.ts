import { timingSafeEqual } from "node:crypto";
import { botConfigured, sendMessage } from "@/entities/telegram/api";
import { sendReminders } from "@/entities/telegram/server";
import { json, withDb } from "../../account";

// Reminders can take a while with many students; Vercel's default limit is enough for hundreds.
export const maxDuration = 60;

const authorised = (header: string | null) => {
    const expected = Buffer.from(`Bearer ${process.env.CRON_SECRET ?? ""}`);
    const actual = Buffer.from(header ?? "");
    return Boolean(process.env.CRON_SECRET) && actual.length === expected.length && timingSafeEqual(actual, expected);
};

/** GET /api/cron/reminders — run by Vercel Cron every evening (vercel.json); Vercel sends CRON_SECRET. */
export const GET = async (request: Request) => {
    if (!authorised(request.headers.get("authorization"))) return json({ error: "unauthorized" }, 401);
    if (!botConfigured()) return json({ skipped: "bot not configured" });
    return withDb(async (db) => json(await sendReminders(db, sendMessage)));
};
