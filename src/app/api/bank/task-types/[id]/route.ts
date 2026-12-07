import { getTaskType } from "@/entities/bank/queries";
import { respond } from "../../respond";

/** GET /api/bank/task-types/:id */
export const GET = async (_: Request, { params }: { params: Promise<{ id: string }> }) => {
    const { id } = await params;
    return respond((db) => getTaskType(db, id));
};
