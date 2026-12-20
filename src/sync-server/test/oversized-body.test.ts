import { request } from "node:http";
import { PassThrough } from "node:stream";
import type { IncomingMessage } from "node:http";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MAX_IMPORT_BODY_BYTES } from "../src/canvasApi";
import { createSyncServer } from "../src/index";
import { drainUpload } from "../src/uploadDrain";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

/** 0000142 REQ-001: a client that sends a body over its cap reads the 400 answer (ADR-0159). */

const owner: TestUser = { sub: "upload-owner", email: "upload@example.com", emailVerified: true };
const CANVAS = "oversized";
const CHUNK = Buffer.alloc(64 * 1024, "p");

describe("req-001-oversized-body-answer (0000142)", () => {
  let server: Awaited<ReturnType<typeof createSyncServer>>;
  let keys: TestKeys;
  let provider: HocuspocusProvider;

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
    provider = new HocuspocusProvider({ url: server.url, name: CANVAS, token: () => keys.sign(owner) });
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
  });

  afterAll(async () => {
    provider?.destroy();
    await server?.stop();
  });

  /** Writes the whole body before it looks at the answer, as a client with no early read does. */
  async function upload(method: string, path: string, bytes: number, declared: boolean) {
    const token = await keys.sign(owner);
    return new Promise<{ status?: number; body: string; connection?: string }>((resolve, reject) => {
      const call = request(
        {
          host: "127.0.0.1",
          port: server.port,
          method,
          path,
          headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            ...(declared ? { "Content-Length": String(bytes) } : { "Transfer-Encoding": "chunked" }),
          },
        },
        (response) => {
          let body = "";
          response.setEncoding("utf8");
          response.on("data", (part: string) => (body += part));
          response.on("end", () => resolve({ status: response.statusCode, body, connection: response.headers.connection }));
          response.on("error", reject);
        },
      );
      call.on("error", reject);
      let left = bytes;
      const write = () => {
        while (left > 0) {
          const size = Math.min(left, CHUNK.length);
          left -= size;
          if (!call.write(CHUNK.subarray(0, size))) {
            call.once("drain", write);
            return;
          }
        }
        call.end();
      };
      write();
    });
  }

  const routes = [
    { name: "import", method: "POST", path: `/api/v1/canvases/${CANVAS}/import`, bytes: MAX_IMPORT_BODY_BYTES + 1024 * 1024 },
    { name: "invite", method: "PUT", path: `/api/v1/canvases/${CANVAS}/invites/a%40example.com`, bytes: 1024 * 1024 },
  ];
  for (const { name, method, path, bytes } of routes) {
    for (const declared of [true, false]) {
      it(`AC-1: the ${name} route answers 400 to ${declared ? "a declared" : "a chunked"} oversized body`, async () => {
        // One run can pass by luck, because the fault is a race.
        for (let run = 0; run < 10; run++) {
          expect(await upload(method, path, bytes, declared)).toEqual({
            status: 400,
            body: JSON.stringify({ error: "body-too-large" }),
            connection: "close",
          });
        }
      });
    }
  }

  it("AC-2: the drain stops at its byte limit and at its time limit", async () => {
    const fast = new PassThrough({ highWaterMark: 1024 * 1024 });
    const byBytes = drainUpload(fast as unknown as IncomingMessage, { maxBytes: 100, maxMs: 60_000 });
    fast.write(Buffer.alloc(101));
    await byBytes;

    const silent = new PassThrough();
    const startedAt = performance.now();
    await drainUpload(silent as unknown as IncomingMessage, { maxBytes: 100, maxMs: 50 });
    expect(performance.now() - startedAt).toBeLessThan(5_000);
    expect(silent.listenerCount("data")).toBe(0);
  });

  it("AC-2: the drain ends when the client leaves", async () => {
    const gone = new PassThrough();
    const drained = drainUpload(gone as unknown as IncomingMessage, { maxBytes: 100, maxMs: 60_000 });
    gone.destroy();
    await drained;
  });
});
