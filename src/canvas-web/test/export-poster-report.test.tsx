// 0000195 and 0000196: Export PDF and Export report in the app (ADR-0208).
import { addLane, addSticky, setCanvasName, type Sticky } from "@event-storming/board-model";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { BoardMenu } from "../src/BoardMenu";
import type { ExportSource } from "../src/ExportImageDialog";
import { ExportPdfDialog } from "../src/ExportPdfDialog";
import { ExportReportDialog, exportBoardReport } from "../src/ExportReportDialog";
import { exportBoardPdf, posterFileName, resetPosterFonts, type PosterFont } from "../src/boardPdfExport";

afterEach(cleanup);

const require = createRequire(import.meta.url);
const font = (weight: string) => new Uint8Array(readFileSync(require.resolve(`@expo-google-fonts/inter/${weight}/Inter_${weight}.ttf`)));
const fonts: PosterFont[] = [
  { file: "Inter-Regular.ttf", style: "normal", bytes: font("400Regular") },
  { file: "Inter-Medium.ttf", style: "500normal", bytes: font("500Medium") },
  { file: "Inter-SemiBold.ttf", style: "600normal", bytes: font("600SemiBold") },
  { file: "Inter-Bold.ttf", style: "bold", bytes: font("700Bold") },
];
const loadFonts = vi.fn(async () => fonts);

beforeAll(() => {
  // jsdom lays out no SVG, so svg2pdf.js measures text through this stand-in.
  (SVGElement.prototype as unknown as { getBBox: () => DOMRect }).getBBox = function (this: SVGElement) {
    return { x: 0, y: 0, width: (this.textContent ?? "").length * 8, height: 16 } as DOMRect;
  };
});

function sticky(id: string, text: string, x: number, y: number, extra: Partial<Sticky> = {}): Sticky {
  return { id, kind: "domain-event", text, x, y, createdAt: 1, ...extra };
}

const timeline = Array.from({ length: 14 }, (_, index) => sticky(`e${index}`, `Event ${index}`, index * 200, 0, index === 6 ? { pivotal: true } : {}));
const source: ExportSource = {
  input: { name: "Checkout flow", stickies: timeline, lanes: [{ id: "l1", name: "Customer", y: -20, height: 200, createdAt: 1 }] },
  selection: [],
  view: { x: 0, y: 0, width: 400, height: 300 },
};

/** Counts the pages of a PDF file. */
function pdfPages(text: string): number {
  return text.match(/\/Type \/Page\b(?!s)/g)?.length ?? 0;
}

