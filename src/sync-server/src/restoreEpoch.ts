import type pg from "pg";

/**
 * The restore epoch (ADR-0214). `deploy/server/restore.sh` writes a new one after each restore,
 * and the server reads it when it starts. A page names the epoch of the board it holds, so a page
 * from before a restore gets refused before its old board can merge into the restored one.
 */

/** The epoch of a server that never ran a restore. The migration writes it. */
export const FIRST_EPOCH = "0";
/** The query parameter of the sync URL that names the page's epoch. */
export const EPOCH_PARAMETER = "epoch";
/** The refusal a page with an older epoch gets. The page clears its local copy and reloads. */
export const RESTORED_REASON = "restored";
/** `restore.sh` writes a time and a backup name, such as `20261230T101500Z-from-20261220T030000Z`. */
const EPOCH_PATTERN = /^[\w-]{1,64}$/;

/** Reads the epoch from the database. A missing row or an odd value counts as the first epoch. */
export async function readRestoreEpoch(pool: pg.Pool): Promise<string> {
  const result = await pool.query<{ epoch: string }>("select epoch from restore_epoch where only_row");
  const epoch = result.rows[0]?.epoch;
  return typeof epoch === "string" && EPOCH_PATTERN.test(epoch) ? epoch : FIRST_EPOCH;
}

/**
 * A page with an empty board names no epoch, and nothing it holds can undo a restore.
 * Any other page must name the current epoch.
 */
export function epochMatches(presented: string | null, current: string): boolean {
  return presented === null || presented === current;
}

/** The stateless push that tells a page the epoch of the board it now holds. */
export function epochMessage(epoch: string): string {
  return JSON.stringify({ type: "epoch", epoch });
}
