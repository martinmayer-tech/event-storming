// 0000168 edit in place (ADR-0184): selection, text on the sticky, Tab and Enter, the edit menu, and the sticky look.
import { addSticky, listStickies, type Sticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { NEXT_STICKY_GAP } from "../src/StickyOverlay";
import { SELECTED_EDGE_COLOUR } from "../src/StickyScene";
import { DRAG_SHADOW, RESTING_SHADOW, shadowLayout } from "../src/stickyShadow";
import { STICKY_STYLES } from "../src/stickyStyles";
import { openStickies } from "./boardHelpers";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

type FakeNode = {
  children: FakeNode[];
  x: number;
  y: number;
  visible: boolean;
  parent?: FakeNode | null;
  texture?: unknown;
  strokes?: Array<{ width: number; color: string } | undefined>;
  emit(name: string, event: unknown): void;
};

function createSession(access: CanvasAccess = { state: "granted", readOnly: false }): CanvasSession {
  const doc = new Y.Doc();
  return {
    doc,
    status: "connected",
    access,
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

async function renderBoard(session: CanvasSession) {
  const view = render(<CanvasPage canvasId="in-place" session={session} />);
  await act(async () => {
    await Promise.resolve();
  });
  return view;
}

function app() {
  const started = pixi.fake?.apps.at(-1);
  if (!started) throw new Error("The scene did not start");
  return started as unknown as { stage: FakeNode; frame(): void };
}

/** The drawn node of the sticky at a list index. Its children are the shape, kind, text, and note marker. */
function node(index: number): FakeNode {
  const found = app().stage.children[0]?.children[1]?.children[index];
  if (!found) throw new Error(`No node at ${index}`);
  return found;
}

type ShadowMeshNode = FakeNode & {
  texture: { source: { resource: unknown } };
  geometry: { positions: Float32Array; uvs: Float32Array; batchMode: string };
};

/** The one shadow mesh under every sticky, after a ticker frame writes it. */
function shadows(): ShadowMeshNode {
  act(() => app().frame());
  const found = app().stage.children[0]?.children[0]?.children[0];
  if (!found) throw new Error("No shadow mesh");
  return found as ShadowMeshNode;
}

/** The first point of the shadow of the sticky at a place among those on show. Each shadow has 16 points. */
function shadowCorner(index: number): { x: number; y: number } {
  const { positions } = shadows().geometry;
  return { x: positions[index * 32]!, y: positions[index * 32 + 1]! };
}

/** Gives each page canvas a 2D context that records nothing, and counts the canvases it draws on. */
function drawOnPageCanvas(): HTMLCanvasElement[] {
  const drawn: HTMLCanvasElement[] = [];
  const context = {
    beginPath: () => undefined,
    moveTo: () => undefined,
    lineTo: () => undefined,
    closePath: () => undefined,
    fill: () => undefined,
  };
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockImplementation(function (this: HTMLCanvasElement, kind: string) {
    // The scene asks a WebGL canvas for its renderer name before it starts (ADR-0186). jsdom has none.
    if (kind !== "2d") return null;
    // The minimap draws on canvases of its own, which these shadow checks leave out (ADR-0247).
    if (this.closest(".minimap") || this.dataset.minimap !== undefined) return null;
    drawn.push(this);
    return context as unknown as GPUCanvasContext;
  } as unknown as HTMLCanvasElement["getContext"]);
  return drawn;
}

function press(target: FakeNode, button = 0): void {
  act(() => {
    target.emit("pointerdown", { button, global: { x: 0, y: 0 }, stopPropagation: () => undefined });
  });
}

function release(): void {
  act(() => {
    app().stage.emit("pointerup", { global: { x: 0, y: 0 } });
  });
}

function region(): HTMLElement {
  return screen.getByRole("region", { name: "Canvas view" });
}

function stickies(session: CanvasSession): Sticky[] {
  return listStickies(session.doc);
}

function field(name: string): HTMLTextAreaElement {
  return screen.getByRole<HTMLTextAreaElement>("textbox", { name });
}

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("REQ-001 selection", () => {
  it("AC-1: a press on a sticky selects it and shows its edit menu, and a press on empty board clears it", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    expect(screen.queryByRole("group", { name: /^Edit menu/ })).toBeNull();

    press(node(0));
    release();
    expect(screen.getByRole("group", { name: "Edit menu for Domain event: Order placed" })).toBeTruthy();

    press(app().stage);
    expect(screen.queryByRole("group", { name: /^Edit menu/ })).toBeNull();
  });

  it("AC-1: Escape on the Canvas view clears the selection", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    press(node(0));
    release();
    fireEvent.keyDown(region(), { key: "Escape" });
    expect(screen.queryByRole("group", { name: /^Edit menu/ })).toBeNull();
  });

  it("AC-8: a viewer's press selects nothing and a double-click opens no text", async () => {
    const session = createSession({ state: "granted", readOnly: true });
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    press(node(0));
    fireEvent.doubleClick(document.querySelector(".sticky-scene canvas")!, { clientX: 140, clientY: 100 });
    expect(screen.queryByRole("group", { name: /^Edit menu/ })).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
  });
});

describe("REQ-001 text on the sticky", () => {
  it("AC-3 and AC-4: a new sticky opens its text on the board, and Escape writes it and keeps the selection", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Domain event" }));
    const text = field("Domain event text");
    expect(document.activeElement).toBe(text);
    // The drawn text of the sticky under edit hides, so the words never show twice.
    expect(node(0).children[2]?.visible).toBe(false);

    fireEvent.change(text, { target: { value: "Order placed" } });
    expect(stickies(session)[0]?.text).toBe("");
    fireEvent.keyDown(text, { key: "Escape" });

    expect(stickies(session)[0]?.text).toBe("Order placed");
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(document.activeElement).toBe(region());
    expect(screen.getByRole("group", { name: "Edit menu for Domain event: Order placed" })).toBeTruthy();
    expect(node(0).children[2]?.visible).toBe(true);
  });

  it("AC-4: focus that leaves the text writes it", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Actor" }));
    const text = field("Actor text");
    fireEvent.change(text, { target: { value: "Customer" } });
    fireEvent.blur(text);
    expect(stickies(session)[0]?.text).toBe("Customer");
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("AC-4: a pasted line break becomes a space, as the text stays one line", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Actor" }));
    fireEvent.change(field("Actor text"), { target: { value: "Paying\ncustomer" } });
    expect(field("Actor text").value).toBe("Paying customer");
  });

  it("AC-2: a double-click on a sticky, or Enter with it selected, opens its text", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    fireEvent.doubleClick(document.querySelector(".sticky-scene canvas")!, { clientX: 140, clientY: 100 });
    expect(field("Domain event text").value).toBe("Order placed");
    fireEvent.keyDown(field("Domain event text"), { key: "Escape" });

    fireEvent.keyDown(region(), { key: "Enter" });
    expect(document.activeElement).toBe(field("Domain event text"));
  });

  it("AC-7: the key hint names Tab, Shift+Tab, Enter, and Escape, and describes the field", async () => {
    const session = createSession();
    await renderBoard(session);
    fireEvent.click(screen.getByRole("button", { name: "Add Domain event" }));
    const text = field("Domain event text");
    const hint = document.getElementById(text.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("Tab next rightShift+Tab leftEnter belowEsc done");
  });
});

