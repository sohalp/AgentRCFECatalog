import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import pg from "pg";
import * as schema from "./schema.js";

const { Pool } = pg;

export type DbClient = NodePgDatabase<typeof schema>;

export interface DbConnection {
  pool: pg.Pool;
  db: DbClient;
  close: () => Promise<void>;
}

export function createDb(databaseUrl?: string): DbConnection {
  const url =
    databaseUrl ??
    process.env.DATABASE_URL ??
    "postgres://rcfe:rcfe_local_dev@localhost:5432/rcfe_catalog";

  const pool = new Pool({
    connectionString: url,
    max: 10,
  });

  const db = drizzle(pool, { schema });

  return {
    pool,
    db,
    close: async () => {
      await pool.end();
    },
  };
}
