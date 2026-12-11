/**
 * The proximity voice roster and its signal relay (0000025, ADR-0036).
 * Browsers send voice messages as Hocuspocus stateless messages. The roster keeps the people in
 * voice per canvas in memory and returns the pushes to send. Audio never passes the server.
 */
import { randomUUID } from "node:crypto";
import { isChatPoint } from "@event-storming/board-model";

/** The most people in voice on one canvas. */
export const MAX_VOICE_PEOPLE = 50;
/** The most bytes one signal holds as JSON. */
export const MAX_VOICE_SIGNAL_BYTES = 16 * 1024;
/** The most voice messages one connection sends per window. */
export const VOICE_RATE_LIMIT = 100;
/** The rate window in milliseconds. */
export const VOICE_RATE_WINDOW_MS = 10_000;
/** The longest peer id a signal may name. */
const MAX_PEER_ID_LENGTH = 64;
/** A message past this many bytes is too large before any parse. */
const MAX_VOICE_MESSAGE_BYTES = MAX_VOICE_SIGNAL_BYTES + 1024;

export type VoiceClientMessage =
  | { type: "voice-join"; x: number; y: number }
  | { type: "voice-move"; x: number; y: number }
  | { type: "voice-leave" }
  | { type: "voice-signal"; to: string; signal: Record<string, unknown> };

export type VoiceDropReason =
  | "bad-message"
  | "too-large"
  | "rate-limited"
  | "not-in-voice"
  | "unknown-peer"
  | "voice-full"
  | "agent";

export interface VoicePeer {
  peerId: string;
  name: string;
  x: number;
  y: number;
}

export type VoicePushPayload =
  | { type: "voice-roster"; self: string; peers: VoicePeer[] }
  | { type: "voice-signal"; from: string; signal: Record<string, unknown> }
  | { type: "voice-error"; error: "voice-full" | "voice-refused" };

/** One push for the connection with this key. */
export interface VoicePush {
  key: string;
  payload: VoicePushPayload;
}

/** The connection a message came from. The name comes from verified data only (ADR-0023). */
export interface VoiceSender {
  key: string;
  canvasId: string;
  name: string;
}

export interface VoiceResult {
  pushes: VoicePush[];
  drop?: VoiceDropReason;
}

export interface VoiceRoster {
  /** Counts one message for the connection. False once it passes the rate limit. */
  allow: (key: string) => boolean;
  /** Applies a checked message and returns the pushes to send. */
  handle: (sender: VoiceSender, message: VoiceClientMessage) => VoiceResult;
  /** Removes a closed connection and returns the pushes to the people left. */
  close: (key: string) => VoicePush[];
  /** The number of people in voice on a canvas. */
  size: (canvasId: string) => number;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasOnlyKeys(value: Record<string, unknown>, keys: string[]): boolean {
  return Object.keys(value).every((key) => keys.includes(key));
}

/** Checks one stateless message from a browser. It never echoes the body in a reason. */
export function parseVoiceMessage(
  text: string,
): { ok: true; message: VoiceClientMessage } | { ok: false; reason: "bad-message" | "too-large" } {
  if (Buffer.byteLength(text, "utf8") > MAX_VOICE_MESSAGE_BYTES) return { ok: false, reason: "too-large" };
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return { ok: false, reason: "bad-message" };
  }
  if (!isPlainObject(value)) return { ok: false, reason: "bad-message" };
  switch (value.type) {
    case "voice-join":
    case "voice-move":
      if (!hasOnlyKeys(value, ["type", "x", "y"]) || !isChatPoint(value.x, value.y)) break;
      return { ok: true, message: { type: value.type, x: value.x as number, y: value.y as number } };
    case "voice-leave":
      if (!hasOnlyKeys(value, ["type"])) break;
      return { ok: true, message: { type: "voice-leave" } };
    case "voice-signal": {
      const { to, signal } = value;
      if (!hasOnlyKeys(value, ["type", "to", "signal"])) break;
      if (typeof to !== "string" || to.length === 0 || to.length > MAX_PEER_ID_LENGTH || !isPlainObject(signal)) break;
      if (Buffer.byteLength(JSON.stringify(signal), "utf8") > MAX_VOICE_SIGNAL_BYTES) {
        return { ok: false, reason: "too-large" };
      }
      return { ok: true, message: { type: "voice-signal", to, signal } };
    }
  }
  return { ok: false, reason: "bad-message" };
}

