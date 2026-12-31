import {
  lockHolders,
  parseCursor,
  parseLiveUser,
  parseStampedEditing,
  parseVoiceSpot,
  type EditMode,
  type LiveCursor,
  type LiveEditing,
  type LiveUser,
  type LockClaim,
  type StampedEditing,
  type VoiceSpot,
} from "@event-storming/board-model";
import { authorColour } from "./authorColour";

/**
 * The other pages on a board, as their awareness states show them (ADR-0209). The server stamps
 * each state with the verified user, so the page never trusts a name a page sent.
 */

/** A cursor that has not moved for this long hides, as a pointer at rest says nothing. */
export const CURSOR_IDLE_MS = 5000;

/** Another page on the board. */
export interface RemotePeer {
  clientId: number;
  user: LiveUser;
  /** The person's colour, the same as their author colour (ADR-0191). */
  colour: string;
  cursor: LiveCursor | null;
  /** When the cursor last moved, on this page's clock. */
  cursorAt: number;
  editing: StampedEditing | null;
  /** The peer's voice icon while they are in nearby voice, or null (ADR-0218). */
  voice: VoiceSpot | null;
  /** When this page last heard from the peer, on its own clock. */
  seenAt: number;
}

/** The part of a y-protocols awareness the page reads. */
export interface AwarenessView {
  clientID: number;
  getStates(): Map<number, Record<string, unknown>>;
  meta: Map<number, { lastUpdated: number }>;
}

function sameCursor(a: LiveCursor | null, b: LiveCursor | null): boolean {
  return a === b || (a !== null && b !== null && a.x === b.x && a.y === b.y);
}

/**
 * Reads the other pages from the awareness. A state with no stamped user, as from an older server,
 * shows nothing. The previous read keeps each cursor's move time.
 */
export function readPeers(
  awareness: AwarenessView,
  previous: ReadonlyMap<number, RemotePeer>,
  now: number,
): Map<number, RemotePeer> {
  const peers = new Map<number, RemotePeer>();
  for (const [clientId, state] of awareness.getStates()) {
    if (clientId === awareness.clientID) continue;
    const user = parseLiveUser(state.user);
    if (!user) continue;
    const cursor = parseCursor(state.cursor) ?? null;
    const editing = parseStampedEditing(state.editing) ?? null;
    const before = previous.get(clientId);
    const cursorAt = before && sameCursor(before.cursor, cursor) ? before.cursorAt : now;
    const seenAt = awareness.meta.get(clientId)?.lastUpdated ?? now;
    const voice = parseVoiceSpot(state.voice) ?? null;
    peers.set(clientId, { clientId, user, colour: authorColour(user.id), cursor, cursorAt, editing, voice, seenAt });
  }
  return peers;
}

/** A sticky that another person holds. */
export interface RemoteHold {
  stickyId: string;
  name: string;
  colour: string;
  mode: EditMode;
}

/** This page's own edit, with the server time it began once the server has said so. */
export interface OwnEdit {
  clientId: number;
  editing: LiveEditing;
  since: number | null;
}

/**
 * Gives every sticky that another person holds, by lower-case id. Another tab of the same person holds nothing. This page's own edit takes part
 * in the rule once its start time is known, so the earlier edit wins on every page alike.
 */
export function remoteHolds(peers: Iterable<RemotePeer>, own: OwnEdit | null, now: number, self: LiveUser): Map<string, RemoteHold> {
  const claims: LockClaim[] = [];
  const colours = new Map<number, string>();
  for (const peer of peers) {
    // The same person in another tab never locks this one out, as with their own REST calls (ADR-0209).
    if (!peer.editing || (self.id !== "" && peer.user.id === self.id)) continue;
    claims.push({ clientId: peer.clientId, user: peer.user, editing: peer.editing, seenAt: peer.seenAt });
    colours.set(peer.clientId, peer.colour);
  }
  // Until the server names the start, this page counts as first, so its own edit never closes early.
  if (own) claims.push({ clientId: own.clientId, user: self, editing: { ...own.editing, since: own.since ?? Number.NEGATIVE_INFINITY }, seenAt: now });
  const holds = new Map<string, RemoteHold>();
  for (const [stickyId, holder] of lockHolders(claims, now)) {
    if (own && holder.clientId === own.clientId) continue;
    holds.set(stickyId, { stickyId, name: holder.user.name, colour: colours.get(holder.clientId) ?? authorColour(holder.user.id), mode: holder.mode });
  }
  return holds;
}

/** The cursors on show: those that moved within the idle time. */
export function shownCursors(peers: Iterable<RemotePeer>, now: number): RemotePeer[] {
  return [...peers].filter((peer) => peer.cursor !== null && now - peer.cursorAt <= CURSOR_IDLE_MS);
}

/** A short key of the holds, so the page renders again only when one changes. */
export function holdsKey(holds: ReadonlyMap<string, RemoteHold>): string {
  return [...holds.values()].map((hold) => `${hold.stickyId}:${hold.name}:${hold.colour}:${hold.mode}`).sort().join("|");
}

/** The words a person and a screen reader get for a held sticky. */
export function holdMessage(hold: Pick<RemoteHold, "name" | "mode">): string {
  const doing = hold.mode === "drag" ? "moving" : hold.mode === "add" ? "adding" : "editing";
  return `Locked: ${hold.name} is ${doing} this sticky`;
}

/** The part of a canvas session that the cursor feed and the holds read. */
export interface PeerSource {
  peers?(): ReadonlyMap<number, RemotePeer>;
  onPeers?(listener: () => void): () => void;
}

/** How often the page looks again for cursors gone idle and locks run out. */
export const PEER_SWEEP_MS = 1000;

/**
 * A feed of the cursors on show, for the scene's layer (ADR-0209). It reads the peers on each change
 * and once a second, so an idle cursor hides with no new update.
 */
export function createCursorFeed(source: PeerSource, now: () => number = Date.now) {
  return {
    subscribe(listener: (cursors: Array<{ clientId: number; name: string; colour: string; x: number; y: number }>) => void): () => void {
      const emit = () => {
        const peers = source.peers?.() ?? new Map<number, RemotePeer>();
        listener(
          shownCursors(peers.values(), now()).map((peer) => ({
            clientId: peer.clientId,
            name: peer.user.name,
            colour: peer.colour,
            x: peer.cursor!.x,
            y: peer.cursor!.y,
          })),
        );
      };
      const stop = source.onPeers?.(emit);
      const sweep = setInterval(emit, PEER_SWEEP_MS);
      emit();
      return () => {
        stop?.();
        clearInterval(sweep);
      };
    },
  };
}
