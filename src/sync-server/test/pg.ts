import pg from "pg";
import { describe } from "vitest";

export const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (!testDatabaseUrl && process.env.CI) {
  throw new Error("TEST_DATABASE_URL is required when CI is set");
}

if (!testDatabaseUrl) {
  console.warn("TEST_DATABASE_URL is not set: skipping database tests");
}

/** How long a test waits for something that must happen, also while the database pauses (ADR-0160). */
export const PATIENCE_MS = 60_000;

/** Runs the suite only when a test database is configured. */
export const describeWithDatabase = testDatabaseUrl ? describe : describe.skip;

/** Drops the storage tables. Use only against the test database. */
export async function resetDatabase(url: string): Promise<void> {
  const pool = new pg.Pool({ connectionString: url });
  try {
    // One statement waits on a busy database once, not once per table (ADR-0160).
    await pool.query(
      "drop table if exists canvas_files, canvas_conversation_messages, canvas_conversation_members, canvas_conversations, canvas_snapshots, support_requests, pending_email_changes, tutorial_progress, canvas_history, agent_token_canvases, agent_tokens, " +
        "canvas_invites, canvas_members, canvases, canvas_documents, restore_epoch, schema_migrations",
    );
  } finally {
    await pool.end();
  }
}
