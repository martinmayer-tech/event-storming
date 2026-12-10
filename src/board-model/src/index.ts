import * as Y from "yjs";

export const MAX_STICKY_TEXT_LENGTH = 500;

/** The eight sticky kind ids, in legend order (ADR-0006). */
export const STICKY_KINDS = [
  "domain-event",
  "command",
  "actor",
  "policy",
  "read-model",
  "external-system",
  "aggregate",
  "hotspot",
] as const;

export type StickyKind = (typeof STICKY_KINDS)[number];

/** The kind a sticky reads as when it holds no kind field (ADR-0007). */
export const DEFAULT_STICKY_KIND: StickyKind = "domain-event";

export type StickyInput = {
  text: string;
  kind?: StickyKind;
  x: number;
  y: number;
};

export type Sticky = {
  id: string;
  kind: StickyKind;
  text: string;
  x: number;
  y: number;
  createdAt: number;
};

export type StickyPatch = {
  text?: string;
  kind?: StickyKind;
  x?: number;
  y?: number;
};

const PATCH_FIELDS = ["text", "kind", "x", "y"] as const;

/** Internal accessor shared with canvasJson. */
export function stickiesOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>("stickies");
}

export function isStickyKind(value: unknown): value is StickyKind {
  return (STICKY_KINDS as readonly unknown[]).includes(value);
}

/** Throws a RangeError for any given field that breaks a sticky rule. */
function assertValidFields(patch: StickyPatch): void {
  if (patch.kind !== undefined && !isStickyKind(patch.kind)) {
    throw new RangeError("Sticky kind is not one of STICKY_KINDS");
  }
  if (patch.text !== undefined && patch.text.length > MAX_STICKY_TEXT_LENGTH) {
    throw new RangeError(
      `Sticky text exceeds ${MAX_STICKY_TEXT_LENGTH} characters`,
    );
  }
  for (const coordinate of [patch.x, patch.y]) {
    if (coordinate !== undefined && !Number.isFinite(coordinate)) {
      throw new RangeError("Sticky coordinates must be finite numbers");
    }
  }
}

export function addSticky(doc: Y.Doc, input: StickyInput): Sticky {
  assertValidFields(input);

  const sticky: Sticky = {
    id: crypto.randomUUID(),
    kind: input.kind ?? DEFAULT_STICKY_KIND,
    text: input.text,
    x: input.x,
    y: input.y,
    createdAt: Date.now(),
  };

  stickiesOf(doc).set(sticky.id, new Y.Map<unknown>(Object.entries(sticky)));

  return sticky;
}

/**
 * Sets each patch field whose value differs, in one transaction.
 * Returns false and writes nothing for an unknown id.
 */
export function updateSticky(
  doc: Y.Doc,
  id: string,
  patch: StickyPatch,
): boolean {
  assertValidFields(patch);

  const sticky = stickiesOf(doc).get(id);
  if (sticky === undefined) {
    return false;
  }

  const changed = PATCH_FIELDS.filter(
    (field) => patch[field] !== undefined && sticky.get(field) !== patch[field],
  );
  if (changed.length > 0) {
    doc.transact(() => {
      for (const field of changed) {
        sticky.set(field, patch[field]);
      }
    });
  }

  return true;
}

/** Removes the sticky. Returns false for an unknown id. */
export function deleteSticky(doc: Y.Doc, id: string): boolean {
  const stickies = stickiesOf(doc);
  if (!stickies.has(id)) {
    return false;
  }
  stickies.delete(id);
  return true;
}

/** Orders by creation time, then by id so ties are deterministic. */
function compareStickies(a: Sticky, b: Sticky): number {
  if (a.createdAt !== b.createdAt) {
    return a.createdAt - b.createdAt;
  }
  if (a.id === b.id) {
    return 0;
  }
  return a.id < b.id ? -1 : 1;
}

function readSticky(entry: Y.Map<unknown>): Sticky {
  const sticky = entry.toJSON() as Sticky;
  return isStickyKind(sticky.kind)
    ? sticky
    : { ...sticky, kind: DEFAULT_STICKY_KIND };
}

export function listStickies(doc: Y.Doc): Sticky[] {
  return Array.from(stickiesOf(doc).values(), readSticky).sort(
    compareStickies,
  );
}

export * from "./canvasJson";
export * from "./schema";
