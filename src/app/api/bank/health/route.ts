import { bankStats } from "@/entities/bank/queries";
import { respond } from "../respond";

/** Read from the database on request; the CDN caches responses (see respond.ts). */
export const dynamic = "force-dynamic";

/** GET /api/bank/health — the number of task types, stored tasks and ФИПИ references. */
export const GET = () => respond((db) => bankStats(db));
