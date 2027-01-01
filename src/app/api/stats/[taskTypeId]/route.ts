import { getTaskType } from "@/entities/content";
import { getTaskStats, MIN_ATTEMPTS } from "@/entities/stats/server";
import { getDb, hasDb } from "@/shared/db/client";

/** Read on request; the CDN keeps each answer for ten minutes, so page views do not reach the database. */
export const dynamic = "force-dynamic";
const CACHE = "public, s-maxage=600, stale-while-revalidate=3600";

type Context = { params: Promise<{ taskTypeId: string }> };

/** GET /api/stats/oge21-river — `{ attempts, correct }`, or `{ attempts }` alone while there are too few to show a share. */
export const GET = async (_request: Request, { params }: Context) => {
    const { taskTypeId } = await params;
    if (!getTaskType(taskTypeId)) return Response.json({ error: "not-found" }, { status: 404 });
    if (!hasDb()) return Response.json({ error: "unavailable" }, { status: 503 });
    try {
        const stats = await getTaskStats(await getDb(), taskTypeId);
        const body = stats.attempts >= MIN_ATTEMPTS ? stats : { attempts: stats.attempts };
        return Response.json(body, { headers: { "Cache-Control": CACHE } });
    } catch (error) {
        console.error(error);
        return Response.json({ error: "server" }, { status: 500 });
    }
};
