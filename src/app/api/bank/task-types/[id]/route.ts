import { getTaskType } from "@/entities/bank/queries";
import { respond } from "../../respond";

/** Read from the database on request; the CDN caches responses (see respond.ts). */
export const dynamic = "force-dynamic";

/** GET /api/bank/task-types/:id */
export const GET = async (_: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    return respond((db) => getTaskType(db, id));
};
