import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import {
  addSticky,
  exportCanvas,
  listStickies,
  MAX_CANVAS_FILE_CHARS,
  parseCanvasJson,
  serialiseCanvas,
} from "@event-storming/board-model";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasJsonControls } from "../src/CanvasJsonControls";

function seededDoc(): Y.Doc {
  const doc = new Y.Doc();
  addSticky(doc, { text: "Order placed", kind: "domain-event", x: 1, y: 2 });
  addSticky(doc, { text: "Place order", kind: "command", x: 3, y: 4 });
  return doc;
}

/** Builds a file whose text() works in jsdom. */
function makeFile(content: string, name = "canvas.json", size?: number): File {
  const file = new File([content], name, { type: "application/json" });
  const text = vi.fn(() => Promise.resolve(content));
  Object.defineProperty(file, "text", { value: text });
  if (size !== undefined) {
    Object.defineProperty(file, "size", { value: size });
  }
  return file;
}

function fileInput(): HTMLInputElement {
  return screen.getByLabelText("Canvas JSON file") as HTMLInputElement;
}

async function chooseFile(file: File): Promise<void> {
  await act(async () => {
    fireEvent.change(fileInput(), { target: { files: [file] } });
  });
}

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("req-003 JSON export", () => {
  let blobs: Blob[];
  let downloads: string[];

  beforeEach(() => {
    blobs = [];
    downloads = [];
    URL.createObjectURL = vi.fn((blob: Blob) => {
      blobs.push(blob);
      return "blob:test";
    });
    URL.revokeObjectURL = vi.fn();
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      downloads.push(this.download);
    });
  });

  it("downloads {canvasId}.json that holds the stickies", async () => {
    const doc = seededDoc();
    render(<CanvasJsonControls doc={doc} canvasId="shop" />);
    fireEvent.click(screen.getByRole("button", { name: "Export JSON" }));

    expect(downloads).toEqual(["shop.json"]);
    expect(blobs[0]?.type).toBe("application/json");
    const parsed = parseCanvasJson(await blobs[0]!.text());
    expect(parsed.canvasId).toBe("shop");
    expect(parsed.stickies).toEqual(listStickies(doc).map(({ id, kind, text, x, y, createdAt }) => ({ id, kind, text, x, y, createdAt })));
    // The URL outlives the click, so a late download start still reads it (ADR-0063).
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
  });
});

describe("req-004 JSON import", () => {
  const source = seededDoc();
  const valid = serialiseCanvas(exportCanvas(source, "shop"));

  it("adds stickies and reports the counts", async () => {
    const doc = new Y.Doc();
    render(<CanvasJsonControls doc={doc} canvasId="shop" />);
    await chooseFile(makeFile(valid));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "Imported 2 stickies. Skipped 0.",
      ),
    );
    expect(listStickies(doc)).toHaveLength(2);
  });

  it("reports skipped stickies on a repeat import", async () => {
    const doc = new Y.Doc();
    render(<CanvasJsonControls doc={doc} canvasId="shop" />);
    await chooseFile(makeFile(valid));
    await chooseFile(makeFile(valid));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "Imported 0 stickies. Skipped 2.",
      ),
    );
    expect(listStickies(doc)).toHaveLength(2);
  });

  it("uses the singular for one sticky", async () => {
    const one = new Y.Doc();
    addSticky(one, { text: "Solo", kind: "command", x: 0, y: 0 });
    render(<CanvasJsonControls doc={new Y.Doc()} canvasId="shop" />);
    await chooseFile(makeFile(serialiseCanvas(exportCanvas(one, "shop"))));
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe(
        "Imported 1 sticky. Skipped 0.",
      ),
    );
  });

  it("shows an alert for invalid JSON and leaves the doc unchanged", async () => {
    const doc = seededDoc();
    const before = listStickies(doc);
    render(<CanvasJsonControls doc={doc} canvasId="shop" />);
    await chooseFile(makeFile("{not json"));
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^Import failed: /);
    expect(listStickies(doc)).toEqual(before);
  });

  it("clears the previous message on a new attempt", async () => {
    render(<CanvasJsonControls doc={new Y.Doc()} canvasId="shop" />);
    await chooseFile(makeFile("{not json"));
    await screen.findByRole("alert");
    await chooseFile(makeFile(valid));
    await waitFor(() => expect(screen.queryByRole("alert")).toBeNull());
  });

  it("rejects a file over 15 MiB without reading it", async () => {
    const file = makeFile(valid, "big.json", 3 * MAX_CANVAS_FILE_CHARS + 1);
    render(<CanvasJsonControls doc={new Y.Doc()} canvasId="shop" />);
    await chooseFile(file);
    const alert = await screen.findByRole("alert");
    expect(alert.textContent).toMatch(/^Import failed: /);
    expect(file.text).not.toHaveBeenCalled();
  });

  it("works from the keyboard", () => {
    // A native button fires click on Enter, so the test checks tab order and the element type.
    const pick = vi
      .spyOn(HTMLInputElement.prototype, "click")
      .mockImplementation(() => undefined);
    URL.createObjectURL = vi.fn(() => "blob:k");
    URL.revokeObjectURL = vi.fn();
    const anchor = vi
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(() => undefined);
    render(<CanvasJsonControls doc={seededDoc()} canvasId="shop" />);

    const exportButton = screen.getByRole("button", { name: "Export JSON" });
    const importButton = screen.getByRole("button", { name: "Import JSON" });
    for (const button of [exportButton, importButton]) {
      expect(button.tagName).toBe("BUTTON");
      expect(button.getAttribute("type")).toBe("button");
      expect(button.tabIndex).toBe(0);
    }
    expect(fileInput().tabIndex).toBe(-1);
    const order = Array.from(
      document.querySelectorAll<HTMLElement>("button, input"),
    );
    expect(order.indexOf(exportButton)).toBeLessThan(order.indexOf(importButton));

    exportButton.focus();
    fireEvent.keyDown(exportButton, { key: "Enter" });
    fireEvent.click(exportButton);
    expect(anchor).toHaveBeenCalledTimes(1);
    fireEvent.click(importButton);
    expect(pick).toHaveBeenCalledTimes(1);
  });
});

