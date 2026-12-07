import { rateLimits } from "@/shared/db/schema";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { beforeEach, describe, expect, it } from "vitest";
import type { BankDb } from "@/entities/bank/queries";
import { recordAttempt, emptyProgress, type Attempt } from "@/entities/progress";
import * as schema from "@/shared/db/schema";
import { createSession, deleteSession, hashPassword, loadProgress, saveProgress, signIn, signUp, userForSession, verifyPassword } from "./server";

let db: BankDb;
beforeEach(async () => {
    const pg = drizzle(new PGlite(), { schema });
    await migrate(pg, { migrationsFolder: "drizzle" });
    db = pg as unknown as BankDb;
}, 60_000);

const student = { email: " Aigerim@Example.KG ", password: "correct horse", name: "Айгерим" };

describe("passwords", () => {
    it("hash with a salt and verify only the right password", async () => {
        const [a, b] = await Promise.all([hashPassword("secret-123"), hashPassword("secret-123")]);
        expect(a).not.toBe(b);
        expect(a).not.toContain("secret");
        expect(await verifyPassword("secret-123", a)).toBe(true);
        expect(await verifyPassword("secret-124", a)).toBe(false);
    });
});

describe("sign-up and sign-in", () => {
    it("registers a student with a normalised email", async () => {
        const result = await signUp(db, student);
        expect(result.user).toMatchObject({ email: "aigerim@example.kg", name: "Айгерим" });
    });

    it.each([
        [{ ...student, email: "not-an-email" }, "invalid-email"],
        [{ ...student, password: "short" }, "weak-password"],
        [{ ...student, name: "  " }, "invalid-name"],
    ])("rejects bad input %#", async (input, error) => {
        expect(await signUp(db, input)).toEqual({ error });
    });

    it("refuses a second account with the same email", async () => {
        await signUp(db, student);
        expect(await signUp(db, { ...student, email: "AIGERIM@example.kg" })).toEqual({ error: "email-taken" });
    });

    it("signs in with the right password only, with the same answer for an unknown email", async () => {
        await signUp(db, student);
        expect((await signIn(db, { email: "aigerim@example.kg", password: "correct horse" })).user?.name).toBe("Айгерим");
        expect(await signIn(db, { email: "aigerim@example.kg", password: "wrong" })).toMatchObject({ error: "wrong-credentials" });
        expect(await signIn(db, { email: "nobody@example.kg", password: "wrong" })).toMatchObject({ error: "wrong-credentials" });
    });

    it("locks this email from this IP after five wrong passwords, even for the right one", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 5; i++) expect((await signIn(db, { email: student.email, password: "nope" }, "1.1.1.1", now)).error).toBe("wrong-credentials");
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "1.1.1.1", now)).error).toBe("locked");
        const later = new Date(now.getTime() + 16 * 60 * 1000);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "1.1.1.1", later)).user).toBeTruthy();
    });

    it("does not let a stranger lock someone else out: the student's own IP still signs in", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 8; i++) await signIn(db, { email: student.email, password: "guess" + i }, "6.6.6.6", now);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "2.2.2.2", now)).user).toBeTruthy();
    });

    it("counts parallel guesses atomically: 20 at once cannot get past the limit", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        const results = await Promise.all(Array.from({ length: 20 }, (_, i) => signIn(db, { email: student.email, password: "par" + i }, "3.3.3.3", now)));
        expect(results.filter((r) => r.error === "wrong-credentials")).toHaveLength(5);
        expect(results.filter((r) => r.error === "locked")).toHaveLength(15);
    });

    it("limits guessing across many emails from one IP", async () => {
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 50; i++) await signIn(db, { email: `user${i}@example.kg`, password: "x" }, "4.4.4.4", now);
        expect((await signIn(db, { email: "other@example.kg", password: "x" }, "4.4.4.4", now)).error).toBe("locked");
        expect((await signIn(db, { email: "other@example.kg", password: "x" }, "5.5.5.5", now)).error).toBe("wrong-credentials");
    });

    it("limits one account across many IPs, but higher than per IP", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 30; i++) await signIn(db, { email: student.email, password: "x" + i }, `10.0.0.${i}`, now);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "10.0.1.1", now)).error).toBe("locked");
        const later = new Date(now.getTime() + 61 * 60 * 1000);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "10.0.1.1", later)).user).toBeTruthy();
    });

    it("keeps the account-wide limit off the student's usual IP", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "77.1.1.1", now)).user).toBeTruthy();
        for (let i = 0; i < 40; i++) await signIn(db, { email: student.email, password: "x" + i }, `10.0.0.${i}`, now);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "10.0.1.1", now)).error).toBe("locked");
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "77.1.1.1", now)).user).toBeTruthy();
        // After 30 days without signing in, the IP is no longer exempt.
        const later = new Date(now.getTime() + 31 * 24 * 60 * 60 * 1000);
        for (let i = 0; i < 31; i++) await signIn(db, { email: student.email, password: "y" + i }, `10.1.0.${i}`, later);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "77.1.1.1", later)).error).toBe("locked");
    });

    it("does not count attempts already blocked per email and IP toward the account", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 40; i++) await signIn(db, { email: student.email, password: "x" + i }, "6.6.6.6", now);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, "5.5.5.5", now)).user).toBeTruthy();
    });

    it("writes no rows for malformed emails or from a blocked IP, and prunes old ones", async () => {
        const now = new Date("2026-12-01T10:00:00Z");
        await signIn(db, { email: "not-an-email", password: "x" }, "9.9.9.9", now);
        expect(await db.select().from(rateLimits)).toHaveLength(0);
        for (let i = 0; i < 60; i++) await signIn(db, { email: `u${i}@example.kg`, password: "x" }, "9.9.9.9", now);
        // 50 allowed attempts write a per-email and a per-account row each; the 10 blocked ones write none.
        expect(await db.select().from(rateLimits)).toHaveLength(1 + 50 * 2);
        await signUp(db, student);
        await signIn(db, { email: student.email, password: "correct horse" }, "1.2.3.4", new Date(now.getTime() + 2 * 60 * 60 * 1000));
        expect((await db.select().from(rateLimits)).every((r) => r.key.startsWith("signup:") || r.key.includes("1.2.3.4") || r.key.startsWith("login-account:" + student.email.trim().toLowerCase()))).toBe(true);
    });

    it("limits sign-ups per IP, so emails cannot be checked in bulk", async () => {
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 10; i++) expect((await signUp(db, { ...student, email: `s${i}@example.kg` }, "7.7.7.7", now)).user).toBeTruthy();
        expect((await signUp(db, { ...student, email: "s99@example.kg" }, "7.7.7.7", now)).error).toBe("locked");
        expect((await signUp(db, { ...student, email: "s99@example.kg" }, "8.8.8.8", now)).user).toBeTruthy();
    });
});

