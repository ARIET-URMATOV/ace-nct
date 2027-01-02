import { createHash, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { emptyProgress, mergeProgress, parseProgress, type ProgressState } from "@/entities/progress";
import type { BankDb } from "@/entities/bank/queries";
import { knownIps, progress, rateLimits, sessions, users } from "@/shared/db/schema";

/**
 * Accounts on the server: sign-up, sign-in, sessions and saved progress.
 * Every function takes the database, so tests run against an in-memory Postgres.
 */

export const SESSION_DAYS = 30;

/**
 * Limits per window. Sign-in is counted per email *and* IP, so a stranger who types wrong
 * passwords for someone's email only blocks themselves; a looser per-IP limit stops guessing
 * across many emails. Sign-up is limited per IP, so emails cannot be checked in bulk.
 */
export const LIMITS = {
    login: { hits: 5, minutes: 15 },
    loginIp: { hits: 50, minutes: 15 },
    /** Across all IPs, against guessing one password from many addresses; high, so a stranger cannot easily lock a student out. */
    loginAccount: { hits: 30, minutes: 60 },
    signup: { hits: 10, minutes: 60 },
    /** Answer statistics, counted in answers, not requests: per IP, and per IP for one task type. */
    answers: { hits: 300, minutes: 10 },
    answersPerType: { hits: 40, minutes: 60 },
    /** Creating and accepting duels, per IP. */
    duels: { hits: 30, minutes: 60 },
};

const KNOWN_IP_DAYS = 30;

const LONGEST_WINDOW = Math.max(...Object.values(LIMITS).map((l) => l.minutes));

/**
 * Counts one more hit for `key` atomically and tells whether it is over the limit.
 * The window restarts when the previous one has passed. `weight` counts several hits at once.
 */
export const hit = async (db: BankDb, key: string, limit: { hits: number; minutes: number }, now = new Date(), weight = 1) => {
    const windowEdge = new Date(now.getTime() - limit.minutes * 60 * 1000);
    const [row] = await db.insert(rateLimits).values({ key, hits: weight, windowStart: now })
        .onConflictDoUpdate({
            target: rateLimits.key,
            set: {
                hits: sql`case when ${rateLimits.windowStart} <= ${windowEdge} then ${weight} else ${rateLimits.hits} + ${weight} end`,
                windowStart: sql`case when ${rateLimits.windowStart} <= ${windowEdge} then ${now} else ${rateLimits.windowStart} end`,
            },
        })
        .returning({ hits: rateLimits.hits, windowStart: rateLimits.windowStart });
    const until = new Date(new Date(row.windowStart).getTime() + limit.minutes * 60 * 1000);
    return { blocked: row.hits > limit.hits, until };
};

const forget = (db: BankDb, key: string) => db.delete(rateLimits).where(eq(rateLimits.key, key));

/** Counters whose window has passed are removed now and then, on sign-in, so the table stays small. */
const pruneLimits = (db: BankDb, now: Date) =>
    db.delete(rateLimits).where(lt(rateLimits.windowStart, new Date(now.getTime() - LONGEST_WINDOW * 60 * 1000)));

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

export const signUp = async (db: BankDb, input: { email?: unknown; password?: unknown; name?: unknown }, ip = "unknown", now = new Date()) => {
    const error = validateSignUp(input);
    if (error) return { error } as const;
    const limited = await hit(db, `signup:${ip}`, LIMITS.signup, now);
    if (limited.blocked) return { error: "locked", until: limited.until } as const;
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

export const signIn = async (db: BankDb, input: { email?: unknown; password?: unknown }, ip = "unknown", now = new Date()) => {
    const email = normaliseEmail(input.email);
    const password = typeof input.password === "string" ? input.password : "";
    if (!EMAIL.test(email) || email.length > 254 || !password || password.length > 200) return { error: "wrong-credentials" } as const;

    // Every attempt is counted before the password is checked, so parallel guesses cannot exceed the limit.
    // The IP is checked first: a blocked IP writes no rows for new emails.
    const perIp = await hit(db, `login-ip:${ip}`, LIMITS.loginIp, now);
    if (perIp.blocked) return { error: "locked", until: perIp.until } as const;
    const key = `login:${email}|${ip}`;
    const perEmail = await hit(db, key, LIMITS.login, now);
    if (perEmail.blocked) return { error: "locked", until: perEmail.until } as const;

    // The account-wide limit skips IPs the student signed in from in the last 30 days; those still
    // have the per-email+IP and per-IP limits above. An unknown IP never gets the exemption.
    const [user] = await db.select().from(users).where(eq(users.email, email));
    const known = Boolean(user) && ip !== "unknown" && (await db.select({ u: knownIps.userId }).from(knownIps)
        .where(and(eq(knownIps.userId, user.id), eq(knownIps.ipHash, sha256(ip)), gt(knownIps.lastSeen, new Date(now.getTime() - KNOWN_IP_DAYS * 24 * 60 * 60 * 1000))))).length > 0;
    if (!known) {
        const perAccount = await hit(db, `login-account:${email}`, LIMITS.loginAccount, now);
        if (perAccount.blocked) return { error: "locked", until: perAccount.until } as const;
    }

    dummyHash ??= hashPassword(randomBytes(16).toString("hex"));
    const ok = await verifyPassword(password, user?.passwordHash ?? (await dummyHash)) && Boolean(user);
    if (!ok) return { error: "wrong-credentials" } as const;

    await forget(db, key);
    await Promise.all([
        pruneSessions(db, now),
        pruneLimits(db, now),
        db.insert(knownIps).values({ userId: user!.id, ipHash: sha256(ip), lastSeen: now })
            .onConflictDoUpdate({ target: [knownIps.userId, knownIps.ipHash], set: { lastSeen: now } }),
    ]);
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
