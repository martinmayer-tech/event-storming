import { STICKY_KINDS } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import {
  STICKY_STYLES,
  STICKY_TEXT_COLOUR,
  styleForKind,
} from "../src/stickyStyles";

/** The legend of ADR-0006, in legend order. */
const ADR_0006_LEGEND = [
  ["domain-event", "Domain event", "#ff9f1c", 160, 100, 0],
  ["command", "Command", "#4fa3f7", 160, 100, 0],
  ["actor", "Actor", "#fff275", 100, 80, 0],
  ["policy", "Policy", "#c9a7eb", 220, 100, 0],
  ["read-model", "Read model", "#8fd694", 160, 100, 0],
  ["external-system", "External system", "#f7a1c4", 220, 100, 0],
  ["aggregate", "Aggregate", "#fff5b1", 220, 160, 0],
  ["hotspot", "Hotspot", "#ff3d9a", 120, 120, 45],
] as const;

/** WCAG 2 relative luminance of a `#rrggbb` colour. */
function relativeLuminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928
      ? value / 12.92
      : ((value + 0.055) / 1.055) ** 2.4;
  });
  const [red, green, blue] = channels as [number, number, number];
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

/** WCAG 2 contrast ratio between two `#rrggbb` colours. */
function contrastRatio(foreground: string, background: string): number {
  const [lighter, darker] = [
    relativeLuminance(foreground),
    relativeLuminance(background),
  ].sort((a, b) => b - a) as [number, number];
  return (lighter + 0.05) / (darker + 0.05);
}

describe("req-002-palette-legend: style table", () => {
  it("AC-3: each kind has the name, fill, size, and rotation of ADR-0006", () => {
    expect(Object.keys(STICKY_STYLES)).toEqual([...STICKY_KINDS]);
    for (const [kind, name, fill, width, height, rotation] of ADR_0006_LEGEND) {
      expect(STICKY_STYLES[kind]).toEqual({
        name,
        fill,
        width,
        height,
        rotation,
      });
    }
  });

  it("AC-3: the text colour reaches 4.5:1 or more on every fill", () => {
    expect(STICKY_TEXT_COLOUR).toBe("#1a1a1a");
    for (const kind of STICKY_KINDS) {
      const ratio = contrastRatio(STICKY_TEXT_COLOUR, STICKY_STYLES[kind].fill);
      expect(ratio, kind).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("a kind outside the eight ids takes the domain-event style", () => {
    expect(styleForKind("banana")).toBe(STICKY_STYLES["domain-event"]);
    expect(styleForKind(undefined)).toBe(STICKY_STYLES["domain-event"]);
    expect(styleForKind("hotspot")).toBe(STICKY_STYLES.hotspot);
  });
});
