import { listTaskTypes } from "@/entities/bank/queries";
import { respond } from "../respond";

/** Read from the database on request; the CDN caches responses (see respond.ts). */
export const dynamic = "force-dynamic";

/** GET /api/bank/task-types?grade=nidan&exam=oge — task types with counts of tasks and ФИПИ references. */
export const GET = (request: Request) => {
    const params = new URL(request.url).searchParams;
    return respond((db) => listTaskTypes(db, { gradeId: params.get("grade") ?? undefined, exam: params.get("exam") ?? undefined }));
};
