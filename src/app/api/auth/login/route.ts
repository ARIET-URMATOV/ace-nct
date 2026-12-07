import { createSession, signIn } from "@/entities/account/server";
import { clientIp, json, readJson, sameOrigin, setSessionCookie, withDb } from "../../account";

/** POST /api/auth/login {email, password} — signs in; 429 while the email is locked. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const body = (await readJson(request, 10_000)) as Record<string, unknown> | undefined;
    if (!body || typeof body !== "object") return json({ error: "bad-request" }, 400);
    return withDb(async (db) => {
        const result = await signIn(db, body, clientIp(request));
        if (result.error) {
            const until = "until" in result && result.until ? result.until.toISOString() : undefined;
            return json({ error: result.error, until }, result.error === "locked" ? 429 : 401);
        }
        const { token, expiresAt } = await createSession(db, result.user.id);
        await setSessionCookie(token, expiresAt);
        return json({ user: result.user });
    });
};
