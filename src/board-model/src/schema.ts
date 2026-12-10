import * as Y from "yjs";
import {
  MAX_STICKY_TEXT_LENGTH,
  isStickyKind,
  stickiesOf,
  type StickyInput,
  type StickyPatch,
} from "./index";

/**
 * The shared schema check for changed stickies (ADR-0003, ADR-0020).
 * The sync server runs it on each Yjs update and each REST write.
 * Each check returns null for a pass, or a short reason for a refusal.
 * A reason never quotes sticky text.
 */

/** The only root a canvas document holds (ADR-0003). */
export const STICKIES_ROOT = "stickies";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const INPUT_FIELDS = ["text", "kind", "x", "y"] as const;

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function textReason(text: unknown): string | null {
  if (typeof text !== "string") {
    return "text is not a string";
  }
  if (text.length > MAX_STICKY_TEXT_LENGTH) {
    return `text exceeds ${MAX_STICKY_TEXT_LENGTH} characters`;
  }
  return null;
}

function coordinateReason(name: "x" | "y", value: unknown): string | null {
  return isFiniteNumber(value) ? null : `${name} is not a finite number`;
}

/** The only fields a sticky map may hold (ADR-0003). */
const STICKY_FIELDS: ReadonlySet<string> = new Set(["id", "kind", "text", "x", "y", "createdAt"]);

/**
 * Checks one sticky value against its key. A sticky with no kind passes
 * and reads as domain-event (ADR-0007). A field outside ADR-0003 fails,
 * so no writer can store unbounded extra data (security finding S-005).
 */
export function checkStickyValue(key: string, value: unknown): string | null {
  if (!(value instanceof Y.Map)) {
    return "sticky value is not a map";
  }
  if (!UUID_PATTERN.test(key)) {
    return "sticky key is not a UUID";
  }
  if (value.get("id") !== key) {
    return "sticky id differs from its key";
  }
  for (const field of value.keys()) {
    if (!STICKY_FIELDS.has(field)) {
      return `field ${field.slice(0, 64)} is not part of a sticky`;
    }
  }
  if (value.has("kind") && !isStickyKind(value.get("kind"))) {
    return "kind is not one of STICKY_KINDS";
  }
  const reason =
    textReason(value.get("text")) ??
    coordinateReason("x", value.get("x")) ??
    coordinateReason("y", value.get("y"));
  if (reason !== null) {
    return reason;
  }
  const createdAt: unknown = value.get("createdAt");
  if (!isFiniteNumber(createdAt) || createdAt < 0) {
    return "createdAt is not a finite number of 0 or more";
  }
  return null;
}

/** Refuses any root name other than stickies. Reads every root of the document by default. */
export function checkRoots(
  doc: Y.Doc,
  roots: Iterable<string> = doc.share.keys(),
): string | null {
  for (const root of roots) {
    if (root !== STICKIES_ROOT) {
      return `root ${root} is not allowed`;
    }
  }
  return null;
}

/**
 * Checks the roots, then only the given sticky keys. A key that the
 * stickies map no longer holds is a deleted sticky and passes.
 * Returns the first reason, or null.
 */
export function checkChangedStickies(
  doc: Y.Doc,
  changedKeys: Iterable<string>,
  roots?: Iterable<string>,
): string | null {
  const rootReason = checkRoots(doc, roots);
  if (rootReason !== null) {
    return rootReason;
  }
  const stickies = stickiesOf(doc);
  for (const key of changedKeys) {
    if (!stickies.has(key)) {
      continue;
    }
    const reason = checkStickyValue(key, stickies.get(key));
    if (reason !== null) {
      return reason;
    }
  }
  return null;
}

/** Signals a REST sticky body that breaks the schema. The sync server maps it to 400 invalid-sticky. */
export class StickyInputError extends Error {
  readonly reason: string;

  constructor(reason: string) {
    super(reason);
    this.name = "StickyInputError";
    this.reason = reason;
  }
}

function fail(reason: string | null): void {
  if (reason !== null) {
    throw new StickyInputError(reason);
  }
}

function readBody(body: unknown): Record<string, unknown> {
  if (!isPlainObject(body)) {
    throw new StickyInputError("body is not an object");
  }
  for (const key of Object.keys(body)) {
    if (!(INPUT_FIELDS as readonly string[]).includes(key)) {
      throw new StickyInputError(`unknown field ${key}`);
    }
  }
  return body;
}

function kindReason(kind: unknown): string | null {
  return isStickyKind(kind) ? null : "kind is not one of STICKY_KINDS";
}

/** Parses a create body: text, x, y, and an optional kind, with no other keys. */
export function parseStickyInput(body: unknown): StickyInput {
  const fields = readBody(body);
  const { text, kind, x, y } = fields;
  fail(textReason(text));
  if ("kind" in fields) {
    fail(kindReason(kind));
  }
  fail(coordinateReason("x", x));
  fail(coordinateReason("y", y));
  const input: StickyInput = {
    text: text as string,
    x: x as number,
    y: y as number,
  };
  if ("kind" in fields) {
    input.kind = kind as StickyInput["kind"];
  }
  return input;
}

/** Parses a patch body: any non-empty subset of text, kind, x, and y, with no other keys. */
export function parseStickyPatch(body: unknown): StickyPatch {
  const fields = readBody(body);
  if (Object.keys(fields).length === 0) {
    throw new StickyInputError("patch is empty");
  }
  const patch: StickyPatch = {};
  if ("text" in fields) {
    fail(textReason(fields.text));
    patch.text = fields.text as string;
  }
  if ("kind" in fields) {
    fail(kindReason(fields.kind));
    patch.kind = fields.kind as StickyPatch["kind"];
  }
  for (const name of ["x", "y"] as const) {
    if (name in fields) {
      fail(coordinateReason(name, fields[name]));
      patch[name] = fields[name] as number;
    }
  }
  return patch;
}
