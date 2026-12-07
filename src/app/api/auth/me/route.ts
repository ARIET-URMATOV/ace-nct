import { hasDb } from "@/shared/db/client";
import { currentUser, json, withDb } from "../../account";

/** GET /api/auth/me — the signed-in student, or null; `available: false` when accounts are not set up. */
export const GET = async () => {
    if (!hasDb()) return json({ user: null, available: false });
    return withDb(async (db) => json({ user: await currentUser(db), available: true }));
};
