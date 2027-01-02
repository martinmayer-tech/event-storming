import * as Y from "yjs";
import {
  CANVAS_ROOT,
  CONNECTORS_ROOT,
  FRAMES_ROOT,
  ITEMS_ROOT,
  LANES_ROOT,
  MAX_CANVAS_CONNECTORS,
  MAX_CANVAS_FRAMES,
  MAX_CANVAS_ITEMS,
  MAX_CANVAS_LANES,
  MAX_CANVAS_PEOPLE,
  MAX_MOVE_RECORDS,
  MOVES_ROOT,
  PEOPLE_ROOT,
  PINS_ROOT,
  REACTIONS_ROOT,
  STICKIES_ROOT,
  VOTES_ROOT,
  WORKSHOP_ROOT,
  WORKSHOP_ROOTS,
  checkChangedMoves,
  checkChangedWorkshop,
  checkChangedObjects,
  checkChangedStickies,
  exceedsCanvasCap,
  stickiesOf,
} from "@event-storming/board-model";
import type { Logger } from "./index";

/**
 * The update check (ADR-0020, REQ-004). Each loaded canvas keeps a shadow document that mirrors
 * the live one. A candidate update applies to the shadow first, and the check reads only the
 * stickies and roots that it changed. A refusal leaves the live document untouched.
 * The check also reads the `canvas` root, which holds the phase (ADR-0024), and the lanes, frames,
 * and connectors roots of ADR-0190 and the items root of ADR-0240, entry by entry.
 */

/** The board object roots of ADR-0190, each with its cap and the words of its refusal. */
const OBJECT_ROOTS: ReadonlyArray<{ name: string; cap: number; what: string }> = [
  { name: LANES_ROOT, cap: MAX_CANVAS_LANES, what: "lanes" },
  { name: FRAMES_ROOT, cap: MAX_CANVAS_FRAMES, what: "frames" },
  { name: CONNECTORS_ROOT, cap: MAX_CANVAS_CONNECTORS, what: "connectors" },
  // The items of ADR-0240: shapes, strokes, free text, and plain stickies.
  { name: ITEMS_ROOT, cap: MAX_CANVAS_ITEMS, what: "items" },
  // The workshop roots of ADR-0191. The workshop root holds a few fixed keys, which its check names.
  { name: WORKSHOP_ROOT, cap: 16, what: "workshop keys" },
  { name: VOTES_ROOT, cap: MAX_CANVAS_PEOPLE, what: "ballots" },
  { name: PINS_ROOT, cap: MAX_CANVAS_PEOPLE, what: "pin lists" },
  { name: PEOPLE_ROOT, cap: MAX_CANVAS_PEOPLE, what: "people" },
  // The reactions root of ADR-0206, one entry per person.
  { name: REACTIONS_ROOT, cap: MAX_CANVAS_PEOPLE, what: "reaction entries" },
  // The move records of ADR-0202. Only the server writes one, and a person's undo deletes it.
  { name: MOVES_ROOT, cap: MAX_MOVE_RECORDS, what: "move records" },
];

/**
 * Who may change a move record (ADR-0202). The server's REST writes carry no writer and may write
 * one. A live connection may only delete one, which the History panel's undo does.
 */
function movesWriterRule(doc: Y.Doc, keys: ReadonlySet<string>, writer: Writer | undefined): string | null {
  if (!writer) return null;
  const moves = doc.getMap(MOVES_ROOT);
  for (const key of keys) if (moves.has(key)) return "only the server writes move records";
  return null;
}

const WORKSHOP_ROOT_NAMES: ReadonlySet<string> = new Set(WORKSHOP_ROOTS);

/** The person or agent behind a live connection, as `onAuthenticate` verified them. */
export interface Writer {
  subject: string;
  role: string;
}

