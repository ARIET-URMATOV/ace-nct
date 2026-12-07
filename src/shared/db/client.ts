import { neon } from "@neondatabase/serverless";
import { drizzle, type NeonHttpDatabase } from "drizzle-orm/neon-http";
import * as schema from "./schema";

export type Database = NeonHttpDatabase<typeof schema>;

let db: Database | undefined;

/**
 * The Neon database, over HTTP: every query is one stateless request, so serverless
 * functions on Vercel never hold connections open. Set DATABASE_URL to the connection
 * string from the Neon console (the pooled one, with "-pooler" in the host name).
 */
export const getDb = (): Database => {
    if (db) return db;
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set. Copy the connection string from the Neon console into .env.local.");
    db = drizzle(neon(url), { schema });
    return db;
};

export const hasDb = () => Boolean(process.env.DATABASE_URL);
