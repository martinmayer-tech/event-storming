import { Server } from "@hocuspocus/server";
import { createPostgresStorage } from "./storage";

export type LogEvent = Record<string, unknown>;
export type Logger = (event: LogEvent) => void;

export interface SyncServerOptions {
  port: number;
  host?: string;
  logger?: Logger;
  /** PostgreSQL connection string. Without it the server keeps canvases in memory. */
  databaseUrl?: string;
}

export interface SyncServer {
  port: number;
  url: string;
  stop: () => Promise<void>;
}

const MAX_CANVAS_ID_LENGTH = 64;
const CANVAS_ID_PATTERN = new RegExp(`^[a-z0-9-]{1,${MAX_CANVAS_ID_LENGTH}}$`);
const MAX_MESSAGE_BYTES = 1024 * 1024;

export function isValidCanvasId(id: string): boolean {
  return CANVAS_ID_PATTERN.test(id);
}

const stdoutLogger: Logger = (event) => {
  process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), ...event })}\n`);
};

export async function createSyncServer(options: SyncServerOptions): Promise<SyncServer> {
  const log = options.logger ?? stdoutLogger;

  const storage = options.databaseUrl
    ? createPostgresStorage({ databaseUrl: options.databaseUrl, log })
    : undefined;
  // Fail fast: migrate before the server accepts any connection.
  await storage?.start();

  const server = new Server({
    ...(storage ? { extensions: [storage.extension], debounce: 500, maxDebounce: 2000 } : {}),
    port: options.port,
    address: options.host ?? "127.0.0.1",
    quiet: true,
    stopOnSignals: false,
    websocketOptions: { maxPayload: MAX_MESSAGE_BYTES },
    async onConnect({ documentName, socketId }) {
      if (!isValidCanvasId(documentName)) {
        log({
          event: "rejected",
          // Raw input is untrusted: log a bounded prefix; JSON.stringify escapes it.
          canvasId: documentName.slice(0, MAX_CANVAS_ID_LENGTH),
          reason: "invalid-canvas-id",
          socketId,
        });
        // A thrown value without `message` denies the document without a console trace.
        throw { reason: "invalid-canvas-id" };
      }
    },
    async connected({ documentName, socketId }) {
      log({ event: "connected", canvasId: documentName, socketId });
    },
    async onDisconnect({ documentName, socketId }) {
      log({ event: "disconnected", canvasId: documentName, socketId });
    },
    async onRequest({ request, response }) {
      const path = (request.url ?? "").split("?")[0];
      if (request.method === "GET" && path === "/health") {
        response.writeHead(200, { "Content-Type": "application/json" });
        response.end(JSON.stringify({ status: "ok" }));
        // Hocuspocus skips its default response when the hook rejects with a falsy value.
        throw null;
      }
    },
  });

  try {
    await server.listen();
  } catch (error) {
    await storage?.stop();
    throw error;
  }
  const port = server.address.port;

  return {
    port,
    url: `ws://127.0.0.1:${port}`,
    async stop() {
      // destroy() stores every loaded document, so close the pool afterwards.
      await server.destroy();
      await storage?.stop();
    },
  };
}
