/**
 * Applies pending migrations only, without touching the task bank:
 *
 *   bun scripts/migrate.ts
 *
 * Uses DATABASE_URL (Neon) or PGLITE_DIR (local), see scripts/db.ts.
 */
import { openDb } from "./db";

const { migrate, close, where } = await openDb();
console.log(`database: ${where}`);
await migrate();
await close();
console.log("migrations applied");
