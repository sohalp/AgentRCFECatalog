import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import type { PgDatabase, PgQueryResultHKT } from "drizzle-orm/pg-core";
import * as schema from "./schema.js";

export type AnyPgDbClient = PgDatabase<PgQueryResultHKT, typeof schema>;

/**
 * Stateless HTTP Drizzle client for Neon PostgreSQL on Cloudflare Workers.
 * Uses pure fetch() with zero persistent TCP sockets across Worker isolates.
 */
export function createNeonHttpDb(databaseUrl: string): AnyPgDbClient {
  const sqlClient = neon(databaseUrl);
  return drizzle(sqlClient, { schema });
}
