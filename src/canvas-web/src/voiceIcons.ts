/**
 * The rules behind the voice icons on the board (ADR-0218): who shows, by which name and colour,
 * where a new icon goes, how keys move it, and where the edge marker points. The PixiJS drawing
 * lives in `voiceIconLayer.ts`, so these rules run without a renderer.
 */
import type { LiveUser, VoiceSpot } from "@event-storming/board-model";

/** The width of an icon across the shoulders, in board units: 50 px at 100% zoom. */
export const VOICE_ICON_WIDTH = 50;
/** The least distance between two icon centres when the page places one. */
export const VOICE_ICON_SPACING = 70;
/** How far the facing cone reaches from the face, in board units. */
export const VOICE_CONE_REACH = 84;
/** One arrow key moves the icon this far, in board units. */
export const VOICE_STEP = 10;
/** Shift with an arrow key moves the icon this far. */
export const VOICE_STEP_LARGE = 50;
/** Q and E turn the icon this many degrees, once facing is on. */
export const VOICE_TURN_STEP = 15;
/**
 * Turning by the handle and by Q and E (ADR-0219). SDK 0.90.0 takes the heading through `chat.face`:
 * it turns the person's own ears, and others hear them at 100% in front, 85% at the side, and 70%
 * behind. Facing never changes who hears whom.
 */
export const VOICE_FACING_ENABLED = true;
/** A new icon faces up the board. */
export const DEFAULT_HEADING = 0;

/** One icon as the layer draws it. */
export interface VoiceIcon {
  /** Stable per page: the awareness client id, so two tabs of one person show as two icons. */
  key: string;
  userId: string;
  /** The username, cut to 20 code points (ADR-0239). */
  label: string;
  colour: VoiceColour;
  x: number;
  y: number;
  heading: number;
  /** True for this page's own icon, which the person drags and moves with keys. */
  own: boolean;
}

/** The most code points of a username under an icon. A longer one shows 19 and an ellipsis. */
export const ICON_LABEL_LENGTH = 20;

/** The name under an icon: the username, as every other view names a person (ADR-0239). */
export function iconLabel(user: Pick<LiveUser, "name">): string {
  const points = Array.from(user.name);
  return points.length > ICON_LABEL_LENGTH ? `${points.slice(0, ICON_LABEL_LENGTH - 1).join("")}\u2026` : user.name;
}

/** A colour pair: the line of the outline and the lit cone, and the lighter fill of the body. */
export interface VoiceColour {
  id: string;
  /** The name a person reads in the colour picker. */
  name: string;
  line: string;
  fill: string;
}

/**
 * Ten pairs. Each line reaches 4.5:1 or more against white, so the outline reads on the board and on
 * a light sticky, and 3:1 or more against its own fill, so the shape reads inside the icon. The name
 * label carries its own white backing, so it reads on any background whatever the colour.
 */
export const VOICE_PALETTE: readonly VoiceColour[] = [
  { id: "green", name: "Green", line: "#0f6e56", fill: "#7fd6b8" },
  { id: "violet", name: "Violet", line: "#4f46b5", fill: "#c4bff2" },
  { id: "rust", name: "Rust", line: "#963a1b", fill: "#f4b49c" },
  { id: "blue", name: "Blue", line: "#1b5a9e", fill: "#a9cdf4" },
  { id: "magenta", name: "Magenta", line: "#9c2369", fill: "#f0b6d6" },
  { id: "olive", name: "Olive", line: "#4f5e10", fill: "#cfdc93" },
  { id: "teal", name: "Teal", line: "#0b6270", fill: "#97d9e3" },
  { id: "amber", name: "Amber", line: "#7f5200", fill: "#f4d08a" },
  { id: "slate", name: "Slate", line: "#3d4757", fill: "#c3cbd6" },
  { id: "red", name: "Red", line: "#a12727", fill: "#f4b3b3" },
];

/** A colour by its id, or undefined. */
export function paletteColour(id: string | null | undefined): VoiceColour | undefined {
  return VOICE_PALETTE.find((colour) => colour.id === id);
}

/** Icons closer than this count as neighbours when the page picks a colour. */
export const COLOUR_NEIGHBOUR_RADIUS = 400;

interface Placed {
  userId: string;
  x: number;
  y: number;
}

