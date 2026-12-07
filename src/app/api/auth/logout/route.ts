import { deleteSession } from "@/entities/account/server";
import { clearSessionCookie, json, sameOrigin, sessionToken, withDb } from "../../account";

/** POST /api/auth/logout — ends this session. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    return withDb(async (db) => {
        await deleteSession(db, await sessionToken());
        await clearSessionCookie();
        return json({ ok: true });
    });
};