describe("REQ-001 Tab and Enter", () => {
  async function startWith(text: string) {
    const session = createSession();
    addSticky(session.doc, { text: "", kind: "command", x: 100, y: 200 });
    await renderBoard(session);
    fireEvent.doubleClick(document.querySelector(".sticky-scene canvas")!, { clientX: 250, clientY: 320 });
    fireEvent.change(field("Command text"), { target: { value: text } });
    return session;
  }
  const { width, height } = STICKY_STYLES.command;

  it("AC-5: Tab writes the text and adds the next command to the right, open for its text", async () => {
    const session = await startWith("Place order");
    fireEvent.keyDown(field("Command text"), { key: "Tab" });
    const [first, next] = stickies(session);
    expect(first?.text).toBe("Place order");
    expect(next).toMatchObject({ kind: "command", text: "", x: 100 + width + NEXT_STICKY_GAP, y: 200 });
    expect(field("Command text").value).toBe("");
    expect(document.activeElement).toBe(field("Command text"));
  });

  it("AC-5: Shift+Tab adds the next one to the left", async () => {
    const session = await startWith("Pay");
    fireEvent.keyDown(field("Command text"), { key: "Tab", shiftKey: true });
    expect(stickies(session)[1]).toMatchObject({ x: 100 - width - NEXT_STICKY_GAP, y: 200 });
  });

  it("AC-5: Enter adds the next one below", async () => {
    const session = await startWith("Pay");
    fireEvent.keyDown(field("Command text"), { key: "Enter" });
    expect(stickies(session)[1]).toMatchObject({ x: 100, y: 200 + height + NEXT_STICKY_GAP });
    fireEvent.change(field("Command text"), { target: { value: "Refund" } });
    fireEvent.keyDown(field("Command text"), { key: "Escape" });
    expect(stickies(session).map((sticky) => sticky.text)).toEqual(["Pay", "Refund"]);
  });
});