/**
 * Who may change which workshop key (ADR-0191). Only an owner changes the workshop root. A person
 * changes only their own ballot, pins, and reactions, and an owner may clear any ballot. No viewer
 * reacts (ADR-0206). Only the server writes the people. A REST change has no writer here, so it may
 * not touch a workshop root at all.
 */
function writerRule(doc: Y.Doc, root: string, keys: ReadonlySet<string>, writer: Writer | undefined): string | null {
  if (!writer) return `${root} changes only over a live connection, never through the workshop REST routes`;
  if (root === WORKSHOP_ROOT) return writer.role === "owner" ? null : "only an owner changes the workshop";
  if (root === PEOPLE_ROOT) return "only the server writes the people";
  // A viewer's connection is read-only. The rule holds even if a role and a connection disagree (ADR-0206).
  if (root === REACTIONS_ROOT && writer.role === "viewer") return "a viewer gives no reactions";
  for (const key of keys) {
    if (key === writer.subject) continue;
    if (root === VOTES_ROOT && writer.role === "owner" && !doc.getMap(root).has(key)) continue;
    if (root === VOTES_ROOT) return "ballot belongs to another person";
    return root === REACTIONS_ROOT ? "reactions belong to another person" : "pins belong to another person";
  }
  return null;
}

/** The document close reason a refused connection gets. */
export const INVALID_UPDATE_REASON = "invalid-update";

/** y-protocols sync message types that carry document content. */
const SYNC_STEP_2 = 1;
const SYNC_UPDATE = 2;
/** A rule can name an attacker-chosen root, so the log keeps a bounded prefix. */
const MAX_RULE_LENGTH = 200;

export interface LoadPayload {
  documentName: string;
  document: Y.Doc;
}

export interface SyncPayload {
  type: number;
  payload: Uint8Array;
  documentName: string;
  document: Y.Doc;
  connection: { readOnly: boolean };
  context?: unknown;
}

export interface UpdateCheck {
  afterLoadDocument: (data: LoadPayload) => Promise<void>;
  afterUnloadDocument: (data: { documentName: string }) => Promise<void>;
  /** Throws `{ reason: "invalid-update" }` for a refused SyncStep2 or Update message. */
  beforeSync: (data: SyncPayload) => Promise<void>;
  /**
   * Checks a REST change against the shadow of a loaded canvas. Returns null for a pass, and the
   * shadow then holds the change. Returns the failed rule for a refusal. Throws for a canvas that
   * is not loaded.
   */
  checkUpdate: (documentName: string, update: Uint8Array, subject?: string) => string | null;
  /** The canvases that hold a shadow, for tests and diagnostics. */
  loadedCanvases: () => string[];
}

/** The shared type class that Yjs uses as the key of `Transaction.changed`. */
type SharedType = Y.Transaction["changed"] extends Map<infer K, unknown> ? K : never;

interface ChangeSet {
  roots: Set<string>;
  keys: Set<string>;
  /** The changed entry keys of each board object root (ADR-0190). */
  objectKeys: Map<string, Set<string>>;
  /** A forged update can put list content in a board object root, which holds no key. */
  objectListContent: boolean;
  /** A forged update can put list content in the stickies map, which holds no key. */
  listContent: boolean;
  /** A forged update can put list content in the canvas map, which holds no key. */
  canvasListContent: boolean;
}

function rootName(doc: Y.Doc, type: SharedType): string {
  for (const [name, root] of doc.share) {
    if (root === type) return name;
  }
  return "unnamed root";
}

/**
 * Maps every type a transaction changed to a root name or a sticky key. An edit to an existing
 * sticky changes its nested map, so the walk climbs to the child of the stickies map.
 */