describe("sessions", () => {
    it("find the user by the cookie token until it expires or is deleted", async () => {
        const { user } = await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        const { token } = await createSession(db, user!.id, now);
        expect((await userForSession(db, token, now))?.id).toBe(user!.id);
        expect(await userForSession(db, token + "x", now)).toBeNull();
        expect(await userForSession(db, token, new Date(now.getTime() + 31 * 24 * 3600 * 1000))).toBeNull();
        await deleteSession(db, token);
        expect(await userForSession(db, token, now)).toBeNull();
    });
});

describe("progress", () => {
    const attempt = (at: number, q: string, correct: boolean): Attempt => ({ questionId: q, skillId: "s", correct, confident: true, hintsUsed: 0, at });

    it("starts empty and merges what each device sends", async () => {
        const { user } = await signUp(db, student);
        expect(await loadProgress(db, user!.id)).toEqual(emptyProgress());
        const phone = [attempt(1, "q1", false)].reduce(recordAttempt, emptyProgress());
        const laptop = [attempt(2, "q2", true)].reduce(recordAttempt, emptyProgress());
        await saveProgress(db, user!.id, phone);
        const merged = await saveProgress(db, user!.id, laptop);
        expect(merged?.attempts.map((a) => a.questionId)).toEqual(["q1", "q2"]);
        expect(await loadProgress(db, user!.id)).toEqual(merged);
    });

    it("rejects malformed progress", async () => {
        const { user } = await signUp(db, student);
        expect(await saveProgress(db, user!.id, { version: 1, attempts: [{ evil: true }] })).toBeNull();
    });
});
