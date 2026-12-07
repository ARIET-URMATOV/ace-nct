import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { BankDb } from "@/entities/bank/queries";
import * as schema from "./schema";

/**
 * The database for API routes.
 *
 * Production: Neon over HTTP — every query is one stateless request, so serverless functions on
 * Vercel never hold connections open. Set DATABASE_URL to the pooled connection string from the
 * Neon console (host with "-pooler").
 *
 * Local development without Neon: set PGLITE_DIR to a folder, and an embedded Postgres (PGlite)
 * is used instead, with migrations applied on first use. Never in production.
 */

let db: Promise<BankDb> | undefined;

const local = () => process.env.NODE_ENV !== "production" && Boolean(process.env.PGLITE_DIR);

const open = async (): Promise<BankDb> => {
    if (local()) {
        const { PGlite } = await import("@electric-sql/pglite");
        const { drizzle: drizzleLite } = await import("drizzle-orm/pglite");
        const { migrate } = await import("drizzle-orm/pglite/migrator");
        const pg = drizzleLite(new PGlite(process.env.PGLITE_DIR), { schema });
        await migrate(pg, { migrationsFolder: `${process.cwd()}/drizzle` });
        return pg as unknown as BankDb;
    }
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Copy the connection string from the Neon console into .env.local.");
    return drizzle(neon(url), { schema }) as unknown as BankDb;
};

export const getDb = () => (db ??= open());

export const hasDb = () => Boolean(process.env.DATABASE_URL) || local();
