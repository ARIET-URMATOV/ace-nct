/**
 * Opens the database for scripts: Neon when DATABASE_URL is set (from .env.local),
 * or a local PGlite folder when PGLITE_DIR is set — useful to try everything offline.
 */
import { neon } from "@neondatabase/serverless";
import { drizzle as drizzleNeon } from "drizzle-orm/neon-http";
import { migrate as migrateNeon } from "drizzle-orm/neon-http/migrator";
import type { BankDb } from "@/entities/bank/queries";
import * as schema from "@/shared/db/schema";

const migrationsFolder = new URL("../drizzle", import.meta.url).pathname;

export const openDb = async (): Promise<{ db: BankDb; migrate: () => Promise<void>; close: () => Promise<void>; where: string }> => {
    const dir = process.env.PGLITE_DIR;
    if (dir) {
        const { PGlite } = await import("@electric-sql/pglite");
        const { drizzle } = await import("drizzle-orm/pglite");
        const { migrate } = await import("drizzle-orm/pglite/migrator");
        const client = new PGlite(dir);
        const db = drizzle(client, { schema });
        return { db: db as unknown as BankDb, migrate: () => migrate(db, { migrationsFolder }), close: () => client.close(), where: `PGlite at ${dir}` };
    }
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("Set DATABASE_URL (the Neon connection string) in .env.local, or PGLITE_DIR for a local database.");
    const db = drizzleNeon(neon(url), { schema });
    return { db: db as unknown as BankDb, migrate: () => migrateNeon(db, { migrationsFolder }), close: async () => {}, where: `Neon (${new URL(url).host})` };
};
