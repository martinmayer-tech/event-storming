import * as Y from "yjs";

export const MAX_STICKY_TEXT_LENGTH = 500;

export type StickyInput = {
  text: string;
  x: number;
  y: number;
};

export type Sticky = StickyInput & {
  id: string;
  createdAt: number;
};

function stickiesOf(doc: Y.Doc): Y.Map<Y.Map<unknown>> {
  return doc.getMap<Y.Map<unknown>>("stickies");
}

export function addSticky(doc: Y.Doc, input: StickyInput): Sticky {
  if (input.text.length > MAX_STICKY_TEXT_LENGTH) {
    throw new RangeError(
      `Sticky text exceeds ${MAX_STICKY_TEXT_LENGTH} characters`,
    );
  }
  if (!Number.isFinite(input.x) || !Number.isFinite(input.y)) {
    throw new RangeError("Sticky coordinates must be finite numbers");
  }

  const sticky: Sticky = {
    id: crypto.randomUUID(),
    text: input.text,
    x: input.x,
    y: input.y,
    createdAt: Date.now(),
  };

  doc.transact(() => {
    const entry = new Y.Map<unknown>();
    entry.set("id", sticky.id);
    entry.set("text", sticky.text);
    entry.set("x", sticky.x);
    entry.set("y", sticky.y);
    entry.set("createdAt", sticky.createdAt);
    stickiesOf(doc).set(sticky.id, entry);
  });

  return sticky;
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

export function listStickies(doc: Y.Doc): Sticky[] {
  const result: Sticky[] = [];
  stickiesOf(doc).forEach((entry) => {
    result.push({
      id: entry.get("id") as string,
      text: entry.get("text") as string,
      x: entry.get("x") as number,
      y: entry.get("y") as number,
      createdAt: entry.get("createdAt") as number,
    });
  });
  return result.sort(compareStickies);
}
