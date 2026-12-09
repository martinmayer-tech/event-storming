import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies } from "@event-storming/board-model";

export type SyncLatencyOptions = {
  url: string;
  canvasId: string;
  samples: number;
  /** Returns an access token for the sync server (ADR-0013). */
  token?: () => Promise<string>;
};

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const MAX_SAMPLES = 1000;
const TIMEOUT_MS = 10000;

function validate(options: SyncLatencyOptions): void {
  if (typeof options.canvasId !== "string" || !CANVAS_ID_PATTERN.test(options.canvasId)) {
    throw new RangeError("canvasId must match ^[a-z0-9-]{1,64}$");
  }
  const { samples } = options;
  if (!Number.isInteger(samples) || samples < 1 || samples > MAX_SAMPLES) {
    throw new RangeError(`samples must be an integer from 1 to ${MAX_SAMPLES}`);
  }
}

function whenSynced(provider: HocuspocusProvider): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) return resolve();
    const timer = setTimeout(() => reject(new Error("Timed out waiting for the initial sync")), TIMEOUT_MS);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function whenTextArrives(provider: HocuspocusProvider, text: string): Promise<number> {
  const doc = provider.document;
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      doc.off("update", onUpdate);
      reject(new Error(`Timed out waiting for ${text}`));
    }, TIMEOUT_MS);
    function onUpdate(): void {
      if (listStickies(doc).some((sticky) => sticky.text === text)) {
        const seenAt = performance.now();
        clearTimeout(timer);
        doc.off("update", onUpdate);
        resolve(seenAt);
      }
    }
    doc.on("update", onUpdate);
  });
}

/**
 * Measures how long one sticky takes to travel from client A through the sync
 * server to client B. Both clients run in this Node process, so the metric
 * excludes browser rendering and follows the sync path only (ADR-0010).
 */
export async function measureSyncLatency(options: SyncLatencyOptions): Promise<number[]> {
  validate(options);
  const { url, canvasId, samples, token } = options;
  const sender = new HocuspocusProvider({ url, name: canvasId, token: token ?? null });
  const receiver = new HocuspocusProvider({ url, name: canvasId, token: token ?? null });
  try {
    await Promise.all([whenSynced(sender), whenSynced(receiver)]);
    const latencies: number[] = [];
    for (let i = 0; i < samples; i++) {
      const text = `sync-${i}`;
      const arrival = whenTextArrives(receiver, text);
      const sentAt = performance.now();
      addSticky(sender.document, { kind: "domain-event", text, x: 40, y: 40 + i * 10 });
      latencies.push((await arrival) - sentAt);
    }
    return latencies;
  } finally {
    sender.destroy();
    receiver.destroy();
  }
}
