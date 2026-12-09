import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies, stickiesOf } from "@event-storming/board-model";
import type * as Y from "yjs";
import { startDelayProxy } from "./delayProxy";
import { escapeMarkdownCell, median, percentile } from "./report";

/** The north-star room size. */
export const SCALE_CLIENTS = 20;
/** Rounds per mode. Each round gives one sample per client, so 400 samples. */
export const SCALE_ROUNDS = 20;
/** Injected delay on each hop, in milliseconds (ADR-0018). */
export const HOP_DELAY_MS = 50;
/** Absolute gate: p95 must stay below this in each mode (REQ-003). */
export const SCALE_P95_LIMIT_MS = 200;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const TIMEOUT_MS = 10000;

export type ScaleMode = "turn" | "burst";

export type ModeStats = {
  mode: ScaleMode;
  samples: number;
  p50Ms: number;
  p95Ms: number;
  maxMs: number;
};

export type ScaleLatencyResult = {
  clients: number;
  hopDelayMs: number;
  modes: ModeStats[];
};

export type ScaleLatencyOptions = {
  /** WebSocket URL of the sync server. The proxy sits in front of it. */
  url: string;
  canvasId: string;
  /** Returns an access token for the sync server (ADR-0013). */
  token: () => Promise<string>;
  clients?: number;
  rounds?: number;
  hopDelayMs?: number;
};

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

/**
 * True once the sticky map holds the id. `listStickies` reads this map, so the
 * entry is the moment the sticky lists. A full `listStickies` call on each update
 * would cost O(stickies) per client and inflate the samples, so `assertListed`
 * confirms the listing once per round, outside the timed path.
 */
function holds(doc: Y.Doc, id: string): boolean {
  return stickiesOf(doc).has(id);
}

/** Throws unless every doc lists every id through `listStickies`. */
export function assertListed(docs: readonly Y.Doc[], ids: readonly string[]): void {
  for (const doc of docs) {
    const listed = new Set(listStickies(doc).map((sticky) => sticky.id));
    const missing = ids.filter((id) => !listed.has(id));
    if (missing.length > 0) throw new Error(`listStickies misses ${missing.length} sampled stickies`);
  }
}

function whenSeen(doc: Y.Doc, id: string, timeoutMs: number): Promise<number> {
  return new Promise((resolve, reject) => {
    if (holds(doc, id)) return resolve(performance.now());
    const timer = setTimeout(() => {
      doc.off("update", onUpdate);
      reject(new Error(`Timed out waiting for sticky ${id}`));
    }, timeoutMs);
    function onUpdate(): void {
      if (holds(doc, id)) {
        const seenAt = performance.now();
        clearTimeout(timer);
        doc.off("update", onUpdate);
        resolve(seenAt);
      }
    }
    doc.on("update", onUpdate);
  });
}

/** Resolves with the time the last of `docs` lists the sticky. */
export async function whenAllSee(docs: readonly Y.Doc[], id: string, timeoutMs = TIMEOUT_MS): Promise<number> {
  const times = await Promise.all(docs.map((doc) => whenSeen(doc, id, timeoutMs)));
  return Math.max(...times);
}

function stats(mode: ScaleMode, samples: readonly number[]): ModeStats {
  return {
    mode,
    samples: samples.length,
    p50Ms: median(samples),
    p95Ms: percentile(samples, 0.95),
    maxMs: Math.max(...samples),
  };
}

/**
 * Connects `clients` Hocuspocus providers to one canvas through a delay proxy.
 * Each sample runs from `addSticky` until all other clients list the sticky.
 * Turn mode: clients add one at a time. Burst mode: all clients add at once.
 */