/**
 * Gives each person a colour on this screen, and keeps it while the page stays open (ADR-0218). A new
 * person takes the colour that the fewest neighbours wear, then the one the fewest people wear at all,
 * then the first in the palette. Colours belong to the viewer, so another screen may differ.
 */
export function createColourBook() {
  const colours = new Map<string, VoiceColour>();
  return {
    /**
     * The colour of a person. `around` holds the other icons with their places. A person already
     * seen keeps their colour, and `chosen` overrides the colour of the viewer's own icon.
     */
    colourOf(person: Placed, around: readonly Placed[], chosen?: VoiceColour): VoiceColour {
      if (chosen) return chosen;
      const known = colours.get(person.userId);
      if (known) return known;
      const near = new Map<string, number>();
      const all = new Map<string, number>();
      for (const colour of colours.values()) all.set(colour.id, (all.get(colour.id) ?? 0) + 1);
      for (const other of around) {
        if (other.userId === person.userId) continue;
        const colour = colours.get(other.userId);
        if (!colour) continue;
        if (Math.hypot(other.x - person.x, other.y - person.y) <= COLOUR_NEIGHBOUR_RADIUS) near.set(colour.id, (near.get(colour.id) ?? 0) + 1);
      }
      let best = VOICE_PALETTE[0]!;
      let bestScore = Number.POSITIVE_INFINITY;
      VOICE_PALETTE.forEach((colour, index) => {
        const score = (near.get(colour.id) ?? 0) * 1e6 + (all.get(colour.id) ?? 0) * 1e3 + index;
        if (score < bestScore) {
          best = colour;
          bestScore = score;
        }
      });
      colours.set(person.userId, best);
      return best;
    },
    /** Forgets a person's colour, so the next call picks again. */
    forget(userId: string): void {
      colours.delete(userId);
    },
    /** Records a colour, as for the viewer's own icon, so others avoid it. */
    hold(userId: string, colour: VoiceColour): void {
      colours.set(userId, colour);
    },
  };
}

/** The stored choice of the viewer's own icon colour. It stays in this browser only. */
export const OWN_COLOUR_KEY = "event-storming.voice-colour";

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    // A browser can deny storage access outright.
    return null;
  }
}

export function loadOwnColour(): VoiceColour | undefined {
  try {
    return paletteColour(storage()?.getItem(OWN_COLOUR_KEY));
  } catch {
    return undefined;
  }
}

export function saveOwnColour(colour: VoiceColour | null): void {
  try {
    if (colour) storage()?.setItem(OWN_COLOUR_KEY, colour.id);
    else storage()?.removeItem(OWN_COLOUR_KEY);
  } catch {
    // A full or denied store keeps the choice for this page only.
  }
}