describe("0000195 REQ-001: the board menu offers the poster and the report", () => {
  it("opens Export PDF and Export report from the menu", () => {
    render(<BoardMenu doc={new Y.Doc()} canvasId="c1" readOnly imageSource={() => source} />);
    fireEvent.click(screen.getByRole("button", { name: /Your menu/ }));
    const group = screen.getByRole("group", { name: "Canvas file" });
    expect(within(group).getAllByRole("button").map((button) => button.textContent)).toEqual([
      "Export JSON",
      "Export image",
      "Export PDF",
      "Export report",
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Export PDF" }));
    const pdf = screen.getByRole("dialog", { name: "Export PDF" });
    fireEvent.keyDown(pdf, { key: "Escape" });
    fireEvent.click(screen.getByRole("button", { name: /Your menu/ }));
    fireEvent.click(screen.getByRole("button", { name: "Export report" }));
    expect(screen.getByRole("dialog", { name: "Export report" })).toBeTruthy();
  });
});

describe("0000195 REQ-002: the Export PDF dialog", () => {
  it("shows the page count for tiles and for one poster sheet", () => {
    render(<ExportPdfDialog source={source} formatLabel="Big Picture" onClose={() => {}} />);
    const pages = () => screen.getByTestId("export-pdf-pages").textContent ?? "";
    expect(pages()).toMatch(/^\d+ pages: a cover and \d+ A4 pages, \d+ across and 1 down\. Sticky text prints about [\d.]+ mm high\.$/);
    fireEvent.click(screen.getByRole("radio", { name: "One poster sheet" }));
    const paper = screen.getByRole("combobox", { name: "Paper" }) as HTMLSelectElement;
    expect([...paper.options].map((option) => option.value)).toEqual(["A0", "A1", "A2", "A3"]);
    expect(pages()).toMatch(/^2 pages: a cover and one A1 poster sheet\./);
    fireEvent.click(screen.getByRole("checkbox", { name: /Cover page/ }));
    expect(pages()).toMatch(/^1 page: one A1 poster sheet\./);
    expect(screen.queryByRole("radio", { name: "100%" })).toBeNull();
  });

  it("refuses a poster past the page limit", () => {
    const wide: ExportSource = { ...source, input: { stickies: [sticky("a", "A", 0, 0), sticky("b", "B", 300_000, 0)] } };
    render(<ExportPdfDialog source={wide} formatLabel="Big Picture" onClose={() => {}} />);
    fireEvent.click(screen.getByRole("radio", { name: "100%" }));
    expect(screen.getByText(/The limit is 100\./)).toBeTruthy();
    expect((screen.getByRole("button", { name: "Export" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("exports a PDF with one page per tile and a cover, with Inter embedded as real text", async () => {
    resetPosterFonts();
    const save = vi.fn();
    const onClose = vi.fn();
    render(<ExportPdfDialog source={source} formatLabel="Big Picture" onClose={onClose} loadFonts={loadFonts} save={save} />);
    const expected = Number((screen.getByTestId("export-pdf-pages").textContent ?? "").split(" ")[0]);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(save).toHaveBeenCalled(), { timeout: 20_000 });
    const [blob, name] = save.mock.calls[0] as [Blob, string];
    expect(name).toBe("checkout-flow.pdf");
    const text = new TextDecoder("latin1").decode(await blob.arrayBuffer());
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(pdfPages(text)).toBe(expected);
    expect(text).toContain("/MediaBox [0 0 841.88");
    expect(text).toContain("/FontName /Inter");
    // A ToUnicode map lets a reader search and copy the text.
    expect(text).toContain("/ToUnicode");
    expect(text).toContain("/Title (Checkout flow)");
    expect(onClose).toHaveBeenCalled();
  }, 30_000);
});

describe("0000195 REQ-003: the PDF writer", () => {
  it("writes one poster sheet at the paper size, loading the fonts once", async () => {
    resetPosterFonts();
    loadFonts.mockClear();
    const sheet = await exportBoardPdf(source.input, { layout: "poster", paper: "A2", orientation: "portrait", cover: false }, loadFonts);
    const again = await exportBoardPdf(source.input, { layout: "poster", paper: "A3", orientation: "landscape" }, loadFonts);
    expect(loadFonts).toHaveBeenCalledTimes(1);
    expect(sheet.pages).toBe(1);
    expect(again.pages).toBe(2);
    const text = new TextDecoder("latin1").decode(await sheet.blob.arrayBuffer());
    expect(text).toContain("/MediaBox [0 0 1190.55");
    expect(posterFileName(undefined)).toBe("board.pdf");
  }, 30_000);
});

describe("0000196 REQ-001: the Export report dialog", () => {
  function board(): Y.Doc {
    const doc = new Y.Doc();
    setCanvasName(doc, "Checkout flow");
    addLane(doc, { name: "Customer", y: 0, height: 300 });
    addSticky(doc, { text: "Order placed", x: 0, y: 0 });
    addSticky(doc, { text: "Payment taken", x: 300, y: 0, pivotal: true });
    addSticky(doc, { kind: "hotspot", text: "=cmd|' /C calc'!A0", x: 320, y: 150 });
    return doc;
  }

  it("saves the Markdown report with the board picture inside it", async () => {
    const save = vi.fn();
    const makeImage = vi.fn(async () => "data:image/png;base64,AAAA");
    render(<ExportReportDialog doc={board()} input={source.input} onClose={() => {}} makeImage={makeImage} save={save} />);
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    const [blob, name] = save.mock.calls[0] as [Blob, string];
    expect(name).toBe("checkout-flow-report.md");
    const markdown = await blob.text();
    expect(markdown).toContain("# Checkout flow");
    expect(markdown).toContain("### Lane: Customer (2 events)");
    expect(markdown).toContain("![Checkout flow](data:image/png;base64,AAAA)");
    expect(makeImage).toHaveBeenCalledWith(source.input);
  });

  it("saves the CSV with a byte order mark and defused formulas, and leaves the picture out", async () => {
    const save = vi.fn();
    const makeImage = vi.fn(async () => "data:image/png;base64,AAAA");
    render(<ExportReportDialog doc={board()} input={source.input} onClose={() => {}} makeImage={makeImage} save={save} />);
    fireEvent.click(screen.getByRole("radio", { name: "CSV of every sticky" }));
    expect(screen.queryByRole("checkbox", { name: /picture/ })).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "Export" }));
    await waitFor(() => expect(save).toHaveBeenCalled());
    const [blob, name] = save.mock.calls[0] as [Blob, string];
    expect(name).toBe("checkout-flow-stickies.csv");
    const bytes = new Uint8Array(await blob.arrayBuffer());
    expect([...bytes.slice(0, 3)]).toEqual([0xef, 0xbb, 0xbf]);
    const csv = new TextDecoder().decode(bytes.slice(3));
    expect(csv.split("\r\n")[0]).toBe("id,kind,text,note,lane,frame,author,event,pivotal,validated,resolved,rephrase,votes,reactions,x,y");
    expect(csv).toContain(",Hotspot,'=cmd|' /C calc'!A0,");
    expect(makeImage).not.toHaveBeenCalled();
  });

  it("leaves the picture out when the person unticks it", async () => {
    const makeImage = vi.fn(async () => "data:image/png;base64,AAAA");
    const file = await exportBoardReport(board(), { format: "markdown", image: false, input: source.input }, makeImage);
    expect(await file.blob.text()).not.toContain("## Board image");
    expect(makeImage).not.toHaveBeenCalled();
  });
});
