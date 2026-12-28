// 0000171: the book notation on the board (ADR-0188).
import { addSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import type { SceneNavigation } from "../src/StickyScene";
import { STICKY_STYLES } from "../src/stickyStyles";

const controls = vi.hoisted(() => ({
  zoomBy: vi.fn(),
  reset: vi.fn(),
  centreOnSticky: vi.fn(),
    centreOnPoint: vi.fn(),
  panBy: vi.fn(),
  fit: vi.fn(),
  reveal: vi.fn(),
  viewCentre: vi.fn(() => ({ x: 0, y: 0 })),
}));

// jsdom has no WebGL. The stub hands the page fake view controls.
vi.mock("../src/StickyScene", () => {
  function FakeScene({ onViewReady }: { onViewReady?: (value: SceneNavigation | null) => void }) {
    useEffect(() => {
      onViewReady?.(controls);
      return () => onViewReady?.(null);
    }, [onViewReady]);
    return null;
  }
  return { StickyScene: FakeScene, default: FakeScene };
});

function createSession(): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access: { state: "granted", readOnly: false },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

/** The hue in degrees and the chroma from 0 to 1 of a `#rrggbb` colour. */
function hueAndChroma(hex: string): { hue: number; chroma: number } {
  const [r, g, b] = [1, 3, 5].map((start) => parseInt(hex.slice(start, start + 2), 16) / 255) as [number, number, number];
  const max = Math.max(r, g, b);
  const chroma = max - Math.min(r, g, b);
  if (chroma === 0) return { hue: 0, chroma };
  const sector = max === r ? ((g - b) / chroma + 6) % 6 : max === g ? (b - r) / chroma + 2 : (r - g) / chroma + 4;
  return { hue: sector * 60, chroma };
}

afterEach(() => cleanup());

describe("0000171 REQ-002 book notation on the board", () => {
  it("AC-1: a hotspot is purple-magenta, apart from the external system's pink and the policy's lilac", () => {
    const hotspot = hueAndChroma(STICKY_STYLES.hotspot.fill);
    const system = hueAndChroma(STICKY_STYLES["external-system"].fill);
    const policy = hueAndChroma(STICKY_STYLES.policy.fill);
    expect(hotspot.hue).toBeGreaterThanOrEqual(270);
    expect(hotspot.hue).toBeLessThanOrEqual(310);
    expect(Math.abs(system.hue - hotspot.hue)).toBeGreaterThanOrEqual(30);
    expect(hotspot.chroma).toBeGreaterThanOrEqual(policy.chroma * 2);
  });

  it("AC-2 and AC-3: an opportunity is a green diamond, and value created and destroyed are small green and red stickies", () => {
    const { opportunity, hotspot } = STICKY_STYLES;
    expect([opportunity.width, opportunity.height, opportunity.rotation]).toEqual([hotspot.width, hotspot.height, 45]);
    const green = hueAndChroma(opportunity.fill).hue;
    expect(green).toBeGreaterThanOrEqual(90);
    expect(green).toBeLessThanOrEqual(150);
    const created = STICKY_STYLES["value-created"];
    const destroyed = STICKY_STYLES["value-destroyed"];
    expect(hueAndChroma(created.fill).hue).toBeGreaterThanOrEqual(70);
    expect(hueAndChroma(created.fill).hue).toBeLessThanOrEqual(150);
    const red = hueAndChroma(destroyed.fill).hue;
    expect(red < 15 || red > 345).toBe(true);
    for (const value of [created, destroyed]) {
      expect(value.width * value.height).toBeLessThan(STICKY_STYLES["domain-event"].width * STICKY_STYLES["domain-event"].height);
    }
  });

  it("AC-5: Pain points lists hotspots and opportunities together in reading order, each with its kind", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Slow refunds", kind: "hotspot", x: 400, y: 100 });
    addSticky(session.doc, { text: "Self-service returns", kind: "opportunity", x: 100, y: 100 });
    addSticky(session.doc, { text: "  ", kind: "opportunity", x: 0, y: 400 });
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Happy customer", kind: "value-created", x: 0, y: 0 });
    render(<CanvasPage canvasId="book-canvas" session={session} />);
    fireEvent.click(screen.getByRole("button", { name: "Pain points" }));

    const list = screen.getByRole("list", { name: "Pain points" });
    const names = () => Array.from(list.querySelectorAll(".pain-point")).map((button) => button.textContent);
    expect(names()).toEqual(["Opportunity: Self-service returns", "Hotspot: Slow refunds", "Opportunity: Untitled"]);

    act(() => {
      addSticky(session.doc, { text: "Lost parcels", kind: "hotspot", x: 0, y: 0 });
    });
    expect(names()[0]).toBe("Hotspot: Lost parcels");
    fireEvent.click(within(list).getByRole("button", { name: "Opportunity: Self-service returns" }));
    expect(controls.centreOnSticky).toHaveBeenCalledTimes(1);
  });
});