export interface Rect {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface Point {
  x: number;
  y: number;
}

function inside(rect: Rect, point: Point, margin: number): boolean {
  return point.x >= rect.x + margin && point.x <= rect.x + rect.width - margin && point.y >= rect.y + margin && point.y <= rect.y + rect.height - margin;
}

/**
 * Where a new icon goes in the view (ADR-0218): beside the icons already in view, never on one, or
 * at the view centre when none shows. It tries rings around those icons, nearest first.
 */
export function placeInView(view: Rect, others: readonly Point[], spacing = VOICE_ICON_SPACING): Point {
  const margin = Math.min(VOICE_ICON_WIDTH, view.width / 4, view.height / 4);
  const centre = { x: view.x + view.width / 2, y: view.y + view.height / 2 };
  const shown = others.filter((point) => inside(view, point, 0));
  const anchor =
    shown.length === 0
      ? centre
      : { x: shown.reduce((sum, point) => sum + point.x, 0) / shown.length, y: shown.reduce((sum, point) => sum + point.y, 0) / shown.length };
  const free = (point: Point) => others.every((other) => Math.hypot(other.x - point.x, other.y - point.y) >= spacing - 0.001);
  // Rings half a spacing apart, each with points about half a spacing apart, nearest ring first.
  const candidates: Point[] = [anchor];
  for (let ring = 1; ring <= 24; ring += 1) {
    const radius = (spacing / 2) * ring;
    const count = Math.max(6, Math.ceil((2 * Math.PI * radius) / (spacing / 2)));
    for (let step = 0; step < count; step += 1) {
      // The first point of each ring sits to the right, so a pair stands side by side.
      const angle = (step / count) * Math.PI * 2;
      candidates.push({ x: anchor.x + Math.cos(angle) * radius, y: anchor.y + Math.sin(angle) * radius });
    }
  }
  const found = candidates.find((point) => inside(view, point, margin) && free(point)) ?? candidates.find((point) => inside(view, point, 0) && free(point));
  const chosen = found ?? centre;
  return { x: Math.round(chosen.x), y: Math.round(chosen.y) };
}

/** The marker of an icon out of view, in screen pixels of the board area, or null while the icon shows. */
export interface EdgeMarker {
  x: number;
  y: number;
  /** The way to the icon in degrees, 0 pointing right and growing clockwise. */
  angle: number;
}

/**
 * Where the edge marker sits for an icon at a screen point. It shows only while the icon's centre
 * lies out of the board area, and sits on the edge, inset, on the line from the centre to the icon.
 */
export function edgeMarker(point: Point, size: { width: number; height: number }, inset: number | EdgeInsets = 24): EdgeMarker | null {
  if (point.x >= 0 && point.x <= size.width && point.y >= 0 && point.y <= size.height) return null;
  const pad = typeof inset === "number" ? { top: inset, right: inset, bottom: inset, left: inset } : inset;
  // The marker keeps to the part of the board that no floating panel covers.
  const left = Math.min(pad.left, size.width / 2);
  const right = Math.max(left, size.width - pad.right);
  const top = Math.min(pad.top, size.height / 2);
  const bottom = Math.max(top, size.height - pad.bottom);
  const cx = (left + right) / 2;
  const cy = (top + bottom) / 2;
  const dx = point.x - cx;
  const dy = point.y - cy;
  const halfW = Math.max(1, (right - left) / 2);
  const halfH = Math.max(1, (bottom - top) / 2);
  const scale = Math.min(dx === 0 ? Number.POSITIVE_INFINITY : halfW / Math.abs(dx), dy === 0 ? Number.POSITIVE_INFINITY : halfH / Math.abs(dy));
  return { x: cx + dx * scale, y: cy + dy * scale, angle: (Math.atan2(dy, dx) * 180) / Math.PI };
}

/** How far each floating panel along an edge reaches into the board, in screen pixels. */
export interface EdgeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/**
 * The insets that keep the edge marker clear of the floating panels. A panel counts for an edge when
 * it lies within `touch` pixels of it. A tall panel counts for its side, and a wide one for the top
 * or bottom. `margin` adds room for the marker itself.
 */
export function chromeInsets(host: Rect, panels: readonly Rect[], margin = 24, touch = 32): EdgeInsets {
  const insets = { top: margin, right: margin, bottom: margin, left: margin };
  for (const panel of panels) {
    if (panel.width <= 0 || panel.height <= 0) continue;
    const fromLeft = panel.x - host.x;
    const fromTop = panel.y - host.y;
    const fromRight = host.x + host.width - (panel.x + panel.width);
    const fromBottom = host.y + host.height - (panel.y + panel.height);
    if (panel.height >= panel.width) {
      if (fromLeft <= touch) insets.left = Math.max(insets.left, fromLeft + panel.width + margin);
      else if (fromRight <= touch) insets.right = Math.max(insets.right, fromRight + panel.width + margin);
    } else if (fromTop <= touch) insets.top = Math.max(insets.top, fromTop + panel.height + margin);
    else if (fromBottom <= touch) insets.bottom = Math.max(insets.bottom, fromBottom + panel.height + margin);
  }
  return insets;
}

/** What a key does to the focused own icon, or null for a key it ignores. */
export type VoiceKeyAction = { kind: "move"; dx: number; dy: number } | { kind: "turn"; degrees: number };

export function voiceKey(key: string, shift: boolean, facing = VOICE_FACING_ENABLED): VoiceKeyAction | null {
  const step = shift ? VOICE_STEP_LARGE : VOICE_STEP;
  switch (key) {
    case "ArrowLeft":
      return { kind: "move", dx: -step, dy: 0 };
    case "ArrowRight":
      return { kind: "move", dx: step, dy: 0 };
    case "ArrowUp":
      return { kind: "move", dx: 0, dy: -step };
    case "ArrowDown":
      return { kind: "move", dx: 0, dy: step };
    case "q":
    case "Q":
      return facing ? { kind: "turn", degrees: -VOICE_TURN_STEP } : null;
    case "e":
    case "E":
      return facing ? { kind: "turn", degrees: VOICE_TURN_STEP } : null;
    default:
      return null;
  }
}

/** The heading that points from an icon's centre to the pointer, in whole degrees, 0 facing up. */
export function headingTowards(centre: Point, pointer: Point): number {
  const degrees = (Math.atan2(pointer.x - centre.x, centre.y - pointer.y) * 180) / Math.PI;
  return ((Math.round(degrees) % 360) + 360) % 360;
}

/** The heading part way between two headings, by the shorter turn. */
export function blendHeading(from: number, to: number, t: number): number {
  const turn = ((((to - from) % 360) + 540) % 360) - 180;
  return (((from + turn * t) % 360) + 360) % 360;
}

/** Icons within this distance count as near for the words a move announces. */
export const NEAR_RADIUS = 300;

/** The labels of the other icons near a point, nearest first. */
export function nearbyLabels(point: Point, icons: readonly Pick<VoiceIcon, "label" | "x" | "y" | "own">[], radius = NEAR_RADIUS): string[] {
  return icons
    .filter((icon) => !icon.own)
    .map((icon) => ({ label: icon.label, distance: Math.hypot(icon.x - point.x, icon.y - point.y) }))
    .filter((entry) => entry.distance <= radius)
    .sort((a, b) => a.distance - b.distance || a.label.localeCompare(b.label))
    .map((entry) => entry.label);
}

/** The words a finished move says, such as "Your voice position moved. Near Ana and Ben." */
export function moveMessage(near: readonly string[]): string {
  if (near.length === 0) return "Your voice position moved. Nobody is near.";
  const names = near.length === 1 ? near[0]! : `${near.slice(0, -1).join(", ")} and ${near.at(-1)!}`;
  return `Your voice position moved. Near ${names}.`;
}

/**
 * Speaks a polite message at most once per gap, after the keys settle. A run of arrow keys then says
 * one sentence, not one for each step.
 */
export function createAnnouncer(say: (message: string) => void, options: { settleMs?: number; gapMs?: number; now?: () => number } = {}) {
  const settleMs = options.settleMs ?? 500;
  const gapMs = options.gapMs ?? 1500;
  const now = options.now ?? Date.now;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let last = Number.NEGATIVE_INFINITY;
  let pending: (() => string) | null = null;
  function fire(): void {
    timer = undefined;
    if (!pending) return;
    const wait = last + gapMs - now();
    if (wait > 0) {
      timer = setTimeout(fire, wait);
      return;
    }
    const message = pending();
    pending = null;
    last = now();
    say(message);
  }
  return {
    /** Queues the message. The function runs when it goes out, so the words match the final place. */
    announce(message: () => string): void {
      pending = message;
      clearTimeout(timer);
      timer = setTimeout(fire, settleMs);
    },
    stop(): void {
      clearTimeout(timer);
      pending = null;
    },
  };
}

/** The voice field to send for a spot, in whole units and degrees. */
export function spotOf(point: Point, heading: number): VoiceSpot {
  return { x: Math.round(point.x), y: Math.round(point.y), heading: ((Math.round(heading) % 360) + 360) % 360 };
}

/** The level a speaking person shows when the SDK gives no level of their own. */
export const MEDIUM_LEVEL = 0.3;
/** The level rises to a new value with this time constant, so a word lights at once. */
export const LEVEL_RISE_MS = 60;
/** The level falls with this time constant, so a short pause never flickers. */
export const LEVEL_FALL_MS = 250;

/** Moves a shown level towards its target, fast up and slow down. */
export function smoothLevel(shown: number, target: number, elapsedMs: number): number {
  if (elapsedMs <= 0) return shown;
  const constant = target > shown ? LEVEL_RISE_MS : LEVEL_FALL_MS;
  const next = shown + (target - shown) * (1 - Math.exp(-elapsedMs / constant));
  return Math.abs(next - target) < 0.002 ? target : next;
}
