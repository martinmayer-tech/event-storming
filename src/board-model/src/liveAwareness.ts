import { MAX_COORDINATE } from "./index";

/**
 * The live awareness fields of ADR-0209: a cursor in board units, and the stickies a person adds,
 * edits, or drags. The sync server checks each field (ADR-0150) and stamps the verified name. The
 * app and the server read the same shapes and the same lock rule, so both agree on who holds a sticky.
 */

/** Each connection may send this many awareness updates in one window (ADR-0150, ADR-0209). */
export const AWARENESS_RATE_LIMIT = 40;
export const AWARENESS_RATE_WINDOW_MS = 10_000;

/**
 * A lock lasts this long after its holder's last awareness update. A live page sends at least one
 * update every 4 s, so only a lost link or a stalled page lets a lock run out.
 */
export const LOCK_TIMEOUT_MS = 12_000;

/** The most stickies one edit field may hold, as for a group drag. */
export const MAX_EDITING_IDS = 100;

/** A sticky id in an edit field: the UUID of board-model, or an older stored key. */
const EDITING_ID = /^[A-Za-z0-9-]{1,64}$/;

/** What a person does to a held sticky. */
export const EDIT_MODES = ["add", "edit", "drag"] as const;
export type EditMode = (typeof EDIT_MODES)[number];

/** The longest name the server stamps, as for presence (ADR-0023). */
export const MAX_LIVE_NAME_LENGTH = 64;
/** The longest person id the server stamps: an OIDC subject or `agent:{tokenId}`. */
export const MAX_LIVE_ID_LENGTH = 200;

/** A pointer on the board, in board units. */
export interface LiveCursor {
  x: number;
  y: number;
}

/** The stickies a page holds, as the page sends them. */
export interface LiveEditing {
  ids: string[];
  mode: EditMode;
}

/** An edit as the server relays it, with the server time it began. */
export interface StampedEditing extends LiveEditing {
  since: number;
}

/** The verified person behind a relayed state, as the server stamps it. */
export interface LiveUser {
  id: string;
  name: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isCoordinate(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && Math.abs(value) <= MAX_COORDINATE;
}

function codePoints(text: string): number {
  return Array.from(text).length;
}

/** Reads a cursor field. Null means no cursor. Undefined means a bad shape. */
export function parseCursor(value: unknown): LiveCursor | null | undefined {
  if (value === null) return null;
  if (!isRecord(value) || !isCoordinate(value.x) || !isCoordinate(value.y)) return undefined;
  return { x: value.x, y: value.y };
}

/** Reads an edit field. Null means no edit. Undefined means a bad shape or size. */
export function parseEditing(value: unknown): LiveEditing | null | undefined {
  if (value === null) return null;
  if (!isRecord(value)) return undefined;
  const { ids, mode } = value;
  if (!EDIT_MODES.includes(mode as EditMode)) return undefined;
  if (!Array.isArray(ids) || ids.length === 0 || ids.length > MAX_EDITING_IDS) return undefined;
  if (!ids.every((id) => typeof id === "string" && EDITING_ID.test(id))) return undefined;
  return { ids: [...new Set(ids as string[])], mode: mode as EditMode };
}

/** Reads an edit field the server stamped. Undefined means none, or a bad shape. */
export function parseStampedEditing(value: unknown): StampedEditing | undefined {
  const editing = parseEditing(value);
  if (!editing || !isRecord(value) || typeof value.since !== "number" || !Number.isFinite(value.since)) return undefined;
  return { ...editing, since: value.since };
}

/** Reads the user field the server stamped. Undefined means a bad shape. */
export function parseLiveUser(value: unknown): LiveUser | undefined {
  if (!isRecord(value)) return undefined;
  const { id, name } = value;
  if (typeof id !== "string" || id.length === 0 || id.length > MAX_LIVE_ID_LENGTH) return undefined;
  if (typeof name !== "string" || name.length === 0 || codePoints(name) > MAX_LIVE_NAME_LENGTH) return undefined;
  return { id, name };
}

/** One page's edit, as a lock rule reads it. */
export interface LockClaim {
  clientId: number;
  user: LiveUser;
  editing: StampedEditing;
  /** When this reader last heard from the page, on its own clock. */
  seenAt: number;
}

/** The holder of one sticky. */
export interface LockHolder {
  clientId: number;
  user: LiveUser;
  mode: EditMode;
  since: number;
}

/** True when the claim was heard within the lock timeout. */
export function claimLive(claim: Pick<LockClaim, "seenAt">, now: number): boolean {
  return now - claim.seenAt <= LOCK_TIMEOUT_MS;
}

/**
 * Gives the holder of each held sticky, by lower-case id. The earliest edit wins a sticky, and the
 * lower client id breaks a tie. A claim past the lock timeout holds nothing.
 */
export function lockHolders(claims: Iterable<LockClaim>, now: number): Map<string, LockHolder> {
  const holders = new Map<string, LockHolder>();
  for (const claim of claims) {
    if (!claimLive(claim, now)) continue;
    const { clientId, user, editing } = claim;
    for (const id of editing.ids) {
      const key = id.toLowerCase();
      const current = holders.get(key);
      const earlier =
        !current || editing.since < current.since || (editing.since === current.since && clientId < current.clientId);
      if (earlier) holders.set(key, { clientId, user, mode: editing.mode, since: editing.since });
    }
  }
  return holders;
}