describe("REQ-001 the edit menu", () => {
  async function selectOne() {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0, note: "Kafka" });
    await renderBoard(session);
    press(node(0));
    release();
    return { session, menu: screen.getByRole("group", { name: /^Edit menu/ }) };
  }

  it("AC-6: Change kind offers the phase kinds and changes the sticky", async () => {
    const { session, menu } = await selectOne();
    const kind = within(menu).getByLabelText<HTMLSelectElement>("Change kind");
    expect(Array.from(kind.options).map((option) => option.text)).toEqual([
      "Domain event",
      "Actor",
      "External system",
      "Hotspot",
      "Opportunity",
      "Value created",
      "Value destroyed",
      "Glossary",
    ]);
    fireEvent.change(kind, { target: { value: "hotspot" } });
    expect(stickies(session)[0]?.kind).toBe("hotspot");
  });

  it("AC-6: Duplicate adds a copy a grid step away with the note, and selects it", async () => {
    const { session, menu } = await selectOne();
    fireEvent.click(within(menu).getByRole("button", { name: "Duplicate" }));
    const [original, copy] = stickies(session);
    expect(copy).toMatchObject({ text: "Order placed", kind: "domain-event", note: "Kafka", x: 24, y: 24 });
    expect(original?.id).not.toBe(copy?.id);
    expect(node(1).children[0]?.strokes?.at(-1)).toMatchObject({ width: 3 });
    expect(node(0).children[0]?.strokes?.at(-1)).toMatchObject({ width: 1 });
  });

  it("AC-6: Delete removes the sticky, and Undo delete brings it back", async () => {
    const { session, menu } = await selectOne();
    fireEvent.click(within(menu).getByRole("button", { name: "Delete" }));
    expect(stickies(session)).toHaveLength(0);
    expect(document.activeElement).toBe(region());
    openStickies();
    fireEvent.click(screen.getByRole("button", { name: "Undo delete" }));
    expect(stickies(session)).toHaveLength(1);
  });

  it("AC-9: the Stickies panel keeps its edit form for the same sticky", async () => {
    await selectOne();
    openStickies();
    fireEvent.click(screen.getByRole("button", { name: "Edit Domain event: Order placed" }));
    expect(screen.getByRole("form", { name: "Edit sticky" })).toBeTruthy();
  });
});

