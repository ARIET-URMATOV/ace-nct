import { loadProgress, saveProgress } from "@/entities/account/server";
import { updateLeague } from "@/entities/league/server";
import { currentUser, json, readJson, sameOrigin, withDb } from "../account";

/** GET /api/progress — the signed-in student's saved progress. */
export const GET = () => withDb(async (db) => {
    const user = await currentUser(db);
    if (!user) return json({ error: "unauthorized" }, 401);
    return json({ progress: await loadProgress(db, user.id) });
});

/** PUT /api/progress — merges the browser's progress into the saved one and returns the result. */
export const PUT = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const body = await readJson(request);
    if (body === undefined) return json({ error: "bad-request" }, 400);
    return withDb(async (db) => {
        const user = await currentUser(db);
        if (!user) return json({ error: "unauthorized" }, 401);
        const merged = await saveProgress(db, user.id, body);
        if (!merged) return json({ error: "bad-request" }, 400);
        await updateLeague(db, user.id, merged);
        return json({ progress: merged });
    });
};
