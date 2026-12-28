import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, STICKY_KINDS, type StickyKind } from "@event-storming/board-model";

export type SeedOptions = {
  /** Returns an access token for the sync server (ADR-0013). */
  token?: () => Promise<string>;
  url: string;
  canvasId: string;
  count: number;
  columns: number;
};

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const MAX_COUNT = 10000;
const MAX_COLUMNS = 200;
const ORIGIN = 40;
const SPACING_X = 240;
const SPACING_Y = 200;
const SYNC_TIMEOUT_MS = 30000;

/**
 * The kinds the seed writes: the first eight, so the paired perf numbers stay comparable with runs
 * before the book kinds of ADR-0188.
 */
export const SEED_KINDS = STICKY_KINDS.slice(0, 8) as readonly StickyKind[];

const TEXTS: Partial<Record<StickyKind, readonly string[]>> = {
  "domain-event": ["Order placed", "Payment received", "Parcel shipped", "Invoice issued"],
  command: ["Place order", "Capture payment", "Ship parcel", "Issue invoice"],
  actor: ["Customer", "Warehouse clerk", "Accountant", "Support agent"],
  policy: ["When paid, ship", "When shipped, notify", "When overdue, remind", "When refunded, close"],
  "read-model": ["Order list", "Stock levels", "Open invoices", "Shipping board"],
  "external-system": ["Payment gateway", "Courier API", "Tax service", "Email provider"],
  aggregate: ["Order", "Payment", "Shipment", "Invoice"],
  hotspot: ["Who approves refunds?", "Is stock reserved?", "How long to retry?", "Which tax applies?"],
};

function assertInteger(name: string, value: number, min: number, max: number): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be an integer from ${min} to ${max}`);
  }
}

function validate(options: SeedOptions): void {
  if (typeof options.canvasId !== "string" || !CANVAS_ID_PATTERN.test(options.canvasId)) {
    throw new RangeError("canvasId must match ^[a-z0-9-]{1,64}$");
  }
  assertInteger("count", options.count, 1, MAX_COUNT);
  assertInteger("columns", options.columns, 1, MAX_COLUMNS);
}

function waitUntil(check: () => boolean, timeoutMs: number, what: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + timeoutMs;
    const tick = () => {
      if (check()) resolve();
      else if (Date.now() > deadline) reject(new Error(`Timed out waiting for ${what}`));
      else setTimeout(tick, 20);
    };
    tick();
  });
}

/** Writes `count` stickies to one canvas in a single Yjs transaction, then disconnects. */
export async function seedCanvas(options: SeedOptions): Promise<void> {
  validate(options);
  const { url, canvasId, count, columns, token } = options;

  const provider = new HocuspocusProvider({ url, name: canvasId, token: token ?? null });
  try {
    await waitUntil(() => provider.isSynced, SYNC_TIMEOUT_MS, "the initial sync");
    provider.document.transact(() => {
      for (let i = 0; i < count; i++) {
        const kind = SEED_KINDS[i % SEED_KINDS.length] as StickyKind;
        const texts = TEXTS[kind] ?? [];
        addSticky(provider.document, {
          kind,
          text: `${texts[Math.floor(i / SEED_KINDS.length) % texts.length]} ${i + 1}`,
          x: ORIGIN + (i % columns) * SPACING_X,
          y: ORIGIN + Math.floor(i / columns) * SPACING_Y,
        });
      }
    });
    await waitUntil(() => provider.unsyncedChanges === 0, SYNC_TIMEOUT_MS, "the server to acknowledge");
  } finally {
    provider.destroy();
  }
}