function collectChanges(
  doc: Y.Doc,
  stickies: SharedType,
  canvas: SharedType,
  objects: ReadonlyMap<SharedType, string>,
  tr: Y.Transaction,
): ChangeSet {
  const changes: ChangeSet = {
    roots: new Set(),
    keys: new Set(),
    objectKeys: new Map(),
    objectListContent: false,
    listContent: false,
    canvasListContent: false,
  };
  /** Records one changed key of a keyed root: the stickies or a board object root. */
  const note = (root: SharedType, key: string | null) => {
    if (root === stickies) {
      changes.roots.add(STICKIES_ROOT);
      if (key === null) changes.listContent = true;
      else changes.keys.add(key);
      return;
    }
    const name = objects.get(root) ?? "unnamed root";
    changes.roots.add(name);
    if (key === null) {
      changes.objectListContent = true;
      return;
    }
    let keys = changes.objectKeys.get(name);
    if (!keys) changes.objectKeys.set(name, (keys = new Set()));
    keys.add(key);
  };
  const keyed = (type: SharedType | null) => type === stickies || (type !== null && objects.has(type));
  for (const [type, keys] of tr.changed) {
    if (type === canvas && keys.has(null)) changes.canvasListContent = true;
    if (keyed(type)) {
      for (const key of keys) note(type, key);
      continue;
    }
    let child = type;
    while (child._item !== null && !keyed(child._item.parent as SharedType)) {
      child = child._item.parent as SharedType;
    }
    if (child._item === null) {
      changes.roots.add(rootName(doc, child));
      continue;
    }
    note(child._item.parent as SharedType, child._item.parentSub);
  }
  return changes;
}

/** A shadow copy of one live canvas document. */
class Shadow {
  private doc!: Y.Doc;
  private stickies!: SharedType;
  private canvas!: SharedType;
  /** The board object roots of the shadow, by type (ADR-0190). */
  private objects = new Map<SharedType, string>();
  private readonly mirror = (update: Uint8Array) => {
    Y.applyUpdate(this.doc, update);
  };

  constructor(readonly live: Y.Doc) {
    this.rebuild();
    live.on("update", this.mirror);
  }

  /** Copies the live document, pending changes included. */
  rebuild(): void {
    this.doc?.destroy();
    this.doc = new Y.Doc();
    // Define the root types before any update applies (quirk Q1).
    this.stickies = this.doc.getMap(STICKIES_ROOT) as unknown as SharedType;
    this.canvas = this.doc.getMap(CANVAS_ROOT) as unknown as SharedType;
    this.objects = new Map(
      OBJECT_ROOTS.map(({ name }) => [this.doc.getMap(name) as unknown as SharedType, name] as const),
    );
    Y.applyUpdate(this.doc, Y.encodeStateAsUpdate(this.live));
  }

  /** Applies the update to the shadow and checks what it changed. Rebuilds after a refusal. */
  check(update: Uint8Array, writer?: Writer): string | null {
    let rule: string | null = null;
    try {
      this.doc.transact((tr) => {
        Y.applyUpdate(this.doc, update);
        // The nested applyUpdate joins this transaction, so tr.changed holds its changes.
        // The shadow cannot check an update that waits on a missing change. A well-behaved client
        // never sends one, because every change reaches the server in order (S-001, S-002).
        if (this.doc.store.pendingStructs !== null || this.doc.store.pendingDs !== null) {
          rule = "update waits on missing changes";
          return;
        }
        const changes = collectChanges(this.doc, this.stickies, this.canvas, this.objects, tr);
        if (changes.listContent) rule = "stickies holds list content";
        else if (changes.canvasListContent) rule = "canvas holds list content";
        else if (changes.objectListContent) rule = "board object root holds list content";
        else rule = checkChangedStickies(this.doc, changes.keys, changes.roots);
        for (const [root, keys] of changes.objectKeys) {
          if (rule !== null) break;
          if (WORKSHOP_ROOT_NAMES.has(root)) {
            rule = checkChangedWorkshop(this.doc, root, keys) ?? writerRule(this.doc, root, keys, writer);
          } else if (root === MOVES_ROOT) {
            rule = checkChangedMoves(this.doc, keys) ?? movesWriterRule(this.doc, keys, writer);
          } else {
            rule = checkChangedObjects(this.doc, root, keys);
          }
        }
        // A change inside one sticky leaves the count alone, so only a change of the map counts.
        if (rule === null && tr.changed.has(this.stickies) && this.growsPastCap()) rule = "canvas is full";
        if (rule === null) rule = this.objectCapRule(tr);
      });
    } catch {
      rule = "malformed update";
    }
    if (rule !== null) this.rebuild();
    return rule;
  }

