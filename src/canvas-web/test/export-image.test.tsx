// 0000194 REQ-002: Export image in the app, through the shared renderer (ADR-0203).
import type { Sticky } from "@event-storming/board-model";
import { readPngText, pngSize } from "@event-storming/board-model/image";
import { inflateSync } from "node:zlib";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { BoardMenu } from "../src/BoardMenu";
import { ExportImageDialog, type ExportSource } from "../src/ExportImageDialog";
import { MAX_EXPORT_SIDE, STRIP_PIXELS, exportBoardImage, imageFileName, sizeProblem, type Rasterise } from "../src/boardImageExport";

afterEach(cleanup);

function sticky(id: string, text: string, x: number, y: number, extra: Partial<Sticky> = {}): Sticky {
  return { id, kind: "domain-event", text, x, y, createdAt: 1, ...extra };
}

const source: ExportSource = {
  input: {
    name: "Checkout flow",
    stickies: [sticky("a", "Order placed", 0, 0), sticky("b", "Payment taken", 300, 0, { pivotal: true })],
    lanes: [{ id: "l1", name: "Customer", y: -20, height: 200, createdAt: 1 }],
    frames: [{ id: "f1", name: "Refunds", x: 0, y: 300, width: 300, height: 200, createdAt: 1 }],
  },
  selection: ["a"],
  view: { x: 0, y: 0, width: 400, height: 300 },
};

/** A rasteriser that paints every pixel one colour and records each strip it drew. */
function fakeRasterise(strips: { svg: string; width: number; height: number }[]): Rasterise {
  return async (svg, width, height) => {
    strips.push({ svg, width, height });
    const pixels = new Uint8ClampedArray(width * height * 4);
    for (let at = 0; at < pixels.length; at += 4) pixels.set([245, 245, 242, 255], at);
    return pixels;
  };
}

describe("0000194 REQ-002 AC-1: the board menu", () => {
  it("offers Export image, which opens the dialog, and Escape closes it", () => {
    render(<BoardMenu doc={new Y.Doc()} canvasId="c1" readOnly imageSource={() => source} />);
    fireEvent.click(screen.getByRole("button", { name: /Your menu/ }));
    fireEvent.click(screen.getByRole("button", { name: "Export image" }));
    const dialog = screen.getByRole("dialog", { name: "Export image" });
    expect(within(dialog).getByRole("radio", { name: "PNG" })).toBeTruthy();
    fireEvent.keyDown(dialog, { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("offers no image without a source, as on a refused board", () => {
    render(<BoardMenu doc={new Y.Doc()} canvasId="c1" readOnly />);
    fireEvent.click(screen.getByRole("button", { name: /Your menu/ }));
    expect(screen.queryByRole("button", { name: "Export image" })).toBeNull();
  });
});

describe("0000194 REQ-002 AC-2: the dialog", () => {
  it("lists every area, starts on the selection, and shows the pixel size for the scale", () => {
    render(<ExportImageDialog source={source} onClose={() => {}} />);
    const area = screen.getByRole("combobox", { name: "Area" }) as HTMLSelectElement;
    expect([...area.options].map((option) => option.textContent)).toEqual([
      "Whole board",
      "Current view",
      "Selected stickies (1)",
      "Frame: Refunds",
      "Lane: Customer",
    ]);
    expect(area.value).toBe("selection");
    fireEvent.change(area, { target: { value: "view" } });
    expect(screen.getByTestId("export-image-size").textContent).toBe("800 × 600 pixels");
    fireEvent.click(screen.getByRole("radio", { name: "4x" }));
    expect(screen.getByTestId("export-image-size").textContent).toBe("1,600 × 1,200 pixels");
  });

  it("exports an SVG with the dashed pivotal line, the lanes it includes, and the board name as file name", async () => {
    const save = vi.fn();
    const onClose = vi.fn();
    render(<ExportImageDialog source={source} onClose={onClose} save={save} />);
    fireEvent.click(screen.getByRole("radio", { name: "SVG" }));
    fireEvent.change(screen.getByRole("combobox", { name: "Area" }), { target: { value: "board" } });
    fireEvent.click(screen.getByRole("checkbox", { name: "Frames" }));
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(save).toHaveBeenCalledOnce());
    const [blob, name] = save.mock.calls[0] as [Blob, string];
    expect(name).toBe("checkout-flow.svg");
    const svg = await blob.text();
    expect(svg).toContain('class="pivotal-line"');
    expect(svg).toContain(">Customer</tspan>");
    expect(svg).not.toContain('class="frame"');
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("refuses a picture past the caps with a clear message", () => {
    const far: ExportSource = { ...source, selection: [], input: { stickies: [sticky("a", "x", 0, 0), sticky("b", "y", 9000, 0)] } };
    render(<ExportImageDialog source={far} onClose={() => {}} />);
    fireEvent.click(screen.getByRole("radio", { name: "4x" }));
    expect(screen.getByText(/The limit is 16,384 pixels a side/)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Export" }) as HTMLButtonElement).disabled).toBe(true);
  });
});

describe("0000194 REQ-002 AC-3: PNG in strips", () => {
  it("draws the picture in strips and joins them into one PNG with the board name", async () => {
    const wide: ExportSource["input"] = {
      name: "Wide board",
      stickies: Array.from({ length: 20 }, (_, index) => sticky(`s${index}`, `Event ${index}`, index * 200, index * 40)),
    };
    const strips: { svg: string; width: number; height: number }[] = [];
    const progress: number[] = [];
    const image = await exportBoardImage(
      wide,
      { format: "png", scale: 2, exportedAt: new Date("2026-12-30T10:00:00.000Z") },
      fakeRasterise(strips),
      (done) => progress.push(done),
    );
    expect(strips.length).toBeGreaterThan(1);
    expect(strips.every((strip) => strip.width * strip.height <= STRIP_PIXELS)).toBe(true);
    expect(strips.reduce((sum, strip) => sum + strip.height, 0)).toBe(image.height);
    // Each strip shows its own part of the area, one below the other.
    expect(strips[1]?.svg).toMatch(/viewBox="-40 [\d.]+ /);
    expect(progress.at(-1)).toBe(1);
    const png = new Uint8Array(await image.blob.arrayBuffer());
    expect(pngSize(png)).toEqual({ width: image.width, height: image.height });
    expect(readPngText(png)).toMatchObject({ Title: "Wide board", "Creation Time": "2026-12-30T10:00:00.000Z" });
    expect(image.fileName).toBe("wide-board.png");
    // The image data inflates to one filter byte and one row of pixels per line.
    const view = new DataView(png.buffer);
    let at = 8;
    const data: Uint8Array[] = [];
    while (at < png.length) {
      const length = view.getUint32(at);
      if (String.fromCharCode(...png.subarray(at + 4, at + 8)) === "IDAT") data.push(png.subarray(at + 8, at + 8 + length));
      at += 12 + length;
    }
    const raw = inflateSync(Buffer.concat(data));
    expect(raw.length).toBe(image.height * (image.width * 4 + 1));
  });

  it("names the caps and cleans the file name", () => {
    expect(sizeProblem(MAX_EXPORT_SIDE, 100)).toBeNull();
    expect(sizeProblem(MAX_EXPORT_SIDE + 1, 100)).toContain("16,385 × 100 pixels");
    expect(sizeProblem(10_000, 10_000)).toContain("64 megapixels");
    expect(imageFileName("  Café / Orders: Q4 ", "png")).toBe("cafe-orders-q4.png");
    expect(imageFileName(undefined, "svg")).toBe("board.svg");
  });
});
