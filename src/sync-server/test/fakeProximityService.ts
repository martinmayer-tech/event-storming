/**
 * A fake proximity service and token endpoint on one port, for the chat routes (ADR-0213). Its
 * message routes keep the limits of the real service at the pinned commit: 200 messages, 24 hours,
 * 500 characters, and 10 messages in 10 seconds for each sender.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { createProximityClient, type ProximityClient, type ProximityConfig } from "../src/proximity";

export const FAKE_SECRET = "sentinel-proximity-secret-0000207";

export interface FakeMessage {
  id: string;
  at: string;
  from: { kind: "person" | "agent"; id: string; name: string };
  text: string;
  position: { x: number; y: number };
}

export interface FakeCall {
  method: string;
  path: string;
  body: string;
}

const KEEP = 200;
const HOURS_MS = 24 * 60 * 60 * 1000;
const MAX_LENGTH = 500;
const PER_WINDOW = 10;
const WINDOW_MS = 10_000;

export async function startFakeProximityService(options: { now?: () => number } = {}) {
  const now = options.now ?? Date.now;
  const spaces = new Map<string, FakeMessage[]>();
  const sends = new Map<string, number[]>();
  const calls: FakeCall[] = [];
  let count = 0;
  let down = false;

  /** Ids sort by time, as the real service makes them. */
  const nextId = () => `${now().toString(36).padStart(9, "0")}${(count += 1).toString(36).padStart(5, "0")}`;

  function live(space: string): FakeMessage[] {
    const kept = (spaces.get(space) ?? []).filter((message) => Date.parse(message.at) > now() - HOURS_MS);
    spaces.set(space, kept);
    return kept;
  }

  function keep(space: string, message: FakeMessage): void {
    const kept = [...live(space), message];
    spaces.set(space, kept.slice(-KEEP));
  }

  function allow(sender: string): boolean {
    const recent = (sends.get(sender) ?? []).filter((at) => at > now() - WINDOW_MS);
    if (recent.length >= PER_WINDOW) {
      sends.set(sender, recent);
      return false;
    }
    sends.set(sender, [...recent, now()]);
    return true;
  }

  function reply(response: ServerResponse, status: number, body?: unknown): void {
    response.writeHead(status, { "Content-Type": "application/json" });
    response.end(body === undefined ? "" : JSON.stringify(body));
  }

  const server: Server = createServer((request: IncomingMessage, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => (body += chunk.toString()));
    request.on("end", () => {
      const url = new URL(request.url ?? "/", "http://fake.test");
      if (url.pathname === "/token") {
        const ok = body.includes(`client_secret=${FAKE_SECRET}`);
        return reply(response, ok ? 200 : 401, ok ? { access_token: "backend-token", expires_in: 300 } : {});
      }
      calls.push({ method: request.method ?? "", path: `${url.pathname}${url.search}`, body });
      if (down) return reply(response, 500, { error: "internal-error" });
      if (request.headers.authorization !== "Bearer backend-token") return reply(response, 401, { error: "unauthorised" });
      const match = /^\/api\/v1\/spaces\/([^/]+)\/messages$/.exec(url.pathname);
      if (!match?.[1]) return reply(response, 404, { error: "not-found" });
      const space = decodeURIComponent(match[1]);
      if (request.method === "GET") {
        const limit = Number(url.searchParams.get("limit") ?? "50");
        if (!(limit >= 1 && limit <= 200)) return reply(response, 400, { error: "invalid-request" });
        const messages = live(space);
        const start = messages.findIndex(({ id }) => id === url.searchParams.get("after")) + 1;
        return reply(response, 200, { messages: messages.slice(start, start + limit) });
      }
      const sent = JSON.parse(body) as { agent: { id: string; name: string }; text: string; position: { x: number; y: number } };
      const text = sent.text.trim();
      const point = sent.position;
      if (text === "" || [...text].length > MAX_LENGTH || Math.abs(point.x) > 1e9 || Math.abs(point.y) > 1e9) {
        return reply(response, 400, { error: "invalid-request" });
      }
      if (!allow(`agent:${sent.agent.id}`)) return reply(response, 429, { error: "rate-limited" });
      const message: FakeMessage = {
        id: nextId(),
        at: new Date(now()).toISOString(),
        from: { kind: "agent", id: sent.agent.id, name: sent.agent.name },
        text,
        position: point,
      };
      keep(space, message);
      reply(response, 201, message);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const { port } = server.address() as AddressInfo;
  const base = `http://127.0.0.1:${port}`;
  const config: ProximityConfig = {
    publicUrl: "https://chat.example.test",
    url: base,
    tokenUrl: `${base}/token`,
    clientId: "event-storming-backend",
    clientSecret: FAKE_SECRET,
  };
  return {
    config,
    calls,
    /** A client of this fake, to pass to `createSyncServer` as `proximity`. */
    client: (): ProximityClient => createProximityClient({ config }),
    /** A message that a person sent from a page, through the socket of the space. */
    say(space: string, from: { id: string; name: string }, text: string, position: { x: number; y: number }): FakeMessage {
      const message: FakeMessage = { id: nextId(), at: new Date(now()).toISOString(), from: { kind: "person", ...from }, text, position };
      keep(space, message);
      return message;
    },
    messages: (space: string) => live(space),
    /** Drops every message, as a restart of the service does. */
    clear: () => spaces.clear(),
    setDown: (value: boolean) => (down = value),
    stop: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

export type FakeProximityService = Awaited<ReturnType<typeof startFakeProximityService>>;
