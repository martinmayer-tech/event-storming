import * as Y from "yjs";
import { CANVAS_ROOT, STICKIES_ROOT, checkChangedStickies, exceedsCanvasCap, stickiesOf } from "@event-storming/board-model";
import type { Logger } from "./index";

/**
 * The update check (ADR-0020, REQ-004). Each loaded canvas keeps a shadow document that mirrors
 * the live one. A candidate update applies to the shadow first, and the check reads only the
 * stickies and roots that it changed. A refusal leaves the live document untouched.
 * The check also reads the `canvas` root, which holds the phase (ADR-0024).
 */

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
  tr: Y.Transaction,
): ChangeSet {
  const changes: ChangeSet = {
    roots: new Set(),
    keys: new Set(),
    listContent: false,
    canvasListContent: false,
  };
  for (const [type, keys] of tr.changed) {
    if (type === canvas && keys.has(null)) changes.canvasListContent = true;
    if (type === stickies) {
      changes.roots.add(STICKIES_ROOT);
      for (const key of keys) {
        if (key === null) changes.listContent = true;
        else changes.keys.add(key);
      }
      continue;
    }
    let child = type;
    while (child._item !== null && child._item.parent !== stickies) {
      child = child._item.parent as SharedType;
    }
    if (child._item === null) {
      changes.roots.add(rootName(doc, child));
      continue;
    }
    changes.roots.add(STICKIES_ROOT);
    const key = child._item.parentSub;
    if (key === null) changes.listContent = true;
    else changes.keys.add(key);
  }
  return changes;
}

/** A shadow copy of one live canvas document. */
class Shadow {
  private doc!: Y.Doc;
  private stickies!: SharedType;
  private canvas!: SharedType;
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
    Y.applyUpdate(this.doc, Y.encodeStateAsUpdate(this.live));
  }

  /** Applies the update to the shadow and checks what it changed. Rebuilds after a refusal. */
  check(update: Uint8Array): string | null {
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
        const changes = collectChanges(this.doc, this.stickies, this.canvas, tr);
        if (changes.listContent) rule = "stickies holds list content";
        else if (changes.canvasListContent) rule = "canvas holds list content";
        else rule = checkChangedStickies(this.doc, changes.keys, changes.roots);
        // A change inside one sticky leaves the count alone, so only a change of the map counts.
        if (rule === null && tr.changed.has(this.stickies) && this.growsPastCap()) rule = "canvas is full";
      });
    } catch {
      rule = "malformed update";
    }
    if (rule !== null) this.rebuild();
    return rule;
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
      const rule = shadow.check(payload);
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
