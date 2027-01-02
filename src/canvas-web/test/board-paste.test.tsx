// 0000246, 0000247, and 0000249: the paste order, uploads and drops, the Paste panel, and the rail tools (ADR-0255).
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { BoardFilesError, createBoardFilesApi, uploadFailure, type BoardFilesApi } from "../src/boardFilesApi";
import { textureSize } from "../src/boardImages";
import { classifyPaste, itemForFile, listenForPaste, pasteContent, placeFiles, type BoardPasteTarget } from "../src/boardPaste";
import { PastePanel } from "../src/PastePanel";
import { ToolRail } from "../src/ToolRail";

vi.mock("pixi.js", async () => (await import("./pixiFake")).createPixiFake().module);

afterEach(() => cleanup());

const FILE_ID = "7b1f0d64-0f7e-4d8b-9a55-2f3f5b0f5a11";

function fakeTarget(api?: Partial<BoardFilesApi>) {
  const added: unknown[] = [];
  const lines: string[] = [];
  const messages: string[] = [];
  const target: BoardPasteTarget = {
    ...(api ? { api: api as BoardFilesApi } : {}),
    canEdit: () => true,
    centre: () => ({ x: 100, y: 100 }),
    addItems: (inputs) => added.push(...inputs),
    addLines: (text) => {
      lines.push(text);
      return text.split("\n").filter((line) => line.trim() !== "").length;
    },
    announce: (message) => messages.push(message),
  };
  return { target, added, lines, messages };
}

describe("0000249 the paste order (ADR-0255)", () => {
  it("takes files first, then one web address, then lines", () => {
    const file = new File(["x"], "a.png", { type: "image/png" });
    expect(classifyPaste([file], "https://example.com")).toEqual({ kind: "files", files: [file] });
    expect(classifyPaste([], "  https://example.com/a  ")).toEqual({ kind: "link", url: "https://example.com/a" });
    expect(classifyPaste([], "https://a.example\nhttps://b.example")).toEqual({ kind: "lines", text: "https://a.example\nhttps://b.example" });
    expect(classifyPaste([], "javascript:alert(1)")).toEqual({ kind: "lines", text: "javascript:alert(1)" });
    expect(classifyPaste([], "   \n ")).toBeNull();
  });

  it("turns lines into stickies and an address into a link card", async () => {
    const addLink = vi.fn(async () => ({}) as never);
    const { target, lines, messages } = fakeTarget({ addLink });
    await pasteContent(target, { kind: "lines", text: "- Order placed\n- Paid" }, { x: 0, y: 0 });
    expect(lines).toEqual(["- Order placed\n- Paid"]);
    await pasteContent(target, { kind: "link", url: "https://example.com" }, { x: 500, y: 500 });
    expect(addLink).toHaveBeenCalledWith({ url: "https://example.com", x: 340, y: 440 });
    expect(messages).toEqual(["Added 2 stickies.", "Added a link card."]);
    const tooMany = Array.from({ length: 201 }, (_, index) => `n${index}`).join("\n");
    await pasteContent(target, { kind: "lines", text: tooMany }, { x: 0, y: 0 });
    expect(messages.at(-1)).toBe("Paste at most 200 lines at once.");
  });

  it("ignores a paste into a text field and handles one on the board", () => {
    const { target, lines } = fakeTarget();
    const stop = listenForPaste(() => target, () => true);
    const field = document.createElement("textarea");
    document.body.append(field);
    const paste = (on: EventTarget) => {
      const event = new Event("paste", { bubbles: true, cancelable: true }) as ClipboardEvent;
      Object.defineProperty(event, "clipboardData", { value: { files: [], getData: () => "One\nTwo" } });
      on.dispatchEvent(event);
      return event;
    };
    expect(paste(field).defaultPrevented).toBe(false);
    expect(lines).toEqual([]);
    expect(paste(document.body).defaultPrevented).toBe(true);
    expect(lines).toEqual(["One\nTwo"]);
    stop();
    field.remove();
  });
});

