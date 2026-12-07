import { createSession, signUp } from "@/entities/account/server";
import { clientIp, json, readJson, sameOrigin, setSessionCookie, withDb } from "../../account";

/** POST /api/auth/signup {email, password, name} — creates an account and signs in. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const body = (await readJson(request, 10_000)) as Record<string, unknown> | undefined;
    if (!body || typeof body !== "object") return json({ error: "bad-request" }, 400);
    return withDb(async (db) => {
        const result = await signUp(db, body, clientIp(request));
        if (result.error) return json({ error: result.error }, result.error === "email-taken" ? 409 : result.error === "locked" ? 429 : 400);
        const { token, expiresAt } = await createSession(db, result.user.id);
        await setSessionCookie(token, expiresAt);
        return json({ user: result.user }, 201);
    });
};
