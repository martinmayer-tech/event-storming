/**
 * Paste and drop onto the board (ADR-0255). Files come first, then a single web address becomes a link
 * card, then lines of text become plain stickies in one undo step. A paste into a text field stays there.
 */
import {
  DEFAULT_FILE_CARD_SIZE,
  MAX_PASTE_LINES,
  isWebAddress,
  linesOf,
  type ItemInput,
} from "@event-storming/board-model";
import { isTextField } from "./deleteUndo";
import { uploadFailure, type BoardFile, type BoardFilesApi } from "./boardFilesApi";
import type { ViewPoint } from "./viewport";

/** The image types the server takes. Any other file lands as a file card. */
const IMAGE_TYPES = new Set(["image/png", "image/jpeg", "image/gif", "image/webp"]);
/** The step between files of one paste or drop, so they don't stack exactly. */
const FILE_STEP = 24;
/** The longest side an image takes on the board when it lands. */
const PLACED_IMAGE_SIDE = 480;

export type PasteContent = { kind: "files"; files: File[] } | { kind: "link"; url: string } | { kind: "lines"; text: string } | null;

/** Sorts clipboard content by the order rule of ADR-0255. */
export function classifyPaste(files: readonly File[], text: string): PasteContent {
  if (files.length > 0) return { kind: "files", files: [...files] };
  const trimmed = text.trim();
  if (trimmed === "") return null;
  if (!trimmed.includes("\n") && isWebAddress(trimmed)) return { kind: "link", url: trimmed };
  return linesOf(text).length > 0 ? { kind: "lines", text } : null;
}

/** The item a stored file becomes, centred on a point. */
export function itemForFile(file: BoardFile, at: ViewPoint): ItemInput {
  if (file.kind === "image" && file.width !== null && file.height !== null) {
    const scale = Math.min(1, PLACED_IMAGE_SIDE / Math.max(file.width, file.height));
    const width = Math.max(1, Math.round(file.width * scale));
    const height = Math.max(1, Math.round(file.height * scale));
    return { type: "image", file: file.id, name: file.name, x: Math.round(at.x - width / 2), y: Math.round(at.y - height / 2), width, height };
  }
  const { width, height } = DEFAULT_FILE_CARD_SIZE;
  return { type: "file", file: file.id, name: file.name, size: file.size, x: Math.round(at.x - width / 2), y: Math.round(at.y - height / 2) };
}

/** What the paste and drop paths need from the page. */
export type BoardPasteTarget = {
  /** The file and link routes. Without them a file paste tells the person so, and an address lands as a sticky. */
  api?: BoardFilesApi;
  canEdit(): boolean;
  /** The canvas point a paste lands at: the middle of the view. */
  centre(): ViewPoint;
  /** Writes items as one undo step and selects them. */
  addItems(inputs: readonly ItemInput[]): void;
  /** Turns lines into plain stickies around a point, as one undo step. Returns how many it added. */
  addLines(text: string, at: ViewPoint): number;
  /** Tells the person what happened, in the live region. */
  announce(message: string): void;
};

/** Uploads files one by one and places each as an image or a file card, a step apart. */
export async function placeFiles(target: BoardPasteTarget, files: readonly File[], at: ViewPoint): Promise<void> {
  if (!target.canEdit()) return;
  const api = target.api;
  if (!api) {
    target.announce("Files can't be added to this board.");
    return;
  }
  const inputs: ItemInput[] = [];
  let failure: string | null = null;
  for (const [index, file] of files.entries()) {
    const kind = IMAGE_TYPES.has(file.type) ? "image" : "file";
    try {
      const stored = await api.upload(file, file.name || (kind === "image" ? "pasted image" : "file"), kind);
      inputs.push(itemForFile(stored, { x: at.x + index * FILE_STEP, y: at.y + index * FILE_STEP }));
    } catch (error) {
      failure = uploadFailure(error);
    }
  }
  if (inputs.length > 0) target.addItems(inputs);
  if (failure) target.announce(failure);
  else target.announce(inputs.length === 1 ? "Added the file." : `Added ${inputs.length} files.`);
}

/** Acts on one piece of clipboard content at a point. */
export async function pasteContent(target: BoardPasteTarget, content: PasteContent, at: ViewPoint): Promise<void> {
  if (!content || !target.canEdit()) return;
  if (content.kind === "files") return placeFiles(target, content.files, at);
  if (content.kind === "link" && target.api) {
    try {
      await target.api.addLink({ url: content.url, x: Math.round(at.x - 160), y: Math.round(at.y - 60) });
      target.announce("Added a link card.");
    } catch {
      target.announce("The link card could not be added. Try again.");
    }
    return;
  }
  const text = content.kind === "link" ? content.url : content.text;
  // linesOf keeps the first 200, so the count reads the raw lines.
  const count = text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== "").length;
  if (count > MAX_PASTE_LINES) {
    target.announce(`Paste at most ${MAX_PASTE_LINES} lines at once.`);
    return;
  }
  const added = target.addLines(text, at);
  target.announce(added === 1 ? "Added 1 sticky." : `Added ${added} stickies.`);
}

/**
 * Listens for paste on the document. A paste whose target is a text field, or that happens while the
 * board is not the page's focus area, keeps the browser default. Returns the unsubscribe.
 */
export function listenForPaste(targetOf: () => BoardPasteTarget | null, onBoard: () => boolean): () => void {
  const handle = (event: ClipboardEvent) => {
    const target = targetOf();
    if (!target || isTextField(event.target) || !onBoard() || !target.canEdit()) return;
    const data = event.clipboardData;
    if (!data) return;
    const content = classifyPaste(Array.from(data.files ?? []), data.getData("text/plain"));
    if (!content) return;
    event.preventDefault();
    void pasteContent(target, content, target.centre());
  };
  document.addEventListener("paste", handle);
  return () => document.removeEventListener("paste", handle);
}