describe("0000246 uploads (ADR-0252)", () => {
  it("places an image at its shape and any other file as a card, a step apart", async () => {
    const upload = vi.fn(async (_bytes: Blob, name: string, kind: "image" | "file") =>
      kind === "image"
        ? { id: FILE_ID, kind, mediaType: "image/png", name, size: 10, width: 1920, height: 1080 }
        : { id: FILE_ID, kind, mediaType: "application/octet-stream", name, size: 2048, width: null, height: null },
    );
    const { target, added, messages } = fakeTarget({ upload });
    await placeFiles(target, [new File(["x"], "cat.png", { type: "image/png" }), new File(["y"], "notes.html", { type: "text/html" })], { x: 0, y: 0 });
    expect(upload.mock.calls.map((call) => call[2])).toEqual(["image", "file"]);
    expect(added).toEqual([
      { type: "image", file: FILE_ID, name: "cat.png", x: -240, y: -135, width: 480, height: 270 },
      { type: "file", file: FILE_ID, name: "notes.html", size: 2048, x: 24 - 130, y: 24 - 36 },
    ]);
    expect(messages).toEqual(["Added 2 files."]);
    expect(itemForFile({ id: FILE_ID, kind: "image", mediaType: "image/png", name: "a", size: 1, width: 10, height: 20 }, { x: 0, y: 0 })).toMatchObject({ width: 10, height: 20 });
  });

  it("explains a refused upload, and tells that files need the routes", async () => {
    const upload = vi.fn(async () => {
      throw new BoardFilesError(415, "unsupported-type");
    });
    const { target, added, messages } = fakeTarget({ upload });
    await placeFiles(target, [new File(["x"], "fake.png", { type: "image/png" })], { x: 0, y: 0 });
    expect(added).toEqual([]);
    expect(messages).toEqual(["That image is not a PNG, JPEG, GIF, or WebP."]);
    expect(uploadFailure(new BoardFilesError(413, "file-too-large"))).toBe("That file is larger than 10 MB.");
    const bare = fakeTarget();
    await placeFiles(bare.target, [new File(["x"], "a.txt")], { x: 0, y: 0 });
    expect(bare.messages).toEqual(["Files can't be added to this board."]);
  });

  it("sends the bytes with the bearer token and refuses a file past 10 MB before any request", async () => {
    const calls: Array<{ url: string; init?: RequestInit }> = [];
    const api = createBoardFilesApi({
      baseUrl: "https://es.example",
      canvasId: "c 1",
      getToken: () => "token-1",
      fetch: async (url, init) => {
        calls.push({ url: String(url), init });
        return Response.json({ id: FILE_ID, kind: "file", mediaType: "application/octet-stream", name: "a.txt", size: 1, width: null, height: null }, { status: 201 });
      },
    });
    await api.upload(new Blob(["x"]), "a.txt", "file");
    expect(calls[0]!.url).toBe("https://es.example/api/v1/canvases/c%201/files?name=a.txt&kind=file");
    expect((calls[0]!.init!.headers as Record<string, string>).Authorization).toBe("Bearer token-1");
    await expect(api.upload(new Blob([new Uint8Array(10 * 1024 * 1024 + 1)]), "big.bin", "file")).rejects.toMatchObject({ code: "file-too-large" });
    expect(calls).toHaveLength(1);
    expect(textureSize(4096, 1024)).toEqual({ width: 2048, height: 512 });
  });
});

describe("0000249 the Paste panel and the rail", () => {
  it("adds the pasted text and counts the lines", () => {
    const onAdd = vi.fn();
    const onClose = vi.fn();
    render(<PastePanel onAdd={onAdd} onClose={onClose} />);
    const field = screen.getByRole("textbox", { name: "Paste lines or a link" });
    const add = screen.getByRole("button", { name: "Add to board" });
    expect((add as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(field, { target: { value: "One\n\nTwo" } });
    expect(screen.getByText("2 lines")).toBeTruthy();
    fireEvent.click(add);
    expect(onAdd).toHaveBeenCalledWith("One\n\nTwo");
    expect(onClose).toHaveBeenCalled();
  });

  it("offers Table, Upload, and Paste among the draw tools", () => {
    const onPick = vi.fn();
    const onUpload = vi.fn();
    const onPaste = vi.fn();
    render(<ToolRail kinds={["domain-event"]} onAdd={() => undefined} drawTools={{ active: "select", onPick, onUpload, onPaste }} />);
    const draw = screen.getByRole("list", { name: "Draw tools" });
    fireEvent.click(within(draw).getByRole("button", { name: "Table" }));
    expect(onPick).toHaveBeenCalledWith("table");
    fireEvent.click(within(draw).getByRole("button", { name: "Upload" }));
    fireEvent.click(within(draw).getByRole("button", { name: "Paste" }));
    expect(onUpload).toHaveBeenCalled();
    expect(onPaste).toHaveBeenCalled();
  });
});
