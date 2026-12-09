import {
  DEFAULT_STICKY_KIND,
  isStickyKind,
  type StickyKind,
} from "@event-storming/board-model";

/** How one sticky kind looks: name, fill, size in px, and turn in degrees. */
export type StickyStyle = {
  name: string;
  fill: string;
  width: number;
  height: number;
  rotation: number;
};

/** The style table of ADR-0006, in legend order. */
export const STICKY_STYLES: Record<StickyKind, StickyStyle> = {
  "domain-event": {
    name: "Domain event",
    fill: "#ff9f1c",
    width: 160,
    height: 100,
    rotation: 0,
  },
  command: {
    name: "Command",
    fill: "#4fa3f7",
    width: 160,
    height: 100,
    rotation: 0,
  },
  actor: {
    name: "Actor",
    fill: "#fff275",
    width: 100,
    height: 80,
    rotation: 0,
  },
  policy: {
    name: "Policy",
    fill: "#c9a7eb",
    width: 220,
    height: 100,
    rotation: 0,
  },
  "read-model": {
    name: "Read model",
    fill: "#8fd694",
    width: 160,
    height: 100,
    rotation: 0,
  },
  "external-system": {
    name: "External system",
    fill: "#f7a1c4",
    width: 220,
    height: 100,
    rotation: 0,
  },
  aggregate: {
    name: "Aggregate",
    fill: "#fff5b1",
    width: 220,
    height: 160,
    rotation: 0,
  },
  hotspot: {
    name: "Hotspot",
    fill: "#ff3d9a",
    width: 120,
    height: 120,
    rotation: 45,
  },
};

/** The text colour on every fill. Its lowest contrast is 5.29:1. */
export const STICKY_TEXT_COLOUR = "#1a1a1a";

/** Reads the style of a kind. Any other value takes the domain-event style. */
export function styleForKind(kind: unknown): StickyStyle {
  return STICKY_STYLES[isStickyKind(kind) ? kind : DEFAULT_STICKY_KIND];
}
