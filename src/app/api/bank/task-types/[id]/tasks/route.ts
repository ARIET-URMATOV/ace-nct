import { getTaskType, listTasks } from "@/entities/bank/queries";
import { respond } from "../../../respond";

/** Read from the database on request; the CDN caches responses (see respond.ts). */
export const dynamic = "force-dynamic";

/** GET /api/bank/task-types/:id/tasks?limit=20&offset=0 — the bank task and verified variants. */
export const GET = async (request: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    const search = new URL(request.url).searchParams;
    const limit = Number(search.get("limit") ?? 20) || 20;
    const offset = Number(search.get("offset") ?? 0) || 0;
    return respond(async (db) => ((await getTaskType(db, id)) ? listTasks(db, id, limit, offset) : undefined));
};
