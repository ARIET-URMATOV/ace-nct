import { createDuel } from "@/features/duel/server";
import { clientIp, json, readJson, sameOrigin, withDb } from "../account";

/** POST /api/duels {format, name} — creates a duel; answers {id, token, slot}. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const body = await readJson(request, 2_000);
    if (typeof body !== "object" || body === null) return json({ error: "bad-request" }, 400);
    return withDb(async (db) => {
        const result = await createDuel(db, body, clientIp(request));
        if ("error" in result) return json(result, result.error === "locked" ? 429 : 400);
        return json(result);
    });
};
