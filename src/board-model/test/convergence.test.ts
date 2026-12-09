import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import {
  addSticky,
  deleteSticky,
  listStickies,
  STICKY_KINDS,
  updateSticky,
  type Sticky,
} from "../src/index";

// REQ-004, ADR-0018: a seeded run proves that every copy converges.
const DOCUMENTS = 5;
const OPERATIONS = 1000;
const DROP_RATE = 0.1;
const DUPLICATE_RATE = 0.1;
const REMOTE = "remote";

// A fixed list of 100 seeds keeps CI deterministic. A maintainer can add more.
const SEEDS = Array.from({ length: 100 }, (_, index) => index + 1);

/** Mulberry32: a small seeded generator. The same seed gives the same run. */
function mulberry32(seed: number): () => number {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Reads an index the caller knows exists. */
function at<T>(items: readonly T[], index: number): T {
  const item = items[index];
  if (item === undefined) throw new RangeError(`No item at index ${index}`);
  return item;
}

type Delivery = { to: number; update: Uint8Array };

type RunResult = {
  copies: Sticky[][];
  added: Set<string>;
  deleted: Set<string>;
};

/** Pins sticky ids and clocks so a failing seed replays exactly. */
function pinIdsAndClock(seed: number): void {
  let nextId = 0;
  const prefix = String(seed).padStart(6, "0");
  vi.spyOn(crypto, "randomUUID").mockImplementation(
    () =>
      `00000000-0000-4000-8000-${prefix}${String(nextId++).padStart(6, "0")}` as ReturnType<
        typeof crypto.randomUUID
      >,
  );
  let clock = 1_700_000_000_000;
  vi.spyOn(Date, "now").mockImplementation(() => clock++);
}

function createDocuments(): Y.Doc[] {
  return Array.from({ length: DOCUMENTS }, (_, index) => {
    const doc = new Y.Doc();
    doc.clientID = index + 1;
    return doc;
  });
}

/** Every pair exchanges updates by state vector, as a reconnect does. */
function exchangeStateVectors(docs: Y.Doc[]): void {
  for (const source of docs) {
    for (const target of docs) {
      if (source === target) continue;
      const missing = Y.encodeStateAsUpdate(
        source,
        Y.encodeStateVector(target),
      );
      Y.applyUpdate(target, missing, REMOTE);
    }
  }
}

function runSeed(seed: number): RunResult {
  pinIdsAndClock(seed);
  const random = mulberry32(seed);
  const pick = (n: number) => Math.floor(random() * n);
  const kind = () => at(STICKY_KINDS, pick(STICKY_KINDS.length));

  const docs = createDocuments();
  const queue: Delivery[] = [];
  const added = new Set<string>();
  const deleted = new Set<string>();

  // Only the author sends an update. Each other copy gets its own delivery.
  docs.forEach((doc, from) =>
    doc.on("update", (update: Uint8Array, origin: unknown) => {
      if (origin === REMOTE) return;
      for (let to = 0; to < DOCUMENTS; to++) {
        if (to !== from) queue.push({ to, update });
      }
    }),
  );

  // Delivers up to three queued updates in random order, with drops and duplicates.
  const deliverSome = () => {
    const count = pick(4);
    for (let n = 0; n < count && queue.length > 0; n++) {
      const delivery = at(queue.splice(pick(queue.length), 1), 0);
      if (random() < DROP_RATE) continue;
      Y.applyUpdate(at(docs, delivery.to), delivery.update, REMOTE);
      if (random() < DUPLICATE_RATE) queue.push(delivery);
    }
  };

  for (let op = 0; op < OPERATIONS; op++) {
    const doc = at(docs, pick(DOCUMENTS));
    const known = listStickies(doc);
    const roll = random();
    if (roll < 0.35 || known.length === 0) {
      const sticky = addSticky(doc, {
        text: `t${op}`,
        kind: kind(),
        x: pick(1000),
        y: pick(1000),
      });
      added.add(sticky.id);
    } else if (roll < 0.8) {
      const { id } = at(known, pick(known.length));
      const field = pick(3);
      if (field === 0) updateSticky(doc, id, { text: `e${op}` });
      else if (field === 1)
        updateSticky(doc, id, { x: pick(1000), y: pick(1000) });
      else updateSticky(doc, id, { kind: kind() });
    } else {
      const { id } = at(known, pick(known.length));
      deleteSticky(doc, id);
      deleted.add(id);
    }
    deliverSome();
  }

  // The link heals. Updates still in flight are lost, and the state vectors repair them.
  queue.length = 0;
  exchangeStateVectors(docs);

  const byId = (a: Sticky, b: Sticky) =>
    a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  const copies = docs.map((doc) => listStickies(doc).sort(byId));
  docs.forEach((doc) => doc.destroy());
  return { copies, added, deleted };
}

describe("req-004-convergence-proof", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it.each(SEEDS)(
    "AC-1, AC-2: seed %i converges on every copy and matches the oracle",
    (seed) => {
      const { copies, added, deleted } = runSeed(seed);
      const first = at(copies, 0);
      const others = copies.slice(1);

      others.forEach((copy, index) => {
        expect(
          copy,
          `seed ${seed}: copy ${index + 2} differs from copy 1`,
        ).toEqual(first);
      });

      const ids = first.map((sticky) => sticky.id);
      expect(new Set(ids).size, `seed ${seed}: a sticky id appears twice`).toBe(
        ids.length,
      );

      const expected = [...added].filter((id) => !deleted.has(id)).sort();
      expect(
        ids,
        `seed ${seed}: final ids differ from added minus deleted`,
      ).toEqual(expected);
    },
  );
});