  /** Names the first board object root that this change took past its cap and past the live size. */
  private objectCapRule(tr: Y.Transaction): string | null {
    for (const [type, name] of this.objects) {
      if (!tr.changed.has(type)) continue;
      const root = OBJECT_ROOTS.find((entry) => entry.name === name);
      const size = this.doc.getMap(name).size;
      if (root && size > root.cap && size > (this.live.share.has(name) ? this.live.getMap(name).size : 0)) return `canvas holds too many ${root.what}`;
    }
    return null;
  }

  /** Holds when the shadow is over the cap and larger than the live document (ADR-0151). */
  private growsPastCap(): boolean {
    return exceedsCanvasCap(this.doc, 0) && stickiesOf(this.doc).size > stickiesOf(this.live).size;
  }

  detach(): void {
    this.live.off("update", this.mirror);
    this.doc.destroy();
  }
}

function subjectOf(context: unknown): string | undefined {
  const subject = (context as { subject?: unknown } | null | undefined)?.subject;
  return typeof subject === "string" ? subject : undefined;
}

/** The writer of a live connection, from its verified context. */
function writerOf(context: unknown): Writer | undefined {
  const subject = subjectOf(context);
  const role = (context as { role?: unknown } | null | undefined)?.role;
  return subject !== undefined && typeof role === "string" ? { subject, role } : undefined;
}

export function createUpdateCheck(options: { log: Logger }): UpdateCheck {
  const { log } = options;
  const shadows = new Map<string, Shadow>();

  function load(documentName: string, document: Y.Doc): Shadow {
    shadows.get(documentName)?.detach();
    const shadow = new Shadow(document);
    shadows.set(documentName, shadow);
    return shadow;
  }

  function refuse(canvasId: string, reason: string, rule: string, subject?: string): void {
    // Never log the payload: the rule alone names the refusal.
    log({
      event: "update-refused",
      canvasId,
      ...(subject !== undefined ? { subject } : {}),
      reason,
      rule: rule.slice(0, MAX_RULE_LENGTH),
    });
  }

  return {
    async afterLoadDocument({ documentName, document }) {
      load(documentName, document);
    },
    async afterUnloadDocument({ documentName }) {
      shadows.get(documentName)?.detach();
      shadows.delete(documentName);
    },
    async beforeSync({ type, payload, documentName, document, connection, context }) {
      // SyncStep1 carries a state vector. A read-only connection never changes the live document.
      if ((type !== SYNC_STEP_2 && type !== SYNC_UPDATE) || connection.readOnly) return;
      let shadow = shadows.get(documentName);
      if (shadow?.live !== document) shadow = load(documentName, document);
      const rule = shadow.check(payload, writerOf(context));
      if (rule === null) return;
      refuse(documentName, INVALID_UPDATE_REASON, rule, subjectOf(context));
      // Hocuspocus closes the document with this reason. Never throw null or a string (quirk Q2).
      throw { reason: INVALID_UPDATE_REASON };
    },
    checkUpdate(documentName, update, subject) {
      const shadow = shadows.get(documentName);
      if (!shadow) throw new Error(`canvas ${documentName} is not loaded`);
      const rule = shadow.check(update);
      if (rule !== null) refuse(documentName, "invalid-sticky", rule, subject);
      return rule;
    },
    loadedCanvases: () => [...shadows.keys()],
  };
}
