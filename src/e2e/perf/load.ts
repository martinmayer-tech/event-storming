import os from "node:os";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, deleteSticky, listStickies, updateSticky } from "@event-storming/board-model";
import { startDelayProxy } from "./delayProxy";
import { median, percentile } from "./report";
import { whenAllSee } from "./scaleLatency";

/** The default room: 50 people and 10 agents (ADR-0139). */
export const LOAD_PEOPLE = 50;
export const LOAD_AGENTS = 10;
export const LOAD_ROUNDS = 5;
/** A canvas holds at most 20 active agent tokens (ADR-0019). */
export const MAX_LOAD_AGENTS = 20;
/** Injected delay on each hop, in milliseconds (ADR-0018). */
export const LOAD_HOP_DELAY_MS = 50;
/** The sync target of the quality bar, reported beside each p95. */
export const LOAD_TARGET_P95_MS = 200;
/** Every copy must agree within this time of the last write. */
export const CONVERGE_WITHIN_MS = 10_000;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
const SYNC_TIMEOUT_MS = 20_000;

export type LoadSize = { people: number; agents: number; rounds: number };

export type LoadOptions = Partial<LoadSize> & {
  /** WebSocket URL of the sync server. The delay proxy sits in front of it. */
  url: string;
  /** HTTP origin of the same sync server, for the REST calls. */
  apiUrl: string;
  canvasId: string;
  /** Returns an OIDC access token for the canvas owner (ADR-0013). */
  token: () => Promise<string>;
  hopDelayMs?: number;
};

export type LatencyStats = { samples: number; p50Ms: number; p95Ms: number; maxMs: number };

/** The fields that two copies of a sticky must share. */
export type StickyView = { id: string; kind: string; text: string; x: number; y: number };

export type LoadReport = {
  people: number;
  agents: number;
  rounds: number;
  hopDelayMs: number;
  targetP95Ms: number;
  person: LatencyStats;
  agent: LatencyStats;
  stickies: number;
  convergedMs: number | null;
  mismatches: number;
  pass: boolean;
  host: string;
};

function wholeNumber(value: number, min: number, max: number, name: string): void {
  if (!Number.isInteger(value) || value < min || value > max) {
    throw new RangeError(`${name} must be a whole number from ${min} to ${max}`);
  }
}

/** Throws a RangeError for a size the run cannot hold. */
export function checkLoadOptions(size: LoadSize): void {
  wholeNumber(size.people, 1, 1000, "people");
  wholeNumber(size.agents, 0, MAX_LOAD_AGENTS, "agents");
  wholeNumber(size.rounds, 1, 100, "rounds");
}

export function summarise(samples: readonly number[]): LatencyStats {
  if (samples.length === 0) return { samples: 0, p50Ms: 0, p95Ms: 0, maxMs: 0 };
  return {
    samples: samples.length,
    p50Ms: median(samples),
    p95Ms: percentile(samples, 0.95),
    maxMs: Math.max(...samples),
  };
}

function viewOf(sticky: StickyView): StickyView {
  return { id: sticky.id, kind: sticky.kind, text: sticky.text, x: sticky.x, y: sticky.y };
}

function canonical(list: readonly StickyView[]): string {
  return JSON.stringify([...list].map(viewOf).sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)));
}

/** Returns the index of each copy that differs from the reference, in any order. */
export function diffCanvases(reference: readonly StickyView[], copies: readonly (readonly StickyView[])[]): number[] {
  const want = canonical(reference);
  return copies.flatMap((copy, index) => (canonical(copy) === want ? [] : [index]));
}

const fixed = (ms: number) => ms.toFixed(1);
const verdict = (stats: LatencyStats, target: number) => (stats.samples > 0 && stats.p95Ms < target ? "yes" : "no");

export function renderLoadMarkdown(report: LoadReport): string {
  const row = (label: string, s: LatencyStats) =>
    `| ${label} | ${s.samples} | ${fixed(s.p50Ms)} | ${fixed(s.p95Ms)} | ${fixed(s.maxMs)} | ${verdict(s, report.targetP95Ms)} |`;
  const converged =
    report.convergedMs === null
      ? `Converged: no, ${report.mismatches} copies differ after ${CONVERGE_WITHIN_MS} ms`
      : `Converged: yes, in ${Math.round(report.convergedMs)} ms, ${report.stickies} stickies, ${report.mismatches} copies differ`;
  return [
    "# Canvas load report",
    "",
    `${report.people} people and ${report.agents} agents on one canvas, ${report.rounds} rounds, ${report.hopDelayMs} ms per hop.`,
    `Host: ${report.host}.`,
    "",
    `| Edit | Samples | p50 (ms) | p95 (ms) | Max (ms) | p95 below ${report.targetP95Ms} ms |`,
    "|------|---------|----------|----------|----------|------|",
    row("Person edit", report.person),
    row("Agent edit", report.agent),
    "",
    converged,
    "",
    `Result: ${report.pass ? "pass" : "fail"}. The run passes when every copy agrees. Latency is for reading.`,
    "",
  ].join("\n");
}

function whenSynced(provider: HocuspocusProvider): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) return resolve();
    const timer = setTimeout(() => reject(new Error("Timed out waiting for the initial sync")), SYNC_TIMEOUT_MS);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

type Rest = (method: string, path: string, bearer: string, body?: unknown) => Promise<unknown>;

