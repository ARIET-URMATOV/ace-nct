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

    it("locks the email for a while after five wrong passwords, even for the right one", async () => {
        await signUp(db, student);
        const now = new Date("2026-12-01T10:00:00Z");
        for (let i = 0; i < 4; i++) expect((await signIn(db, { email: student.email, password: "nope" }, now)).error).toBe("wrong-credentials");
        expect((await signIn(db, { email: student.email, password: "nope" }, now)).error).toBe("locked");
        expect((await signIn(db, { email: student.email, password: "correct horse" }, now)).error).toBe("locked");
        const later = new Date(now.getTime() + 16 * 60 * 1000);
        expect((await signIn(db, { email: student.email, password: "correct horse" }, later)).user).toBeTruthy();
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
