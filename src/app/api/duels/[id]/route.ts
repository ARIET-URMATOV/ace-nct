import { finishDuel, getDuel, joinDuel, startDuel, type DuelError } from "@/features/duel/server";
import { clientIp, json, readJson, sameOrigin, withDb } from "../../account";

type Props = { params: Promise<{ id: string }> };

const status: Record<DuelError, number> = { "bad-request": 400, "not-found": 404, full: 409, expired: 410, forbidden: 403, locked: 429 };
const answer = <T extends object>(result: T | { error: DuelError }) =>
    "error" in result ? json(result, status[result.error as DuelError]) : json(result);

/** GET /api/duels/<id> — the duel; the player's token goes in the X-Duel-Token header, never in the URL. */
export const GET = async (request: Request, { params }: Props) => {
    const { id } = await params;
    return withDb(async (db) => {
        const view = await getDuel(db, id, request.headers.get("x-duel-token"));
        return view ? json(view) : json({ error: "not-found" }, 404);
    });
};

/** POST /api/duels/<id> {action: "join", name} | {action: "start", token} | {action: "finish", token, answers}. */
export const POST = async (request: Request, { params }: Props) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const { id } = await params;
    const body = await readJson(request, 20_000) as { action?: unknown; name?: unknown; token?: unknown; answers?: unknown } | undefined;
    if (typeof body !== "object" || body === null) return json({ error: "bad-request" }, 400);
    return withDb(async (db) => {
        switch (body.action) {
            case "join": return answer(await joinDuel(db, id, body, clientIp(request)));
            case "start": return answer(await startDuel(db, id, body.token));
            case "finish": return answer(await finishDuel(db, id, body.token, body.answers));
            default: return json({ error: "bad-request" }, 400);
        }
    });
};