interface Member extends VoicePeer {
  key: string;
}

export function createVoiceRoster(
  options: { now?: () => number; newPeerId?: () => string } = {},
): VoiceRoster {
  const now = options.now ?? Date.now;
  const newPeerId = options.newPeerId ?? randomUUID;
  /** Canvas id to the members in voice, by connection key. */
  const canvases = new Map<string, Map<string, Member>>();
  /** Connection key to its canvas id, for members in voice. */
  const canvasOf = new Map<string, string>();
  /** Message times per connection, within the rate window. */
  const windows = new Map<string, number[]>();

  function rosterPushes(canvasId: string): VoicePush[] {
    const members = [...(canvases.get(canvasId)?.values() ?? [])];
    return members.map((member) => ({
      key: member.key,
      payload: {
        type: "voice-roster",
        self: member.peerId,
        peers: members
          .filter((other) => other.key !== member.key)
          .map(({ peerId, name, x, y }) => ({ peerId, name, x, y })),
      },
    }));
  }

  function memberOf(sender: VoiceSender): Member | undefined {
    return canvasOf.get(sender.key) === sender.canvasId ? canvases.get(sender.canvasId)?.get(sender.key) : undefined;
  }

  function remove(key: string): string | undefined {
    const canvasId = canvasOf.get(key);
    if (canvasId === undefined) return undefined;
    canvasOf.delete(key);
    const members = canvases.get(canvasId);
    members?.delete(key);
    if (members?.size === 0) canvases.delete(canvasId);
    return canvasId;
  }

  return {
    allow(key) {
      const at = now();
      const recent = (windows.get(key) ?? []).filter((time) => time > at - VOICE_RATE_WINDOW_MS);
      if (recent.length >= VOICE_RATE_LIMIT) {
        windows.set(key, recent);
        return false;
      }
      recent.push(at);
      windows.set(key, recent);
      return true;
    },

    handle(sender, message) {
      const member = memberOf(sender);
      switch (message.type) {
        case "voice-join": {
          if (member) {
            member.x = message.x;
            member.y = message.y;
            return { pushes: rosterPushes(sender.canvasId) };
          }
          // A connection holds one canvas, but guard against a stale entry all the same.
          remove(sender.key);
          const members = canvases.get(sender.canvasId) ?? new Map<string, Member>();
          if (members.size >= MAX_VOICE_PEOPLE) {
            return { pushes: [{ key: sender.key, payload: { type: "voice-error", error: "voice-full" } }], drop: "voice-full" };
          }
          members.set(sender.key, { key: sender.key, peerId: newPeerId(), name: sender.name, x: message.x, y: message.y });
          canvases.set(sender.canvasId, members);
          canvasOf.set(sender.key, sender.canvasId);
          return { pushes: rosterPushes(sender.canvasId) };
        }
        case "voice-move":
          if (!member) return { pushes: [], drop: "not-in-voice" };
          member.x = message.x;
          member.y = message.y;
          return { pushes: rosterPushes(sender.canvasId) };
        case "voice-leave":
          if (!member) return { pushes: [], drop: "not-in-voice" };
          remove(sender.key);
          return { pushes: rosterPushes(sender.canvasId) };
        case "voice-signal": {
          if (!member) return { pushes: [], drop: "not-in-voice" };
          const target = [...(canvases.get(sender.canvasId)?.values() ?? [])].find(
            (other) => other.peerId === message.to && other.key !== sender.key,
          );
          if (!target) return { pushes: [], drop: "unknown-peer" };
          return {
            pushes: [{ key: target.key, payload: { type: "voice-signal", from: member.peerId, signal: message.signal } }],
          };
        }
      }
    },

    close(key) {
      windows.delete(key);
      const canvasId = remove(key);
      return canvasId === undefined ? [] : rosterPushes(canvasId);
    },

    size(canvasId) {
      return canvases.get(canvasId)?.size ?? 0;
    },
  };
}
