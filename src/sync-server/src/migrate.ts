import { readdir, readFile } from "node:fs/promises";
import { join } from "node:path";
import type pg from "pg";
import type { Logger } from "./index";

/** Fixed advisory lock key that serialises migrations across server instances. */
const MIGRATION_LOCK_KEY = "4000004001";
const MIGRATION_FILE_PATTERN = /^(\d{3}_[\w-]+)\.sql$/;

/**
 * Applies the pending `NNN_*.sql` files in `dir`, each in one transaction.
 * Returns the versions applied by this call.
 */
export async function applyMigrations(pool: pg.Pool, dir: string, log: Logger): Promise<string[]> {
  const files = (await readdir(dir)).filter((name) => MIGRATION_FILE_PATTERN.test(name)).sort();
  const applied: string[] = [];
  const client = await pool.connect();
  try {
    // Lock first so concurrent starts do not race on creating the tracking table.
    await client.query("select pg_advisory_lock($1)", [MIGRATION_LOCK_KEY]);
    await client.query(
      `create table if not exists schema_migrations (
         version text primary key,
         applied_at timestamptz not null default now()
       )`,
    );
    const done = await client.query<{ version: string }>("select version from schema_migrations");
    const recorded = new Set(done.rows.map((row) => row.version));
    for (const file of files) {
      const version = file.replace(/\.sql$/, "");
      if (recorded.has(version)) continue;
      const sql = await readFile(join(dir, file), "utf8");
      try {
        await client.query("begin");
        await client.query(sql);
        await client.query("insert into schema_migrations (version) values ($1)", [version]);
        await client.query("commit");
      } catch (error) {
        await client.query("rollback");
        throw error;
      }
      applied.push(version);
    }
  } finally {
    try {
      await client.query("select pg_advisory_unlock($1)", [MIGRATION_LOCK_KEY]);
    } finally {
      client.release();
    }
  }
  log({ event: "migrations-applied", versions: applied });
  return applied;
}
