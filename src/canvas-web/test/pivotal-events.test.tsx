// 0000173 pivotal events (ADR-0190): the toggle, the larger shape, the named line, and the panel.
import { addSticky, getSticky, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { STICKY_STYLES, styleForSticky } from "../src/stickyStyles";
import { createSession, renderBoard, sceneKit, type FakeNode } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const kit = sceneKit(pixi);

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

/** The drawn pivotal lines, one container per pivotal event on screen. */
function pivots(): FakeNode[] {
  return kit.part("pivots").children.filter((child) => child.visible);
}

describe("REQ-004 pivotal events on the board", () => {
  it("AC-1: the edit menu of a domain event toggles Pivotal event through Yjs", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    const menu = screen.getByRole("group", { name: /Edit menu for Domain event: Order paid/ });
    const toggle = within(menu).getByRole("button", { name: "Pivotal event" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(getSticky(session.doc, sticky.id)?.pivotal).toBe(true);
    expect(within(menu).getByRole("button", { name: "Pivotal event" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(within(menu).getByRole("button", { name: "Pivotal event" }));
    expect(getSticky(session.doc, sticky.id)).not.toHaveProperty("pivotal");
  });

  it("AC-1: a command offers no Pivotal event toggle", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Pay", kind: "command", x: 0, y: 0 });
    await renderBoard(session);
    kit.press(kit.node(0));
    expect(screen.queryByRole("button", { name: "Pivotal event" })).toBeNull();
  });

  it("AC-2: a pivotal event draws larger, with a vertical line named by its text", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order paid", x: 100, y: 50, pivotal: true });
    await renderBoard(session);
    const style = styleForSticky({ kind: "domain-event", pivotal: true });
    expect(style.width).toBeGreaterThan(STICKY_STYLES["domain-event"].width * 1.2);
    expect(kit.node(0).hitArea?.width).toBe(style.width);
    const [pivot] = pivots();
    expect(pivot).toBeDefined();
    // 0000191 (ADR-0197): the name moved to the Pivotal events lane, so the canvas draws the line alone.
    const [line] = pivot!.children;
    const xs = new Set(line!.points!.map((point) => point.x));
    expect([...xs]).toEqual([100 + style.width / 2]);
    const ys = line!.points!.map((point) => point.y);
    expect(Math.max(...ys) - Math.min(...ys)).toBeGreaterThan(600);
    expect(screen.getByRole("region", { name: "Pivotal events lane" }).textContent).toContain("Order paid");
  });

  it("AC-2: the line takes a new name and goes when the event stops being pivotal", async () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Order paid", x: 0, y: 0, pivotal: true });
    await renderBoard(session);
    act(() => updateSticky(session.doc, sticky.id, { text: "Payment taken" }));
    expect(screen.getByRole("region", { name: "Pivotal events lane" }).textContent).toContain("Payment taken");
    act(() => updateSticky(session.doc, sticky.id, { pivotal: false }));
    expect(pivots()).toHaveLength(0);
    expect(kit.node(0).hitArea?.width).toBe(STICKY_STYLES["domain-event"].width);
  });

  it("AC-3: the Pivotal events panel lists them left to right and centres the view on a click", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Shipped", x: 2000, y: 0, pivotal: true });
    addSticky(session.doc, { text: "Paid", x: 400, y: 0, pivotal: true });
    addSticky(session.doc, { text: "Not pivotal", x: 0, y: 0 });
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Pivotal events" }));
    const list = screen.getByRole("list", { name: "Pivotal events" });
    const rows = within(list).getAllByRole("button");
    expect(rows.map((row) => row.textContent)).toEqual(["Paid", "Shipped"]);
    const before = kit.layer().x;
    fireEvent.click(rows[1]!);
    expect(kit.layer().x).not.toBe(before);
  });

  it("AC-4: a line off screen draws nothing, and an edit to another sticky redraws no line", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Far away", x: 500_000, y: 0, pivotal: true });
    addSticky(session.doc, { text: "Near", x: 0, y: 0, pivotal: true });
    const other = addSticky(session.doc, { text: "Other", kind: "command", x: 300, y: 300 });
    await renderBoard(session);
    expect(pivots()).toHaveLength(1);
    const line = pivots()[0]!.children[0]!;
    const clears = line.clears;
    act(() => updateSticky(session.doc, other.id, { text: "Changed" }));
    expect(line.clears).toBe(clears);
  });
});