function restClient(apiUrl: string, canvasId: string): Rest {
  return async (method, path, bearer, body) => {
    const response = await fetch(`${apiUrl}/api/v1/canvases/${canvasId}${path}`, {
      method,
      headers: { authorization: `Bearer ${bearer}`, ...(body ? { "content-type": "application/json" } : {}) },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!response.ok) throw new Error(`${method} ${path} returned ${response.status}`);
    return response.status === 204 ? null : response.json();
  };
}

/**
 * Runs people as Hocuspocus providers behind the delay proxy and agents over REST on one canvas.
 * Each round every actor adds a sticky. Then people move and delete, and agents edit and delete.
 * The run passes when every copy and `GET /stickies` agree within 10 s (ADR-0139).
 */
export async function runLoad(options: LoadOptions): Promise<LoadReport> {
  const size: LoadSize = {
    people: options.people ?? LOAD_PEOPLE,
    agents: options.agents ?? LOAD_AGENTS,
    rounds: options.rounds ?? LOAD_ROUNDS,
  };
  checkLoadOptions(size);
  if (!CANVAS_ID_PATTERN.test(options.canvasId)) throw new RangeError("canvasId must match ^[a-z0-9-]{1,64}$");
  const hopDelayMs = options.hopDelayMs ?? LOAD_HOP_DELAY_MS;
  const rest = restClient(options.apiUrl, options.canvasId);

  const target = new URL(options.url);
  const proxy = await startDelayProxy({ targetHost: target.hostname, targetPort: Number(target.port), delayMs: hopDelayMs });
  const providers: HocuspocusProvider[] = [];
  try {
    for (let i = 0; i < size.people; i++) {
      const provider = new HocuspocusProvider({ url: proxy.url, name: options.canvasId, token: options.token });
      providers.push(provider);
      // The first person claims the canvas, so it owns the canvas before the others join.
      if (i === 0) await whenSynced(provider);
    }
    await Promise.all(providers.map(whenSynced));
    const docs = providers.map((provider) => provider.document);

    const owner = await options.token();
    const agentTokens: string[] = [];
    for (let i = 0; i < size.agents; i++) {
      const issued = (await rest("POST", "/agent-tokens", owner, {
        name: `load-agent-${i}`,
        role: "editor",
        expiresInDays: 1,
      })) as { token: string };
      agentTokens.push(issued.token);
    }

    const personSamples: number[] = [];
    const agentSamples: number[] = [];
    const personIds: string[][] = docs.map(() => []);
    const agentIds: string[][] = agentTokens.map(() => []);

    for (let round = 0; round < size.rounds; round++) {
      const people = docs.map(async (doc, p) => {
        const startedAt = performance.now();
        const sticky = addSticky(doc, { kind: "domain-event", text: `person-${p}-${round}`, x: 200 * p, y: 120 * round });
        personIds[p]!.push(sticky.id);
        const others = docs.filter((_, k) => k !== p);
        if (others.length > 0) personSamples.push((await whenAllSee(others, sticky.id, SYNC_TIMEOUT_MS)) - startedAt);
      });
      const agents = agentTokens.map(async (bearer, a) => {
        const startedAt = performance.now();
        const sticky = (await rest("POST", "/stickies", bearer, {
          kind: "command",
          text: `agent-${a}-${round}`,
          x: 200 * a,
          y: -120 * (round + 1),
        })) as StickyView;
        agentIds[a]!.push(sticky.id);
        agentSamples.push((await whenAllSee(docs, sticky.id, SYNC_TIMEOUT_MS)) - startedAt);
      });
      await Promise.all([...people, ...agents]);
    }

    // Edits from both sides at once: people move their newest sticky and delete their first.
    // Agents rename their newest sticky and delete their first.
    const edits = [
      ...docs.map(async (doc, p) => {
        const ids = personIds[p]!;
        updateSticky(doc, ids[ids.length - 1]!, { x: 200 * p + 17, y: -7 });
        if (ids.length > 1) deleteSticky(doc, ids[0]!);
      }),
      ...agentTokens.map(async (bearer, a) => {
        const ids = agentIds[a]!;
        await rest("PATCH", `/stickies/${ids[ids.length - 1]}`, bearer, { text: `agent-${a}-edited` });
        if (ids.length > 1) await rest("DELETE", `/stickies/${ids[0]}`, bearer);
      }),
    ];
    await Promise.all(edits);
    const lastWriteAt = performance.now();

    let convergedMs: number | null = null;
    let mismatches = docs.length;
    let reference: StickyView[] = [];
    while (performance.now() - lastWriteAt < CONVERGE_WITHIN_MS) {
      reference = (await rest("GET", "/stickies", owner)) as StickyView[];
      mismatches = diffCanvases(reference, docs.map((doc) => listStickies(doc))).length;
      if (mismatches === 0) {
        convergedMs = performance.now() - lastWriteAt;
        break;
      }
      await new Promise((resolve) => setTimeout(resolve, 100));
    }

    return {
      ...size,
      hopDelayMs,
      targetP95Ms: LOAD_TARGET_P95_MS,
      person: summarise(personSamples),
      agent: summarise(agentSamples),
      stickies: reference.length,
      convergedMs,
      mismatches,
      pass: convergedMs !== null,
      host: `${os.hostname()}, ${os.cpus().length} CPUs`,
    };
  } finally {
    for (const provider of providers) provider.destroy();
    await proxy.close();
  }
}