describe("REQ-002 the sticky look", () => {
  it("AC-1: the selected sticky shows a 3 px accent edge in its shape, and the others the thin edge", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "A", kind: "aggregate", x: 0, y: 0 });
    addSticky(session.doc, { text: "B", kind: "actor", x: 400, y: 0 });
    await renderBoard(session);
    // The aggregate draws its own thin teal edge at full alpha, and the actor the grey edge at 35% (ADR-0205).
    expect(node(0).children[0]?.strokes?.at(-1)).toMatchObject({ width: 1, color: "#7cc9bf", alpha: 1 });
    expect(node(1).children[0]?.strokes?.at(-1)).toMatchObject({ width: 1, alpha: 0.35 });
    press(node(0));
    release();
    expect(node(0).children[0]?.strokes?.at(-1)).toMatchObject({
      width: 3,
      color: SELECTED_EDGE_COLOUR,
      alignment: 1,
    });
    expect(node(1).children[0]?.strokes?.at(-1)).toMatchObject({ width: 1 });
  });

  it("AC-2 to AC-4: every shadow draws from one atlas in one mesh, a drag deepens one, and a far view hides them", async () => {
    const drawn = drawOnPageCanvas();
    const session = createSession();
    addSticky(session.doc, { text: "A", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "B", kind: "domain-event", x: 300, y: 0 });
    addSticky(session.doc, { text: "C", kind: "actor", x: 600, y: 0 });
    await renderBoard(session);

    // One atlas holds every kind in both states, and one mesh draws all three shadows.
    expect(drawn).toHaveLength(1);
    const mesh = shadows();
    expect(mesh.texture.source.resource).toBeInstanceOf(HTMLCanvasElement);
    expect(mesh.geometry.batchMode).toBe("no-batch");
    expect(mesh.visible).toBe(true);
    expect(mesh.geometry.positions).toHaveLength(3 * 32);
    const rest = shadowLayout(STICKY_STYLES["domain-event"], RESTING_SHADOW);
    expect(shadowCorner(0)).toEqual({ x: rest.x, y: rest.y });
    expect(shadowCorner(1)).toEqual({ x: 300 + rest.x, y: rest.y });
    const restUv = Array.from(mesh.geometry.uvs.slice(0, 2));

    press(node(0));
    const lifted = shadowLayout(STICKY_STYLES["domain-event"], DRAG_SHADOW);
    expect(shadowCorner(0)).toEqual({ x: lifted.x, y: lifted.y });
    // The drag shadow reads another part of the atlas.
    expect(Array.from(shadows().geometry.uvs.slice(0, 2))).not.toEqual(restUv);
    act(() => {
      app().stage.emit("pointermove", { global: { x: 50, y: 40 } });
    });
    expect(shadowCorner(0)).toEqual({ x: 50 + lifted.x, y: 40 + lifted.y });
    release();
    expect(Array.from(shadows().geometry.uvs.slice(0, 2))).toEqual(restUv);

    // Below 50% the shadows hide with the labels, so a far view draws no shadow at all.
    const zoomOut = screen.getByRole("button", { name: "Zoom out" });
    for (let step = 0; step < 4; step += 1) fireEvent.click(zoomOut);
    expect(shadows().visible).toBe(false);
    fireEvent.click(screen.getByRole("button", { name: /^Reset view/ }));
    expect(shadows().visible).toBe(true);
    // The pan and the cull change the points of the one mesh, never the objects drawn.
    expect(app().stage.children[0]?.children[0]?.children).toHaveLength(1);
  });

  it("AC-2: the canvas renderer, which draws no mesh, shows each shadow as a sprite of its part of the atlas", async () => {
    drawOnPageCanvas();
    vi.spyOn(pixi.fake!.module.Application.prototype, "init").mockImplementation(function (this: {
      renderer: { type: number };
    }) {
      this.renderer.type = 4;
      return Promise.resolve();
    });
    const session = createSession();
    addSticky(session.doc, { text: "A", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "C", kind: "actor", x: 600, y: 0 });
    await renderBoard(session);
    act(() => app().frame());
    const sprites = app().stage.children[0]?.children[0]?.children ?? [];
    expect(sprites).toHaveLength(2);
    const rest = shadowLayout(STICKY_STYLES["domain-event"], RESTING_SHADOW);
    expect({ x: sprites[0]!.x, y: sprites[0]!.y }).toEqual({ x: rest.x, y: rest.y });
    const frame = (sprites[0]!.texture as { frame: { width: number; height: number } }).frame;
    expect({ width: frame.width, height: frame.height }).toEqual({ width: rest.width, height: rest.height });
  });

  it("AC-2: only stickies inside the culled view get a shadow, and a sprite appears on first show", async () => {
    drawOnPageCanvas();
    const session = createSession();
    addSticky(session.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    addSticky(session.doc, { text: "Far", kind: "domain-event", x: 90_000, y: 90_000 });
    await renderBoard(session);
    // The far sticky is culled, so the one mesh holds the near shadow alone.
    expect(shadows().geometry.positions).toHaveLength(32);
    cleanup();

    vi.spyOn(pixi.fake!.module.Application.prototype, "init").mockImplementation(function (this: {
      renderer: { type: number };
    }) {
      this.renderer.type = 4;
      return Promise.resolve();
    });
    const again = createSession();
    addSticky(again.doc, { text: "Near", kind: "domain-event", x: 0, y: 0 });
    addSticky(again.doc, { text: "Far", kind: "domain-event", x: 90_000, y: 90_000 });
    await renderBoard(again);
    act(() => app().frame());
    // The canvas renderer makes no sprite for the culled sticky.
    expect(app().stage.children[0]?.children[0]?.children).toHaveLength(1);
  });

  it("AC-2: without a 2D canvas the stickies draw with no shadow", async () => {
    const session = createSession();
    addSticky(session.doc, { text: "A", kind: "domain-event", x: 0, y: 0 });
    await renderBoard(session);
    expect(app().stage.children[0]?.children[0]?.children).toHaveLength(0);
  });
});