export async function measureScaleLatency(options: ScaleLatencyOptions): Promise<ScaleLatencyResult> {
  const {
    url,
    canvasId,
    token,
    clients: count = SCALE_CLIENTS,
    rounds = SCALE_ROUNDS,
    hopDelayMs = HOP_DELAY_MS,
  } = options;
  if (!CANVAS_ID_PATTERN.test(canvasId)) throw new RangeError("canvasId must match ^[a-z0-9-]{1,64}$");
  if (!Number.isInteger(count) || count < 2) throw new RangeError("clients must be a whole number of 2 or more");
  if (!Number.isInteger(rounds) || rounds < 1) throw new RangeError("rounds must be a whole number of 1 or more");

  const target = new URL(url);
  const proxy = await startDelayProxy({
    targetHost: target.hostname,
    targetPort: Number(target.port),
    delayMs: hopDelayMs,
  });
  const providers: HocuspocusProvider[] = [];
  try {
    for (let i = 0; i < count; i++) {
      const provider = new HocuspocusProvider({ url: proxy.url, name: canvasId, token });
      providers.push(provider);
      // The first client claims the canvas before the others join.
      if (i === 0) await whenSynced(provider);
    }
    await Promise.all(providers.map(whenSynced));

    const docs = providers.map((p) => p.document);
    const sample = async (sender: number, label: string, ids: string[]): Promise<number> => {
      const startedAt = performance.now();
      const sticky = addSticky(providers[sender]!.document, {
        kind: "domain-event",
        text: label,
        x: 40 * sender,
        y: 40,
      });
      ids.push(sticky.id);
      const others = docs.filter((_, k) => k !== sender);
      return (await whenAllSee(others, sticky.id)) - startedAt;
    };

    const turn: number[] = [];
    for (let round = 0; round < rounds; round++) {
      const ids: string[] = [];
      for (let sender = 0; sender < count; sender++) {
        turn.push(await sample(sender, `turn-${round}-${sender}`, ids));
      }
      assertListed(docs, ids);
    }
    const burst: number[] = [];
    for (let round = 0; round < rounds; round++) {
      const ids: string[] = [];
      burst.push(...(await Promise.all(docs.map((_, sender) => sample(sender, `burst-${round}-${sender}`, ids)))));
      assertListed(docs, ids);
    }
    return { clients: count, hopDelayMs, modes: [stats("turn", turn), stats("burst", burst)] };
  } finally {
    for (const provider of providers) provider.destroy();
    await proxy.close();
  }
}

export type ScaleGateResult = {
  metric: "scaleLatencyP95Ms";
  limitMs: number;
  clients: number;
  hopDelayMs: number;
  results: (ModeStats & { pass: boolean })[];
  pass: boolean;
  verdict: string;
};

/** Absolute gate (ADR-0018): each mode fails when its p95 reaches the limit. */
export function scaleGate(result: ScaleLatencyResult, limitMs = SCALE_P95_LIMIT_MS): ScaleGateResult {
  const results = result.modes.map((m) => ({ ...m, pass: m.samples > 0 && m.p95Ms < limitMs }));
  const pass = results.length > 0 && results.every((r) => r.pass);
  const failed = results.filter((r) => !r.pass).map((r) => `${r.mode} p95 ${r.p95Ms.toFixed(1)} ms`);
  return {
    metric: "scaleLatencyP95Ms",
    limitMs,
    clients: result.clients,
    hopDelayMs: result.hopDelayMs,
    results,
    pass,
    verdict: pass ? "PASS" : `FAIL: ${failed.join(", ")} reaches ${limitMs} ms`,
  };
}

export function renderScaleMarkdown(gate: ScaleGateResult): string {
  const rows = gate.results.map(
    (r) =>
      `| ${r.mode} | ${r.samples} | ${r.p50Ms.toFixed(1)} | ${r.p95Ms.toFixed(1)} | ${r.maxMs.toFixed(1)} | ${r.pass ? "pass" : "fail"} |`,
  );
  return [
    "# Scale latency report",
    "",
    `Metric: ${gate.metric}. Clients: ${gate.clients}. Delay per hop: ${gate.hopDelayMs} ms. Limit: p95 below ${gate.limitMs} ms.`,
    "",
    "| Mode | Samples | p50 (ms) | p95 (ms) | Max (ms) | Result |",
    "|------|---------|----------|----------|----------|--------|",
    ...rows,
    "",
    `Result: ${escapeMarkdownCell(gate.verdict)}`,
    "",
  ].join("\n");
}
