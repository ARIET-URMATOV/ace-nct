import { bankStats } from "@/entities/bank/queries";
import { respond } from "../respond";

/** GET /api/bank/health — the number of task types, stored tasks and ФИПИ references. */
export const GET = () => respond((db) => bankStats(db));
