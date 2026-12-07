import { cookies } from "next/headers";
import { getDb, hasDb } from "@/shared/db/client";
import { SESSION_DAYS, userForSession } from "@/entities/account/server";
import type { BankDb } from "@/entities/bank/queries";

/** Shared pieces of the account routes: the session cookie, origin checks, JSON answers. */

export const COOKIE = "ace_session";
const NO_STORE = { "Cache-Control": "no-store" };

export const json = (data: unknown, status = 200) => Response.json(data, { status, headers: NO_STORE });

export const setSessionCookie = async (token: string, expiresAt: Date) => {
    (await cookies()).set(COOKIE, token, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/",
        expires: expiresAt,
        maxAge: SESSION_DAYS * 24 * 60 * 60,
    });
};

export const clearSessionCookie = async () => (await cookies()).delete(COOKIE);

export const sessionToken = async () => (await cookies()).get(COOKIE)?.value;

/**
 * Requests that change something must come from this site: the Origin header must match the host.
 * Together with SameSite=Lax cookies this blocks cross-site request forgery.
 */
export const sameOrigin = (request: Request) => {
    const origin = request.headers.get("origin");
    const host = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
    if (!origin || !host) return false;
    try {
        return new URL(origin).host === host;
    } catch {
        return false;
    }
};

/**
 * The client's IP for rate limits. On Vercel, x-real-ip and x-forwarded-for are set by the
 * platform (an incoming x-forwarded-for is overwritten), so they cannot be forged by the client.
 */
export const clientIp = (request: Request) =>
    request.headers.get("x-real-ip") ?? request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";

/** The request body as JSON, refusing anything larger than `limit` bytes. */
export const readJson = async (request: Request, limit = 4_000_000): Promise<unknown> => {
    const length = Number(request.headers.get("content-length") ?? 0);
    if (length > limit) return undefined;
    const text = await request.text();
    if (text.length > limit) return undefined;
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
};

/** Runs a handler with the database, or answers 503 when accounts are not set up. */
export const withDb = async (handler: (db: BankDb) => Promise<Response>) => {
    if (!hasDb()) return json({ error: "unavailable" }, 503);
    try {
        return await handler(await getDb());
    } catch (error) {
        console.error(error);
        return json({ error: "server" }, 500);
    }
};

export const currentUser = async (db: BankDb) => userForSession(db, await sessionToken());