describe("0000047 REQ-001 canvas file round trip (ADR-0063)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("AC-1: export clicks a link inside the document and revokes the URL 40 s later", () => {
    vi.useFakeTimers();
    URL.createObjectURL = vi.fn(() => "blob:late");
    URL.revokeObjectURL = vi.fn();
    const connected: boolean[] = [];
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      connected.push(this.isConnected);
    });
    render(<CanvasJsonControls doc={seededDoc()} canvasId="shop" />);
    fireEvent.click(screen.getByRole("button", { name: "Export JSON" }));

    expect(connected).toEqual([true]);
    expect(document.querySelector('a[download="shop.json"]')).toBeNull();
    vi.advanceTimersByTime(39_999);
    expect(URL.revokeObjectURL).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(URL.revokeObjectURL).toHaveBeenCalledWith("blob:late");
  });

  it("AC-2: import reads a file over 5 MiB in bytes and adds its stickies", async () => {
    const valid = serialiseCanvas(exportCanvas(seededDoc(), "shop"));
    const file = makeFile(valid, "wide.json", MAX_CANVAS_FILE_CHARS + 1);
    const doc = new Y.Doc();
    render(<CanvasJsonControls doc={doc} canvasId="shop" />);
    await chooseFile(file);
    await waitFor(() =>
      expect(screen.getByRole("status").textContent).toBe("Imported 2 stickies. Skipped 0."),
    );
    expect(file.text).toHaveBeenCalled();
  });
});

describe("0000056 REQ-001 import status in the accessibility tree (ADR-0072)", () => {
  function liveRegion(): HTMLElement {
    const group = screen.getByRole("group", { name: "Canvas file" });
    const region = group.querySelector<HTMLElement>("[aria-live='polite']");
    if (!region) throw new Error("no live region");
    return region;
  }

  it("AC-1: before any import an empty live region waits in the group, not hidden", () => {
    render(<CanvasJsonControls doc={new Y.Doc()} canvasId="shop" />);
    const region = liveRegion();
    expect(region.closest("[hidden]")).toBeNull();
    expect(region.textContent).toBe("");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("AC-2: an import adds the result line inside the same live region", async () => {
    render(<CanvasJsonControls doc={new Y.Doc()} canvasId="shop" />);
    const region = liveRegion();
    await chooseFile(makeFile(serialiseCanvas(exportCanvas(seededDoc(), "shop"))));
    const line = await screen.findByRole("status");
    expect(line.textContent).toBe("Imported 2 stickies. Skipped 0.");
    expect(region.contains(line)).toBe(true);
    expect(liveRegion()).toBe(region);
    expect(line.closest("[hidden]")).toBeNull();
  });
});
