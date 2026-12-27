import { HocuspocusProvider } from "@hocuspocus/provider";
import { listStickies, updateSticky, type Sticky } from "@event-storming/board-model";

export type RemoteEditorOptions = {
  url: string;
  canvasId: string;
  /** Returns an access token for the sync server (ADR-0013). */
  token?: () => Promise<string>;
  /** Edits per second. */
  rate: number;
};

/** A second client that edits the canvas while the page pans. */
export type RemoteEditor = {
  /** Stops the edits, waits for the server to take the last one, and gives the edit count. */
  stop(): Promise<number>;
};

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const MAX_RATE = 100;
const TIMEOUT_MS = 30000;

/** The stickies in the first rows and columns, which the 100% view shows as the pan circles. */
export const NEAR_COLUMNS = 6;
export const NEAR_ROWS = 4;

/**
 * Picks the sticky and the change for edit number `index`. Edits alternate between a sticky near the
 * origin, which the page draws, and one far off screen, so the page sees both kinds of remote change.
 * Each edit changes the text and nudges x by 2 canvas pixels either way.
 */
export function pickEdit(
  index: number,
  stickies: readonly Sticky[],
  columns: number,
): { id: string; text: string; x: number } | null {
  if (stickies.length === 0 || columns < 1) return null;
  const near = index % 2 === 0;
  const step = Math.floor(index / 2);
  let position: number;
  if (near) {
    const column = step % NEAR_COLUMNS;
    const row = Math.floor(step / NEAR_COLUMNS) % NEAR_ROWS;
    position = row * columns + column;
  } else {
    position = stickies.length - 1 - (step % Math.max(1, Math.floor(stickies.length / 2)));
  }
  const sticky = stickies[Math.min(stickies.length - 1, Math.max(0, position))];
  if (!sticky) return null;
  const base = sticky.text.replace(/ \(edit \d+\)$/, "");
  return { id: sticky.id, text: `${base} (edit ${index + 1})`, x: sticky.x + (index % 4 < 2 ? 2 : -2) };
}

function waitUntil(check: () => boolean, what: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + TIMEOUT_MS;
    const tick = () => {
      if (check()) resolve();
      else if (Date.now() > deadline) reject(new Error(`Timed out waiting for ${what}`));
      else setTimeout(tick, 20);
    };
    tick();
  });
}

/** Connects a second client to the canvas and edits one sticky `rate` times a second until stopped. */
export async function startRemoteEditor(options: RemoteEditorOptions, columns: number): Promise<RemoteEditor> {
  const { url, canvasId, token, rate } = options;
  if (!CANVAS_ID_PATTERN.test(canvasId)) throw new RangeError("canvasId must match ^[a-z0-9-]{1,64}$");
  if (!Number.isInteger(rate) || rate < 1 || rate > MAX_RATE) {
    throw new RangeError(`rate must be an integer from 1 to ${MAX_RATE}`);
  }
  const provider = new HocuspocusProvider({ url, name: canvasId, token: token ?? null });
  try {
    await waitUntil(() => provider.isSynced, "the remote editor to sync");
  } catch (error) {
    provider.destroy();
    throw error;
  }
  const stickies = listStickies(provider.document);
  let edits = 0;
  const timer = setInterval(() => {
    const edit = pickEdit(edits, stickies, columns);
    if (!edit) return;
    updateSticky(provider.document, edit.id, { text: edit.text, x: edit.x });
    edits += 1;
  }, 1000 / rate);
  return {
    async stop() {
      clearInterval(timer);
      try {
        await waitUntil(() => provider.unsyncedChanges === 0, "the server to take the remote edits");
      } finally {
        provider.destroy();
      }
      return edits;
    },
  };
}
