import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import { saveProgress } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";
import * as schema from "@/shared/db/schema";
import { createLinkCode, handleUpdate, isLinked, sendReminders } from "./server";

let db: BankDb;
beforeEach(async () => {
    const pg = drizzle(new PGlite(), { schema });
    await migrate(pg, { migrationsFolder: "drizzle" });
    db = pg as unknown as BankDb;
}, 60_000);

// Saturday 2027-01-02, 19:30 in Bishkek.
const now = new Date(Date.UTC(2027, 0, 2, 13, 30));
const DAY = 86_400_000;
const student = async (id: string) => {
    await db.insert(schema.users).values({ id, email: `${id}@test.kg`, name: id, passwordHash: "x", createdAt: now });
    return id;
};
const message = (chat: number, text: string) => ({ message: { chat: { id: chat }, text } });
const practisedYesterday = (id: string) => saveProgress(db, id, {
    version: 1,
    reviews: {},
    attempts: [{ questionId: "q", skillId: "s", correct: true, confident: true, hintsUsed: 0, at: now.getTime() - DAY }],
}, now);

describe("linking", () => {
    it("links the chat with a one-time code, in the site's language", async () => {
        const a = await student("a");
        const code = await createLinkCode(db, a, "ky", now);
        expect((await handleUpdate(db, message(111, `/start ${code}`), now))?.text).toContain("Даяр");
        expect(await isLinked(db, a)).toBe(true);
        // The code works once.
        // A used code no longer says which language the student chose.
        expect((await handleUpdate(db, message(222, `/start ${code}`), now))?.text).toContain("уже использована");
    });

    it("refuses an expired code and explains a bare /start", async () => {
        const a = await student("a");
        const code = await createLinkCode(db, a, "ru", now);
        expect((await handleUpdate(db, message(111, `/start ${code}`), new Date(now.getTime() + 16 * 60_000)))?.text).toContain("устарела");
        expect((await handleUpdate(db, message(111, "/start"), now))?.text).toContain("Здравствуйте");
        expect(await isLinked(db, a)).toBe(false);
    });

    it("keeps only the latest code of a student", async () => {
        const a = await student("a");
        const first = await createLinkCode(db, a, "ru", now);
        await createLinkCode(db, a, "ru", now);
        expect((await handleUpdate(db, message(111, `/start ${first}`), now))?.text).toContain("устарела");
    });

    it("moves a chat to the student who links it last, and /stop unlinks", async () => {
        const a = await student("a");
        const b = await student("b");
        await handleUpdate(db, message(111, `/start ${await createLinkCode(db, a, "ru", now)}`), now);
        await handleUpdate(db, message(111, `/start ${await createLinkCode(db, b, "ru", now)}`), now);
        expect([await isLinked(db, a), await isLinked(db, b)]).toEqual([false, true]);
        expect((await handleUpdate(db, message(111, "/stop"), now))?.text).toContain("выключены");
        expect(await isLinked(db, b)).toBe(false);
    });

    it("ignores updates without a chat", async () => {
        expect(await handleUpdate(db, {}, now)).toBeNull();
    });
});

describe("sendReminders", () => {
    it("reminds once a day, only those who have not practised today", async () => {
        const a = await student("a");
        const b = await student("b");
        await practisedYesterday(a);
        await saveProgress(db, b, { version: 1, reviews: {}, attempts: [{ questionId: "q", skillId: "s", correct: true, confident: true, hintsUsed: 0, at: now.getTime() - 60_000 }] }, now);
        await handleUpdate(db, message(111, `/start ${await createLinkCode(db, a, "ru", now)}`), now);
        await handleUpdate(db, message(222, `/start ${await createLinkCode(db, b, "ru", now)}`), now);

        const outbox: [string, string][] = [];
        const send = async (chatId: string, text: string) => { outbox.push([chatId, text]); return "sent" as const; };
        await Promise.all([sendReminders(db, send, now), sendReminders(db, send, now)]);
        expect(outbox.map(([chat]) => chat)).toEqual(["111"]);
        expect(outbox[0][1]).toContain("1 день подряд");

        await sendReminders(db, send, new Date(now.getTime() + 60_000));
        expect(outbox).toHaveLength(1);
        // The next evening neither has practised that day, so both are reminded.
        await sendReminders(db, send, new Date(now.getTime() + DAY));
        expect(outbox.slice(1).map(([chat]) => chat).sort()).toEqual(["111", "222"]);
    });

    it("keeps going when one student's reminder fails", async () => {
        const a = await student("a");
        const b = await student("b");
        for (const [id, chat] of [[a, 111], [b, 222]] as const) {
            await practisedYesterday(id);
            await handleUpdate(db, message(chat, `/start ${await createLinkCode(db, id, "ru", now)}`), now);
        }
        const outbox: string[] = [];
        const result = await sendReminders(db, async (chatId) => {
            if (chatId === "111") throw new Error("network");
            outbox.push(chatId);
            return "sent";
        }, now);
        expect(outbox).toEqual(["222"]);
        expect(result).toMatchObject({ sent: 1, failed: 1 });
    });

    it("unlinks a student who blocked the bot", async () => {
        const a = await student("a");
        await practisedYesterday(a);
        await handleUpdate(db, message(111, `/start ${await createLinkCode(db, a, "ru", now)}`), now);
        await sendReminders(db, async () => "blocked", now);
        expect(await isLinked(db, a)).toBe(false);
    });
});
