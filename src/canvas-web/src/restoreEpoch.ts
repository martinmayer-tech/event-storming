/**
 * The restore epoch on the page (ADR-0214). The sync server pushes the epoch of the board, and the
 * page names it in the sync URL on each connection. After a restore the server refuses an older
 * epoch, so the page clears its local copy and reloads instead of sending its old board back.
 */
import * as Y from "yjs";

/** The refusal of a page whose board comes from before a restore. */
export const RESTORED_REASON = "restored";
/** The epoch of a server that never ran a restore. A page that holds a board but no epoch names it. */
export const FIRST_EPOCH = "0";
const EPOCH_PATTERN = /^[\w-]{1,64}$/;

/** Reads the server's epoch push. Any other message gives null. */
export function parseEpochPush(payload: string): string | null {
  if (!payload.startsWith('{"type":"epoch"')) return null;
  try {
    const { epoch } = JSON.parse(payload) as { epoch?: unknown };
    return typeof epoch === "string" && EPOCH_PATTERN.test(epoch) ? epoch : null;
  } catch {
    return null;
  }
}

/**
 * The epoch a page names. An empty board names none, so it can never undo a restore.
 * A board from a copy without a stored epoch counts as from before any restore.
 */
export function presentedEpoch(doc: Y.Doc, known: string | null): string | null {
  if (known !== null) return known;
  // An empty state vector encodes as one zero byte.
  return Y.encodeStateVector(doc).length > 1 ? FIRST_EPOCH : null;
}

/** Adds the epoch to the sync URL, or leaves the URL as it is without one. */
export function withEpoch(url: string, epoch: string | null): string {
  if (epoch === null) return url;
  const next = new URL(url);
  next.searchParams.set("epoch", epoch);
  return next.toString();
}

/** The sessionStorage key that carries a restore across the reload (ADR-0214). */
export const RESTORED_NOTICE_KEY = "event-storming:restored";
/** The notice the page shows after it reloads for a restore. */
export const RESTORED_NOTICE =
  "This board was restored from a backup. Edits made since that backup may be gone.";

type NoticeStorage = Pick<Storage, "getItem" | "setItem" | "removeItem">;

function sessionStore(): NoticeStorage | null {
  try {
    return typeof window === "undefined" ? null : window.sessionStorage;
  } catch {
    // A browser that blocks storage still reloads. It shows no notice.
    return null;
  }
}

/** Notes, for the page after the reload, that this canvas reloaded for a restore. */
export function markRestored(canvasId: string, storage: NoticeStorage | null = sessionStore()): void {
  try {
    storage?.setItem(RESTORED_NOTICE_KEY, canvasId);
  } catch {
    // A full or blocked store only loses the notice.
  }
}

/** True once, on the first load of a canvas after its restore reload. The flag goes as it is read. */
export function takeRestored(canvasId: string, storage: NoticeStorage | null = sessionStore()): boolean {
  try {
    if (storage?.getItem(RESTORED_NOTICE_KEY) !== canvasId) return false;
    storage.removeItem(RESTORED_NOTICE_KEY);
    return true;
  } catch {
    return false;
  }
}
