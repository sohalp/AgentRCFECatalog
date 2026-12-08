import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../../../.env") });
dotenv.config();
const MIGRATIONS_DIR = path.resolve(__dirname, "../drizzle");

export async function runMigrations(databaseUrl?: string): Promise<string[]> {
  const url =
    databaseUrl ??
    process.env.DATABASE_URL ??
    "postgres://rcfe:rcfe_local_dev@localhost:5432/rcfe_catalog";

  const client = new pg.Client({ connectionString: url });
  await client.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS _schema_migrations (
        filename VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);

    const appliedResult = await client.query<{ filename: string }>(
      "SELECT filename FROM _schema_migrations",
    );
    const applied = new Set(appliedResult.rows.map((r) => r.filename));

    const files = (await fs.readdir(MIGRATIONS_DIR))
      .filter((f) => f.endsWith(".sql"))
      .sort();

    const newlyApplied: string[] = [];

    for (const file of files) {
      if (applied.has(file)) continue;
      const sqlText = await fs.readFile(path.join(MIGRATIONS_DIR, file), "utf8");
      await client.query("BEGIN");
      try {
        await client.query(sqlText);
        await client.query("INSERT INTO _schema_migrations (filename) VALUES ($1)", [file]);
        await client.query("COMMIT");
        newlyApplied.push(file);
      } catch (err) {
        await client.query("ROLLBACK");
        throw err;
      }
    }

    return newlyApplied;
  } finally {
    await client.end();
  }
}

// Execute when invoked directly via `tsx src/migrate.ts`
const isDirectRun =
  process.argv[1] !== undefined &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  runMigrations()
    .then((applied) => {
      if (applied.length === 0) {
        console.log("Database migrations are already up to date.");
      } else {
        console.log(`Applied migrations: ${applied.join(", ")}`);
      }
    })
    .catch((err) => {
      console.error("Migration failed:", err);
      process.exit(1);
    });
}
