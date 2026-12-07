import { getDb, hasDb } from "@/shared/db/client";
import type { BankDb } from "@/entities/bank/queries";

/** The bank changes only when it is rebuilt, so the CDN may keep answers for an hour. */
const CACHE = "public, s-maxage=3600, stale-while-revalidate=86400";

/** Runs a query against Neon and answers with JSON; 503 when the database is not configured. */
export const respond = async (query: (db: BankDb) => Promise<unknown>) => {
    if (!hasDb()) return Response.json({ error: "The database is not configured: set DATABASE_URL." }, { status: 503 });
    try {
        const data = await query(getDb() as unknown as BankDb);
        if (data === undefined) return Response.json({ error: "Not found." }, { status: 404 });
        return Response.json(data, { headers: { "Cache-Control": CACHE } });
    } catch (error) {
        console.error(error);
        return Response.json({ error: "The database query failed." }, { status: 500 });
    }
};
