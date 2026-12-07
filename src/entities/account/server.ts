import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { emptyProgress, mergeProgress, parseProgress, type ProgressState } from "@/entities/progress";
import type { BankDb } from "@/entities/bank/queries";
import { loginAttempts, progress, sessions, users } from "@/shared/db/schema";

/**
 * Accounts on the server: sign-up, sign-in, sessions and saved progress.
 * Every function takes the database, so tests run against an in-memory Postgres.
 */

export const SESSION_DAYS = 30;
const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

/* ───────────── Passwords: scrypt with a random salt ───────────── */

const SCRYPT = { N: 16384, r: 8, p: 1, keylen: 64 };

const scrypt = (password: string, salt: Buffer, params = SCRYPT) =>
    new Promise<Buffer>((resolve, reject) =>
        scryptCallback(password.normalize("NFKC"), salt, params.keylen, { N: params.N, r: params.r, p: params.p, maxmem: 64 * 1024 * 1024 }, (err, key) => (err ? reject(err) : resolve(key))));

export const hashPassword = async (password: string) => {
    const salt = randomBytes(16);
    const key = await scrypt(password, salt);
    return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${key.toString("base64")}`;
};

export const verifyPassword = async (password: string, stored: string) => {
    const [kind, N, r, p, salt, hash] = stored.split("$");
    if (kind !== "scrypt") return false;
    const expected = Buffer.from(hash, "base64");
    const key = await scrypt(password, Buffer.from(salt, "base64"), { N: Number(N), r: Number(r), p: Number(p), keylen: expected.length });
    return key.length === expected.length && timingSafeEqual(key, expected);
};

/** A hash that never matches: compared against when the email is unknown, so timing does not reveal it. */
let dummyHash: Promise<string> | null = null;

/* ───────────── Input ───────────── */

export type AccountError = "invalid-email" | "weak-password" | "invalid-name" | "email-taken" | "wrong-credentials" | "locked";

const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;

export const normaliseEmail = (email: unknown) => (typeof email === "string" ? email.trim().toLowerCase() : "");

export const validateSignUp = (input: { email?: unknown; password?: unknown; name?: unknown }): AccountError | null => {
    const email = normaliseEmail(input.email);
    if (!EMAIL.test(email) || email.length > 254) return "invalid-email";
    if (typeof input.password !== "string" || input.password.length < 8 || input.password.length > 200) return "weak-password";
    if (typeof input.name !== "string" || input.name.trim().length < 1 || input.name.trim().length > 60) return "invalid-name";
    return null;
};

/* ───────────── Sessions ───────────── */

const sha256 = (token: string) => createHash("sha256").update(token).digest("hex");

/** A new session; the returned token goes into the cookie, only its hash is stored. */
export const createSession = async (db: BankDb, userId: string, now = new Date()) => {
    const token = randomBytes(32).toString("base64url");
    const expiresAt = new Date(now.getTime() + SESSION_DAYS * 24 * 60 * 60 * 1000);
    await db.insert(sessions).values({ id: sha256(token), userId, createdAt: now, expiresAt });
    return { token, expiresAt };
};

export interface AccountUser {
    id: string;
    email: string;
    name: string;
}

export const userForSession = async (db: BankDb, token: string | undefined, now = new Date()): Promise<AccountUser | null> => {
    if (!token || token.length > 100) return null;
    const [row] = await db.select({ id: users.id, email: users.email, name: users.name })
        .from(sessions).innerJoin(users, eq(sessions.userId, users.id))
        .where(and(eq(sessions.id, sha256(token)), gt(sessions.expiresAt, now)));
    return row ?? null;
};

export const deleteSession = async (db: BankDb, token: string | undefined) => {
    if (token) await db.delete(sessions).where(eq(sessions.id, sha256(token)));
};

/** Expired sessions are removed now and then, on sign-in. */
const pruneSessions = (db: BankDb, now: Date) => db.delete(sessions).where(lt(sessions.expiresAt, now));

/* ───────────── Sign-up and sign-in ───────────── */

export const signUp = async (db: BankDb, input: { email?: unknown; password?: unknown; name?: unknown }, now = new Date()) => {
    const error = validateSignUp(input);
    if (error) return { error } as const;
    const email = normaliseEmail(input.email);
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email));
    if (existing) return { error: "email-taken" } as const;
    const user = { id: randomUUID(), email, name: (input.name as string).trim(), passwordHash: await hashPassword(input.password as string), createdAt: now };
    try {
        await db.insert(users).values(user);
    } catch {
        // Two sign-ups with the same email at once: the unique index stops the second.
        return { error: "email-taken" } as const;
    }
    return { user: { id: user.id, email, name: user.name } } as const;
};

export const signIn = async (db: BankDb, input: { email?: unknown; password?: unknown }, now = new Date()) => {
    const email = normaliseEmail(input.email);
    const password = typeof input.password === "string" ? input.password : "";
    if (!email || !password || password.length > 200) return { error: "wrong-credentials" } as const;

    const [attempts] = await db.select().from(loginAttempts).where(eq(loginAttempts.email, email));
    if (attempts?.lockedUntil && attempts.lockedUntil > now) return { error: "locked", until: attempts.lockedUntil } as const;

    const [user] = await db.select().from(users).where(eq(users.email, email));
    dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
    const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyHash)) && Boolean(user);

    if (!ok) {
        const failures = (attempts && (!attempts.lockedUntil || attempts.lockedUntil <= now) ? attempts.failures : 0) + 1;
        const lockedUntil = failures >= MAX_FAILURES ? new Date(now.getTime() + LOCK_MINUTES * 60 * 1000) : null;
        await db.insert(loginAttempts).values({ email, failures: lockedUntil ? 0 : failures, lockedUntil, updatedAt: now })
            .onConflictDoUpdate({ target: loginAttempts.email, set: { failures: lockedUntil ? 0 : failures, lockedUntil, updatedAt: now } });
        return { error: lockedUntil ? "locked" : "wrong-credentials", until: lockedUntil ?? undefined } as const;
    }
    if (attempts) await db.delete(loginAttempts).where(eq(loginAttempts.email, email));
    await pruneSessions(db, now);
    return { user: { id: user!.id, email: user!.email, name: user!.name } } as const;
};

/* ───────────── Progress ───────────── */

export const loadProgress = async (db: BankDb, userId: string): Promise<ProgressState> => {
    const [row] = await db.select({ data: progress.data }).from(progress).where(eq(progress.userId, userId));
    return (row && parseProgress(row.data)) || emptyProgress();
};

/** Merges what the browser sends into what is stored and returns the result. */
export const saveProgress = async (db: BankDb, userId: string, sent: unknown, now = new Date()) => {
    const incoming = parseProgress(sent);
    if (!incoming) return null;
    const merged = mergeProgress(await loadProgress(db, userId), incoming);
    await db.insert(progress).values({ userId, data: merged, updatedAt: now })
        .onConflictDoUpdate({ target: progress.userId, set: { data: merged, updatedAt: now } });
    return merged;
};
