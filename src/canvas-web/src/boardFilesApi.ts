/**
 * Client for the board file and link routes (ADR-0252, ADR-0253, src/sync-server/docs/openapi.yaml).
 * The bytes travel with the bearer token, so a file never needs a public address.
 */
import { MAX_FILE_BYTES, type Item } from "@event-storming/board-model";
import type { BearerSource } from "./auth";

export type FileKind = "image" | "file";

/** A stored file as `POST /files` answers it. */
export interface BoardFile {
  id: string;
  kind: FileKind;
  mediaType: string;
  name: string;
  size: number;
  width: number | null;
  height: number | null;
}

export interface BoardFilesApi {
  upload(bytes: Blob, name: string, kind: FileKind): Promise<BoardFile>;
  /** The stored bytes of a file. */
  read(fileId: string): Promise<Blob>;
  /** Adds a link card through the server's guarded fetch. The server writes the item. */
  addLink(input: { url: string; x: number; y: number }): Promise<Item>;
}

export class BoardFilesError extends Error {
  /**
   * @param status The HTTP status of the refusal, or 0 before any request.
   * @param code The `error` field of the response body, such as `file-too-large`.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The file request failed (${status}${code ? ` ${code}` : ""}).`);
    this.name = "BoardFilesError";
  }
}

/** What a person reads when an upload fails. */
export function uploadFailure(error: unknown): string {
  const code = error instanceof BoardFilesError ? error.code : undefined;
  if (code === "file-too-large") return `That file is larger than ${MAX_FILE_BYTES / 1024 / 1024} MB.`;
  if (code === "unsupported-type") return "That image is not a PNG, JPEG, GIF, or WebP.";
  if (code === "files-full") return "This board holds its most files.";
  if (error instanceof BoardFilesError && error.status === 403) return "Only editors can add files.";
  return "The file did not upload. Try again.";
}

async function refusal(response: Response): Promise<BoardFilesError> {
  let code: string | undefined;
  try {
    const body = (await response.json()) as { error?: unknown };
    if (typeof body.error === "string") code = body.error;
  } catch {
    // A body that is not JSON names no code.
  }
  return new BoardFilesError(response.status, code);
}

export function createBoardFilesApi(options: { baseUrl: string; canvasId: string; getToken: BearerSource; fetch?: typeof fetch }): BoardFilesApi {
  const send = options.fetch ?? ((input: RequestInfo | URL, init?: RequestInit) => fetch(input, init));
  const root = `${options.baseUrl}/api/v1/canvases/${encodeURIComponent(options.canvasId)}`;
  const auth = async () => ({ Authorization: `Bearer ${await options.getToken()}` });
  return {
    async upload(bytes, name, kind) {
      if (bytes.size > MAX_FILE_BYTES) throw new BoardFilesError(413, "file-too-large");
      const query = new URLSearchParams({ name, kind });
      const response = await send(`${root}/files?${query.toString()}`, {
        method: "POST",
        headers: { ...(await auth()), "Content-Type": "application/octet-stream" },
        body: bytes,
      });
      if (!response.ok) throw await refusal(response);
      return (await response.json()) as BoardFile;
    },
    async read(fileId) {
      const response = await send(`${root}/files/${encodeURIComponent(fileId)}`, { headers: await auth() });
      if (!response.ok) throw await refusal(response);
      return response.blob();
    },
    async addLink(input) {
      const response = await send(`${root}/links`, {
        method: "POST",
        headers: { ...(await auth()), "Content-Type": "application/json" },
        body: JSON.stringify(input),
      });
      if (!response.ok) throw await refusal(response);
      return (await response.json()) as Item;
    },
  };
}

/** Saves a stored file through a temporary object address, never opened as a page. */
export async function downloadFile(api: BoardFilesApi, fileId: string, name: string): Promise<void> {
  const blob = await api.read(fileId);
  const address = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement("a");
    anchor.href = address;
    anchor.download = name;
    anchor.rel = "noopener";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    // The click starts the save at once, so the address may go after a short wait.
    setTimeout(() => URL.revokeObjectURL(address), 10_000);
  }
}
