import { parseReports, recordAnswers } from "@/entities/stats/server";
import { clientIp, json, readJson, sameOrigin, withDb } from "../account";

/** POST /api/stats — adds a batch of first, unaided answers to the per-task counters. No sign-in needed. */
export const POST = async (request: Request) => {
    if (!sameOrigin(request)) return json({ error: "forbidden" }, 403);
    const reports = parseReports(await readJson(request, 10_000));
    if (!reports) return json({ error: "bad-request" }, 400);
    return withDb(async (db) => {
        const result = await recordAnswers(db, reports, clientIp(request));
        if ("error" in result) return json({ error: result.error }, 429);
        return json({ ok: true });
    });
};
