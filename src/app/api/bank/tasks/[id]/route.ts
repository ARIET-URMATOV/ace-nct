import { getTask } from "@/entities/bank/queries";
import { respond } from "../../respond";

/** Read from the database on request; the CDN caches responses (see respond.ts). */
export const dynamic = "force-dynamic";

/** GET /api/bank/tasks/:id — one task by its site id, e.g. "gen:oge21-river:97". */
export const GET = async (_: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    return respond((db) => getTask(db, decodeURIComponent(id)));
};
