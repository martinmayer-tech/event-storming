import { nameOf, setCanvasName } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasEntry, CanvasListApi } from "../src/canvasListApi";
import { createCanvasListApi } from "../src/canvasListApi";
import { HomePage } from "../src/HomePage";
import { Icon, ICON_NAMES } from "../src/Icon";
import { IconButton } from "../src/IconButton";
import type { CanvasAccess, CanvasSession } from "../src/session";
import { hideTooltip, TOOLTIP_DELAY_MS } from "../src/tooltip";
import { ZoomControls } from "../src/ZoomControls";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

/** 0000169: icon buttons with tooltips, and titles that a press renames in place (ADR-0185). */

const NOW = new Date("2026-12-27T12:00:00.000Z");

function entry(overrides: Partial<CanvasEntry>): CanvasEntry {
  return {
    canvasId: "c-1",
    name: "Checkout flow",
    role: "owner",
    format: "big-picture",
    changedAt: "2026-12-27T11:58:00.000Z",
    preview: ["domain-event"],
    invited: false,
    ...overrides,
  };
}

function createSession(access: CanvasAccess = { state: "granted", readOnly: false }, doc = new Y.Doc()): CanvasSession {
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

function tooltip(): HTMLElement | null {
  return document.querySelector<HTMLElement>(".es-tooltip");
}

function tooltipShown(): string | null {
  const tip = tooltip();
  return tip && !tip.hidden ? tip.textContent : null;
}

beforeEach(() => {
  hideTooltip();
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("0000169 REQ-001 the icon set and IconButton", () => {
  it("AC-1: each icon is a hidden outline in the current colour", () => {
    render(
      <div>
        {ICON_NAMES.map((name) => (
          <Icon key={name} name={name} />
        ))}
      </div>,
    );
    const icons = [...document.querySelectorAll("svg.es-icon")];
    expect(icons).toHaveLength(ICON_NAMES.length);
    expect(ICON_NAMES).toEqual(expect.arrayContaining(["pencil", "bin", "copy", "close"]));
    for (const icon of icons) {
      expect(icon.getAttribute("aria-hidden")).toBe("true");
      expect(icon.getAttribute("stroke")).toBe("currentColor");
      expect(icon.querySelectorAll("path").length).toBeGreaterThan(0);
    }
  });

  it("AC-2: an icon button keeps its name in aria-label and as the tooltip text, with no words", () => {
    const onClick = vi.fn();
    render(<IconButton icon="bin" tone="danger" label="Delete Order placed" onClick={onClick} />);
    const button = screen.getByRole("button", { name: "Delete Order placed" });
    expect(button.textContent).toBe("");
    expect(button.getAttribute("type")).toBe("button");
    expect(button.getAttribute("data-tooltip")).toBe("Delete Order placed");
    expect(button.className).toBe("es-icon-button es-icon-button-danger");
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledOnce();
  });

  it("AC-3: the tooltip shows after a hover delay, and leaving the button hides it", () => {
    vi.useFakeTimers();
    render(<IconButton icon="pencil" label="Rename canvas" />);
    const button = screen.getByRole("button", { name: "Rename canvas" });
    fireEvent.pointerOver(button, { pointerType: "mouse" });
    expect(tooltipShown()).toBeNull();
    act(() => vi.advanceTimersByTime(TOOLTIP_DELAY_MS));
    expect(tooltipShown()).toBe("Rename canvas");
    expect(tooltip()?.getAttribute("aria-hidden")).toBe("true");
    fireEvent.pointerOut(button, { pointerType: "mouse", relatedTarget: document.body });
    expect(tooltipShown()).toBeNull();
  });

  it("AC-3: a touch shows no tooltip, and a press hides a shown one", () => {
    vi.useFakeTimers();
    render(<IconButton icon="copy" label="Duplicate" />);
    const button = screen.getByRole("button", { name: "Duplicate" });
    fireEvent.pointerOver(button, { pointerType: "touch" });
    act(() => vi.advanceTimersByTime(TOOLTIP_DELAY_MS));
    expect(tooltipShown()).toBeNull();
    fireEvent.pointerOver(button, { pointerType: "mouse" });
    act(() => vi.advanceTimersByTime(TOOLTIP_DELAY_MS));
    expect(tooltipShown()).toBe("Duplicate");
    fireEvent.pointerDown(button);
    expect(tooltipShown()).toBeNull();
  });

  it("AC-4: keyboard focus shows the tooltip at once, and Escape or a blur hides it", () => {
    render(
      <>
        <IconButton icon="close" label="Close panel" />
        <button type="button">Next</button>
      </>,
    );
    const button = screen.getByRole("button", { name: "Close panel" });
    act(() => button.focus());
    expect(tooltipShown()).toBe("Close panel");
    fireEvent.keyDown(button, { key: "Escape" });
    expect(tooltipShown()).toBeNull();
    act(() => screen.getByRole("button", { name: "Next" }).focus());
    act(() => button.focus());
    expect(tooltipShown()).toBe("Close panel");
    act(() => screen.getByRole("button", { name: "Next" }).focus());
    expect(tooltipShown()).toBeNull();
  });

  it("AC-4: the tooltip stays inside the window, and moves above a button at the bottom edge", () => {
    render(<IconButton icon="fit" label="Fit all stickies" />);
    const button = screen.getByRole("button", { name: "Fit all stickies" });
    vi.spyOn(button, "getBoundingClientRect").mockReturnValue(DOMRect.fromRect({ x: -40, y: window.innerHeight - 34, width: 32, height: 32 }));
    act(() => button.focus());
    const tip = tooltip();
    expect(tip?.style.left).toBe("8px");
    expect(Number.parseInt(tip?.style.top ?? "", 10)).toBeLessThan(window.innerHeight - 34);
  });

  it("AC-5: the zoom control shows icons, and Fit is an icon button with its name kept", () => {
    render(<ZoomControls scale={1} ready onZoomIn={() => {}} onZoomOut={() => {}} onReset={() => {}} onFit={() => {}} />);
    const fit = screen.getByRole("button", { name: "Fit all stickies" });
    expect(fit.textContent).toBe("");
    expect(fit.querySelector("svg.es-icon")).not.toBeNull();
    for (const name of ["Zoom in", "Zoom out"]) {
      const button = screen.getByRole("button", { name });
      expect(button.getAttribute("data-tooltip")).toBe(name);
      expect(button.querySelector("svg.es-icon")).not.toBeNull();
    }
    expect(screen.getByRole("button", { name: /Reset view/ }).getAttribute("data-tooltip")).toBe("Reset view to 100%");
  });
});

describe("0000169 REQ-002 the canvas name on the board", () => {
  it("AC-1: a press on the name opens it as a field, and Enter keeps the new name", () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Checkout");
    render(<CanvasPage canvasId="c-1" session={createSession(undefined, doc)} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.className).toBe("editable-title");
    fireEvent.click(heading);
    const field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    expect(document.activeElement).toBe(field);
    expect(field.value).toBe("Checkout");
    // The heading stays for screen readers, and no Save or Cancel button shows.
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Checkout");
    const form = screen.getByRole("form", { name: "Rename canvas" });
    expect(within(form).queryAllByRole("button")).toHaveLength(0);
    fireEvent.change(field, { target: { value: "Checkout flow" } });
    fireEvent.submit(form);
    expect(nameOf(doc)).toBe("Checkout flow");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Rename canvas" }));
  });

  it("AC-2: a blur keeps a good name, and a blur on an empty name leaves the name as it was", () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Kept");
    render(<CanvasPage canvasId="c-1" session={createSession(undefined, doc)} />);
    fireEvent.click(screen.getByRole("heading", { level: 1 }));
    const field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.change(field, { target: { value: "  " } });
    fireEvent.blur(field);
    expect(nameOf(doc)).toBe("Kept");
    expect(screen.queryByRole("form", { name: "Rename canvas" })).toBeNull();

    fireEvent.click(screen.getByRole("heading", { level: 1 }));
    const again = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.change(again, { target: { value: "Saved on blur" } });
    fireEvent.blur(again);
    expect(nameOf(doc)).toBe("Saved on blur");
    expect(screen.getByRole("heading", { level: 1 }).textContent).toBe("Saved on blur");
  });

  it("AC-3: a viewer's name is plain text, with no pencil, and a press opens nothing", () => {
    const doc = new Y.Doc();
    setCanvasName(doc, "Billing incidents");
    render(<CanvasPage canvasId="c-1" session={createSession({ state: "granted", readOnly: true }, doc)} />);
    const heading = screen.getByRole("heading", { level: 1 });
    expect(heading.className).toBe("");
    fireEvent.click(heading);
    expect(screen.queryByLabelText("Canvas name")).toBeNull();
    expect(screen.queryByRole("button", { name: "Rename canvas" })).toBeNull();
  });
});

describe("0000169 REQ-002 canvas names on the home page", () => {
  function fakeApi(entries: CanvasEntry[], rename: CanvasListApi["rename"] = (_id, name) => Promise.resolve(name)) {
    return { list: () => Promise.resolve(entries), rename: vi.fn(rename) };
  }

  async function renderHome(api: CanvasListApi) {
    render(<HomePage api={api} now={() => NOW} />);
    await waitFor(() => expect(screen.getByRole("list", { name: "Canvases" })).toBeTruthy());
  }

  function card(name: string): HTMLElement {
    const item = within(screen.getByRole("list", { name: "Canvases" }))
      .getAllByRole("listitem")
      .find((li) => li.querySelector(".home-card-name")?.textContent === name);
    if (!item) throw new Error(`no card for ${name}`);
    return item;
  }

  it("AC-4: a press on the name opens a field outside the link, and Enter renames through the API", async () => {
    const api = fakeApi([entry({})]);
    await renderHome(api);
    const title = card("Checkout flow").querySelector<HTMLElement>(".editable-title");
    expect(title).not.toBeNull();
    // The name sits outside the link, so a press on it never opens the canvas.
    expect(title?.closest("a")).toBeNull();
    fireEvent.click(title!);
    const field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    expect(field.closest("a")).toBeNull();
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: "  Checkout v2 " } });
    fireEvent.submit(screen.getByRole("form", { name: "Rename Checkout flow" }));
    expect(api.rename).toHaveBeenCalledWith("c-1", "Checkout v2");
    expect(card("Checkout v2")).toBeTruthy();
    expect(screen.getByRole("link", { name: /^Checkout v2 Owner/ }).getAttribute("href")).toBe("/c/c-1");
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Rename Checkout v2" }));
  });

  it("AC-5: Escape and an unchanged name call no API, and a refused rename puts the old name back", async () => {
    const api = fakeApi([entry({})], () => Promise.reject(new Error("refused")));
    await renderHome(api);
    fireEvent.click(screen.getByRole("button", { name: "Rename Checkout flow" }));
    let field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.change(field, { target: { value: "Other" } });
    fireEvent.keyDown(field, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: "Rename Checkout flow" }));
    field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.blur(field);
    expect(api.rename).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Rename Checkout flow" }));
    field = screen.getByLabelText<HTMLInputElement>("Canvas name");
    fireEvent.change(field, { target: { value: "Lost" } });
    fireEvent.blur(field);
    expect(api.rename).toHaveBeenCalledWith("c-1", "Lost");
    await waitFor(() => expect(screen.getByRole("alert").textContent).toBe("The canvas name did not change. Try again."));
    expect(card("Checkout flow")).toBeTruthy();
  });

  it("AC-6: a viewer and a pending invite see the name as plain text with no pencil", async () => {
    await renderHome(
      fakeApi([
        entry({ canvasId: "c-2", name: "Seen", role: "viewer" }),
        entry({ canvasId: "c-3", name: "Invited", role: "editor", invited: true }),
        entry({ canvasId: "c-4", name: "Edited", role: "editor" }),
      ]),
    );
    for (const name of ["Seen", "Invited"]) {
      expect(card(name).querySelector(".editable-title")).toBeNull();
      expect(screen.queryByRole("button", { name: `Rename ${name}` })).toBeNull();
    }
    expect(card("Edited").querySelector(".editable-title")).not.toBeNull();
    expect(screen.getByRole("button", { name: "Rename Edited" })).toBeTruthy();
  });

  it("AC-7: the client renames with PUT and a JSON body, and throws the status of a refusal", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const ok = createCanvasListApi("https://api.example", () => Promise.resolve("t-1"), (input, init) => {
      calls.push({ url: String(input), init });
      return Promise.resolve(new Response(JSON.stringify({ name: "Stored" }), { status: 200 }));
    });
    expect(await ok.rename("a b", "Wanted")).toBe("Stored");
    expect(calls[0]?.url).toBe("https://api.example/api/v1/canvases/a%20b/name");
    expect(calls[0]?.init?.method).toBe("PUT");
    expect(calls[0]?.init?.body).toBe(JSON.stringify({ name: "Wanted" }));
    expect((calls[0]?.init?.headers as Record<string, string>).Authorization).toBe("Bearer t-1");
    const refused = createCanvasListApi("https://api.example", () => Promise.resolve("t-1"), () =>
      Promise.resolve(new Response("{}", { status: 403 })),
    );
    await expect(refused.rename("c-1", "x")).rejects.toMatchObject({ status: 403 });
  });
});
