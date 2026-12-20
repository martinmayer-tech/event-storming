import type { IncomingMessage, ServerResponse } from "node:http";

/**
 * Lets a client finish an upload that the server has refused (ADR-0159). A socket closed with
 * unread data resets the link, and the client then loses the answer.
 */

/** The most the server reads and drops after a refusal. */
export const DRAIN_MAX_BYTES = 32 * 1024 * 1024;
/** The longest the server waits for the rest of a refused upload. */
export const DRAIN_MAX_MS = 5_000;

export interface DrainLimits {
  maxBytes: number;
  maxMs: number;
}

/** Reads and drops the rest of a request. Resolves at its end, at a limit, or when the client leaves. */
export function drainUpload(
  request: IncomingMessage,
  { maxBytes, maxMs }: DrainLimits = { maxBytes: DRAIN_MAX_BYTES, maxMs: DRAIN_MAX_MS },
): Promise<void> {
  return new Promise((resolve) => {
    if (request.complete || request.destroyed) {
      resolve();
      return;
    }
    let size = 0;
    const onData = (chunk: Buffer) => {
      size += chunk.length;
      if (size > maxBytes) finish();
    };
    const finish = () => {
      clearTimeout(timer);
      request.off("data", onData).off("end", finish).off("close", finish).off("error", finish);
      request.pause();
      resolve();
    };
    const timer = setTimeout(finish, maxMs);
    request.on("data", onData).once("end", finish).once("close", finish).once("error", finish);
    request.resume();
  });
}

/** Sends the whole answer at once, then closes the connection after the upload ends or meets a limit. */
export async function refuseUpload(
  request: IncomingMessage,
  response: ServerResponse,
  status: number,
  body: unknown,
  headers: Record<string, string>,
): Promise<void> {
  const text = JSON.stringify(body);
  response.writeHead(status, {
    ...headers,
    "Content-Type": "application/json",
    "Content-Length": String(Buffer.byteLength(text)),
    Connection: "close",
  });
  response.write(text);
  await drainUpload(request);
  response.end();
}
