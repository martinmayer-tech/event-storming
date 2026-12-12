import pg from "pg";
import { describe } from "vitest";

export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl && process.env.CI) {
  throw new Error("TEST_DATABASE_URL is required when CI is set");
}

if (!testDatabaseUrl) {
  console.warn("TEST_DATABASE_URL is not set: skipping database tests");
}

/** Runs the suite only when a test database is configured. */
export const describeWithDatabase = testDatabaseUrl ? describe : describe.skip;

/** Drops the storage tables. Use only against the test database. */
export async function resetDatabase(url: string): Promise<void> {
  const pool = new pg.Pool({ connectionString: url });
  try {
    // canvas_history and tutorial_progress reference canvases, so they go first.
    await pool.query("drop table if exists tutorial_progress");
    await pool.query("drop table if exists canvas_history");
    await pool.query("drop table if exists agent_tokens");
    await pool.query("drop table if exists canvas_invites");
    await pool.query("drop table if exists canvas_members");
    await pool.query("drop table if exists canvases");
    await pool.query("drop table if exists canvas_documents");
    await pool.query("drop table if exists schema_migrations");
  } finally {
    await pool.end();
  }
}
