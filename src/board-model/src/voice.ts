/**
 * The proximity voice range rules that the browser uses to pick its peers (0000025, ADR-0036).
 * A browser links to people in voice near its view centre and keeps a link a little further,
 * so a small pan at the edge does not drop and rebuild it.
 */
import { CHAT_RADIUS, isChatPoint, type ChatPoint } from "./chat";

/** A browser links to a peer within this many canvas units. It matches the chat radius. */
export const VOICE_LINK_RADIUS = CHAT_RADIUS;
/** A browser keeps a link until the peer is further away than this. */
export const VOICE_DROP_RADIUS = 1200;
/** The most links one browser holds. */
export const MAX_VOICE_LINKS = 6;

/** A person in voice, by peer id and view centre. */
export interface VoicePeerPoint {
  peerId: string;
  x: number;
  y: number;
}

/**
 * Returns the peer ids that a browser at `self` should link to. A linked peer stays eligible up to
 * `VOICE_DROP_RADIUS`, and any other peer up to `VOICE_LINK_RADIUS`. The result holds the nearest
 * `MAX_VOICE_LINKS` eligible peers, by distance and then peer id. A peer with a bad point or an
 * empty id never counts.
 */
export function chooseVoiceLinks(
  self: ChatPoint,
  peers: readonly VoicePeerPoint[],
  linked: ReadonlySet<string>,
): string[] {
  const eligible: { peerId: string; distance: number }[] = [];
  for (const peer of peers) {
    if (typeof peer.peerId !== "string" || peer.peerId.length === 0 || !isChatPoint(peer.x, peer.y)) continue;
    const distance = Math.hypot(peer.x - self.x, peer.y - self.y);
    const limit = linked.has(peer.peerId) ? VOICE_DROP_RADIUS : VOICE_LINK_RADIUS;
    if (distance <= limit) eligible.push({ peerId: peer.peerId, distance });
  }
  eligible.sort((a, b) => a.distance - b.distance || (a.peerId < b.peerId ? -1 : a.peerId > b.peerId ? 1 : 0));
  return eligible.slice(0, MAX_VOICE_LINKS).map((peer) => peer.peerId);
}

/** Holds when `selfId` sorts before `peerId`. That side sends the offer, so both never offer at once. */
export function isVoiceOfferer(selfId: string, peerId: string): boolean {
  return selfId < peerId;
}
