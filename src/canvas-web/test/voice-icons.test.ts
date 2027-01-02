import { afterEach, describe, expect, it, vi } from "vitest";
import { lineLight, lineReach, pulseBrightness } from "../src/voiceIconShape";
import {
  blendHeading,
  createAnnouncer,
  createColourBook,
  chromeInsets,
  edgeMarker,
  headingTowards,
  iconLabel,
  loadOwnColour,
  moveMessage,
  nearbyLabels,
  OWN_COLOUR_KEY,
  placeInView,
  saveOwnColour,
  smoothLevel,
  VOICE_FACING_ENABLED,
  VOICE_ICON_SPACING,
  VOICE_PALETTE,
  voiceKey,
} from "../src/voiceIcons";

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255);
  const [r, g, b] = channels.map((value) => (value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (light + 0.05) / (dark + 0.05);
}

/** 0000219: the rules behind the voice icons (ADR-0218). */
describe("0000219 voice icons: rules", () => {
  afterEach(() => {
    window.localStorage.clear();
    vi.useRealTimers();
  });

  it("names an icon by the username, and cuts a long one (ADR-0239)", () => {
    expect(iconLabel({ name: "ana.k" })).toBe("ana.k");
    expect(iconLabel({ name: "a".repeat(20) })).toBe("a".repeat(20));
    expect(iconLabel({ name: "b".repeat(30) })).toBe(`${"b".repeat(19)}\u2026`);
  });

  it("keeps every outline readable on white and inside its own fill", () => {
    expect(new Set(VOICE_PALETTE.map((colour) => colour.id)).size).toBe(VOICE_PALETTE.length);
    for (const colour of VOICE_PALETTE) {
      expect(contrast(colour.line, "#ffffff"), colour.id).toBeGreaterThanOrEqual(4.5);
      expect(contrast(colour.line, colour.fill), colour.id).toBeGreaterThanOrEqual(3);
    }
  });

  it("gives neighbours different colours, and keeps each person's colour while the page stays open", () => {
    const book = createColourBook();
    const placed = [
      { userId: "ana", x: 0, y: 0 },
      { userId: "ben", x: 60, y: 0 },
      { userId: "cy", x: 120, y: 0 },
    ];
    const colours = placed.map((person) => book.colourOf(person, placed).id);
    expect(new Set(colours).size).toBe(3);
    // Ana moves next to someone else, and keeps her colour on this screen.
    expect(book.colourOf({ userId: "ana", x: 5000, y: 0 }, placed).id).toBe(colours[0]);
  });

  it("lets the viewer choose their own colour, which neighbours then avoid", () => {
    const book = createColourBook();
    const teal = VOICE_PALETTE.find((colour) => colour.id === "teal")!;
    expect(book.colourOf({ userId: "me", x: 0, y: 0 }, [], teal)).toBe(teal);
    book.hold("me", teal);
    const around = [{ userId: "me", x: 0, y: 0 }];
    for (let index = 0; index < VOICE_PALETTE.length - 1; index += 1) {
      expect(book.colourOf({ userId: `p${index}`, x: 10, y: 0 }, around).id).not.toBe("teal");
      around.push({ userId: `p${index}`, x: 10, y: 0 });
    }
  });

  it("remembers the chosen colour in this browser only", () => {
    expect(loadOwnColour()).toBeUndefined();
    saveOwnColour(VOICE_PALETTE[3]!);
    expect(window.localStorage.getItem(OWN_COLOUR_KEY)).toBe(VOICE_PALETTE[3]!.id);
    expect(loadOwnColour()).toBe(VOICE_PALETTE[3]);
    saveOwnColour(null);
    expect(loadOwnColour()).toBeUndefined();
  });

  it("puts a new icon in the view beside the icons there, never on one", () => {
    const view = { x: 0, y: 0, width: 1000, height: 600 };
    expect(placeInView(view, [])).toEqual({ x: 500, y: 300 });
    const others = [
      { x: 400, y: 300 },
      { x: 470, y: 300 },
    ];
    const spot = placeInView(view, others);
    for (const other of others) expect(Math.hypot(spot.x - other.x, spot.y - other.y)).toBeGreaterThanOrEqual(VOICE_ICON_SPACING - 1);
    expect(Math.hypot(spot.x - 435, spot.y - 300)).toBeLessThanOrEqual(VOICE_ICON_SPACING * 1.5);
    // Icons out of view leave the new one at the view centre.
    expect(placeInView(view, [{ x: 5000, y: 5000 }])).toEqual({ x: 500, y: 300 });
  });

  it("shows the edge marker only for an icon out of view, on the edge towards it", () => {
    const size = { width: 800, height: 600 };
    expect(edgeMarker({ x: 400, y: 300 }, size)).toBeNull();
    const right = edgeMarker({ x: 2000, y: 300 }, size)!;
    expect(right).toEqual({ x: 776, y: 300, angle: 0 });
    const above = edgeMarker({ x: 400, y: -900 }, size)!;
    expect(above.y).toBe(24);
    expect(above.angle).toBe(-90);
  });

  it("moves the icon with the arrow keys, further with Shift, and turns it with Q and E", () => {
    expect(voiceKey("ArrowLeft", false)).toEqual({ kind: "move", dx: -10, dy: 0 });
    expect(voiceKey("ArrowDown", true)).toEqual({ kind: "move", dx: 0, dy: 50 });
    expect(voiceKey("Enter", false)).toBeNull();
    // SDK 0.90.0 turns the ears, so Q and E turn the icon (ADR-0219).
    expect(VOICE_FACING_ENABLED).toBe(true);
    expect(voiceKey("q", false)).toEqual({ kind: "turn", degrees: -15 });
    expect(voiceKey("q", false, false)).toBeNull();
    expect(voiceKey("e", false, true)).toEqual({ kind: "turn", degrees: 15 });
    expect(voiceKey("Q", false, true)).toEqual({ kind: "turn", degrees: -15 });
  });

  it("turns by the shorter way, and points the handle at the pointer", () => {
    expect(headingTowards({ x: 0, y: 0 }, { x: 0, y: -10 })).toBe(0);
    expect(headingTowards({ x: 0, y: 0 }, { x: 10, y: 0 })).toBe(90);
    expect(headingTowards({ x: 0, y: 0 }, { x: -10, y: 0 })).toBe(270);
    expect(blendHeading(350, 10, 0.5)).toBeCloseTo(0);
    expect(blendHeading(10, 350, 0.5)).toBeCloseTo(0);
  });

  it("names the nearest people after a move", () => {
    const icons = [
      { label: "Me", x: 0, y: 0, own: true },
      { label: "Ben", x: 200, y: 0, own: false },
      { label: "Ana", x: 100, y: 0, own: false },
      { label: "Far", x: 900, y: 0, own: false },
    ];
    expect(nearbyLabels({ x: 0, y: 0 }, icons)).toEqual(["Ana", "Ben"]);
    expect(moveMessage(["Ana", "Ben", "Cy"])).toBe("Your voice position moved. Near Ana, Ben and Cy.");
    expect(moveMessage([])).toBe("Your voice position moved. Nobody is near.");
  });

  it("says one message after the keys settle, at most once per gap", () => {
    vi.useFakeTimers();
    let clock = 0;
    const said: string[] = [];
    const announcer = createAnnouncer((message) => said.push(message), { settleMs: 500, gapMs: 1500, now: () => clock });
    for (let step = 0; step < 5; step += 1) announcer.announce(() => `step ${step}`);
    clock = 500;
    vi.advanceTimersByTime(500);
    expect(said).toEqual(["step 4"]);
    announcer.announce(() => "again");
    clock = 1000;
    vi.advanceTimersByTime(500);
    expect(said).toEqual(["step 4"]);
    clock = 2000;
    vi.advanceTimersByTime(1000);
    expect(said).toEqual(["step 4", "again"]);
  });

  it("smooths the level fast up and slow down", () => {
    const up = smoothLevel(0, 1, 60);
    const down = smoothLevel(1, 0, 60);
    expect(up).toBeGreaterThan(0.6);
    expect(1 - down).toBeLessThan(0.25);
    expect(smoothLevel(0.5, 0.5, 16)).toBe(0.5);
    expect(smoothLevel(0.001, 0, 16)).toBe(0);
  });

  it("shows loudness by length alone: all lines light, and a louder voice reaches further", () => {
    expect(lineReach(0.1)).toBeLessThan(lineReach(0.4));
    expect(lineReach(1)).toBe(1);
    expect(lineReach(0)).toBe(0.25);
    expect(lineLight(0)).toBe(0);
    expect(lineLight(0.3)).toBe(1);
  });

  it("sends a pulse out along the lines, and holds them steady with less motion", () => {
    expect(pulseBrightness(0.1, 0.5, false)).toBe(0.85);
    expect(pulseBrightness(0.95, 0.5, false)).toBeLessThan(0.4);
    for (const along of [0.1, 0.5, 0.95]) expect(pulseBrightness(along, 0.5, true)).toBe(0.85);
  });

  it("keeps the edge marker clear of the floating panels along each edge", () => {
    const host = { x: 0, y: 0, width: 1000, height: 800 };
    const insets = chromeInsets(host, [
      { x: 12, y: 80, width: 56, height: 500 },
      { x: 0, y: 0, width: 1000, height: 60 },
      { x: 400, y: 300, width: 200, height: 40 },
      { x: 0, y: 0, width: 0, height: 0 },
    ]);
    expect(insets).toEqual({ top: 84, right: 24, bottom: 24, left: 92 });
    const edge = edgeMarker({ x: -500, y: 430 }, { width: 1000, height: 800 }, insets);
    expect(edge?.x).toBeCloseTo(92);
    expect(edge?.y).toBeCloseTo(430);
  });
});
