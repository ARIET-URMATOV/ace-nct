import { listTaskTypes } from "@/entities/bank/queries";
import { respond } from "../respond";

/** GET /api/bank/task-types?grade=nidan&exam=oge — task types with counts of tasks and ФИПИ references. */
export const GET = (request: Request) => {
    const params = new URL(request.url).searchParams;
    return respond((db) => listTaskTypes(db, { gradeId: params.get("grade") ?? undefined, exam: params.get("exam") ?? undefined }));
};
