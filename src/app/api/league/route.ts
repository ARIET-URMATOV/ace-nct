import { getLeague, joinLeague, leaveLeague } from "@/entities/league/server";
import { currentUser, json, readJson, sameOrigin, withDb } from "../account";

/**
 * GET /api/league — this week's table; `member` tells whether the student takes part.
 * Only for signed-in students: the table shows names, and they are not for anyone on the internet.
 */
export const GET = () => withDb(async (db) => {
    const user = await currentUser(db);
    if (!user) return json({ error: "unauthorized" }, 401);
    return json(await getLeague(db, user.id));
});

/** POST /api/league {join: boolean} — joins or leaves the league. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const body = await readJson(request, 1_000) as { join?: unknown } | undefined;
    if (typeof body?.join !== "boolean") return json({ error: "bad-request" }, 400);
    const join = body.join;
    return withDb(async (db) => {
        const user = await currentUser(db);
        if (!user) return json({ error: "unauthorized" }, 401);
        if (join) await joinLeague(db, user.id);
        else await leaveLeague(db, user.id);
        return json(await getLeague(db, user.id));
    });
};
