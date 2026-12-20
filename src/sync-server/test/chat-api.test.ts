// 0000024 REQ-003: the chat routes and the stateless chat push (ADR-0035).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { MAX_CHAT_BODY_BYTES } from "../src/canvasApi";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };
const SENTINEL = "sentinel-chat-text-0000024";

interface ChatMessageBody {
  seq: number;
  at: string;
  actor: { kind: string; id: string; name: string };
  text: string;
  x: number;
  y: number;
}
interface ChatPageBody {
  messages: ChatMessageBody[];
  cursor: number;
}

async function waitFor(condition: () => boolean, timeoutMs = WAIT_LIMIT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

describe("0000024 REQ-003 chat routes (ADR-0035)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let counter = 0;
  const providers: HocuspocusProvider[] = [];
  const logs: unknown[] = [];

  const fresh = (prefix: string) => `${prefix}-${(counter += 1)}`;
  const chatPath = (canvasId: string, query = "") => `/api/v1/canvases/${canvasId}/chat${query}`;

  async function call(
    method: string,
    path: string,
    options: { user?: TestUser | null; token?: string; body?: unknown; rawBody?: string } = {},
  ): Promise<Response> {
    const headers = new Headers();
    const user = options.user === undefined ? owner : options.user;
    const token = options.token ?? (user ? await keys.sign(user) : undefined);
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
    let body: string | undefined;
    if (options.body !== undefined || options.rawBody !== undefined) {
      body = options.rawBody ?? JSON.stringify(options.body);
      headers.set("Content-Type", "application/json");
    }
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body });
  }

  async function claim(canvasId: string): Promise<void> {
    await server.accessStore.resolveRole(canvasId, { subject: owner.sub, emailVerified: false });
  }

  async function issue(canvasId: string, role: "editor" | "viewer", name: string) {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { body: { name, role } });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  async function expectError(response: Response, status: number, error: string): Promise<void> {
    expect({ status: response.status, body: await response.json() }).toEqual({ status, body: { error } });
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: an empty canvas reads no message and cursor 0", async () => {
    const canvasId = fresh("chat-empty");
    await claim(canvasId);
    const reader = await issue(canvasId, "viewer", "Reader");
    const response = await call("GET", chatPath(canvasId), { token: reader.token });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ messages: [], cursor: 0 });
  });

  it("AC-2: posts return 201, reach the browser as pushes, and a read near a point filters", async () => {
    const canvasId = fresh("chat-near");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor", "Helper");

    const pushes: ChatMessageBody[] = [];
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(owner),
      onStateless: ({ payload }) => {
        const body = JSON.parse(payload) as { type: string; message?: ChatMessageBody };
        if (body.type === "chat" && body.message) pushes.push(body.message);
      },
    });
    providers.push(provider);
    await waitFor(() => provider.isSynced);

    const sent = await call("POST", chatPath(canvasId), { token: agent.token, body: { text: " hello ", x: 10, y: 20 } });
    expect(sent.status).toBe(201);
    const message = (await sent.json()) as ChatMessageBody;
    expect(message).toMatchObject({ seq: 1, actor: { kind: "agent", id: agent.id, name: "Helper" }, text: "hello", x: 10, y: 20 });

    const far = await call("POST", chatPath(canvasId), { body: { text: "far away", x: 4000, y: 0 } });
    expect(far.status).toBe(201);
    expect(((await far.json()) as ChatMessageBody).actor).toEqual({ kind: "human", id: owner.sub, name: "olive" });

    expect(await waitFor(() => pushes.length === 2)).toBe(true);
    expect(pushes.map((m) => m.text)).toEqual(["hello", "far away"]);
    expect(pushes[0]).toEqual(message);

    const near = (await (await call("GET", chatPath(canvasId, "?x=0&y=0"))).json()) as ChatPageBody;
    expect(near.messages.map((m) => m.text)).toEqual(["hello"]);
    expect(near.cursor).toBe(2);
    const after = (await (await call("GET", chatPath(canvasId, "?after=1"))).json()) as ChatPageBody;
    expect(after.messages.map((m) => m.text)).toEqual(["far away"]);

    // The sender counts as present.
    const presence = (await (await call("GET", `/api/v1/canvases/${canvasId}/presence`)).json()) as {
      actors: { id: string }[];
    };
    expect(presence.actors.map((a) => a.id)).toContain(agent.id);
  });

  it("NFR-001: a post reaches a connected browser with p95 below 500 ms", async () => {
    const canvasId = fresh("chat-latency");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor", "Timer");
    const seen = new Map<string, number>();
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(owner),
      onStateless: ({ payload }) => {
        const body = JSON.parse(payload) as { type: string; message?: ChatMessageBody };
        if (body.type === "chat" && body.message) seen.set(body.message.text, performance.now());
      },
    });
    providers.push(provider);
    await waitFor(() => provider.isSynced);
    const delays: number[] = [];
    for (let i = 0; i < 20; i += 1) {
      // Stay under the send limit of 10 per 10 s with two senders.
      const token = i % 2 === 0 ? agent.token : undefined;
      const text = `ping ${i}`;
      const start = performance.now();
      const response = await call("POST", chatPath(canvasId), token ? { token, body: { text, x: 0, y: 0 } } : { body: { text, x: 0, y: 0 } });
      expect(response.status).toBe(201);
      expect(await waitFor(() => seen.has(text))).toBe(true);
      delays.push((seen.get(text) ?? 0) - start);
    }
    delays.sort((a, b) => a - b);
    expect(delays[Math.ceil(delays.length * 0.95) - 1]).toBeLessThan(500);
  });

  it("AC-3: access, input, and rate checks, with no chat text in any log line", async () => {
    const canvasId = fresh("chat-checks");
    await claim(canvasId);
    const viewer = await issue(canvasId, "viewer", "Watcher");
    const revoked = await issue(canvasId, "editor", "Gone");
    expect((await call("DELETE", `/api/v1/canvases/${canvasId}/agent-tokens/${revoked.id}`)).status).toBe(204);

    const viewerPost = await call("POST", chatPath(canvasId), { token: viewer.token, body: { text: SENTINEL, x: 1, y: 1 } });
    expect(viewerPost.status).toBe(201);

    for (const method of ["GET", "POST"]) {
      const body = method === "POST" ? { text: "x", x: 0, y: 0 } : undefined;
      await expectError(await call(method, chatPath(canvasId), { token: revoked.token, body }), 401, "invalid-token");
      await expectError(await call(method, chatPath(canvasId), { user: null, body }), 401, "invalid-token");
      await expectError(await call(method, chatPath(canvasId), { user: stranger, body }), 403, "forbidden");
      await expectError(await call(method, chatPath(fresh("chat-unknown")), { body }), 404, "canvas-not-found");
    }

    const badBodies = [
      { text: "", x: 0, y: 0 },
      { text: "a".repeat(501), x: 0, y: 0 },
      { text: "nul\u0000", x: 0, y: 0 },
      { text: "far", x: 1e11, y: 0 },
      { text: "no point" },
      { text: "extra", x: 0, y: 0, colour: "red" },
      [],
      "text",
    ];
    for (const body of badBodies) {
      await expectError(await call("POST", chatPath(canvasId), { body }), 400, "invalid-body");
    }
    await expectError(await call("POST", chatPath(canvasId), { rawBody: "{not json" }), 400, "invalid-body");
    await expectError(
      await call("POST", chatPath(canvasId), { rawBody: JSON.stringify({ text: "a", x: 0, y: 0, pad: "p".repeat(9000) }) }),
      400,
      "body-too-large",
    );

    const badQueries = ["?after=abc", "?after=-1", "?after=1234567890123456", "?x=1", "?y=1", "?x=a&y=1", "?x=1e11&y=0", "?after=1&after=2"];
    for (const query of badQueries) {
      await expectError(await call("GET", chatPath(canvasId, query)), 400, "invalid-query");
    }

    for (let i = 0; i < 9; i += 1) {
      expect((await call("POST", chatPath(canvasId), { token: viewer.token, body: { text: `m${i}`, x: 0, y: 0 } })).status).toBe(201);
    }
    await expectError(
      await call("POST", chatPath(canvasId), { token: viewer.token, body: { text: SENTINEL, x: 0, y: 0 } }),
      429,
      "rate-limited",
    );
    expect(logs.some((event) => JSON.stringify(event).includes("rate-limited"))).toBe(true);
    expect(JSON.stringify(logs)).not.toContain(SENTINEL);
  });

  describe("0000082 REQ-001 chat body cap (ADR-0098)", () => {
    const escape = (json: string) =>
      json.replace(/[\u007f-\uffff]/g, (c) => `\\u${c.charCodeAt(0).toString(16).padStart(4, "0")}`);

    it("AC-1: 500 emoji escaped as \\uXXXX get 201 and the message stored", async () => {
      const canvasId = fresh("chat-escaped");
      await claim(canvasId);
      const writer = await issue(canvasId, "viewer", "Writer");
      const text = "\u{1F600}".repeat(500);
      const rawBody = escape(JSON.stringify({ text, x: 0, y: 0 }));
      expect(Buffer.byteLength(rawBody)).toBeGreaterThan(6000);
      const response = await call("POST", chatPath(canvasId), { token: writer.token, rawBody });
      expect(response.status).toBe(201);
      const read = (await (await call("GET", chatPath(canvasId), { token: writer.token })).json()) as {
        messages: { text: string }[];
      };
      expect(read.messages.map((message) => message.text)).toEqual([text]);
    });

    it("AC-2: a chat body over 8,192 bytes gets body-too-large", async () => {
      const canvasId = fresh("chat-cap");
      await claim(canvasId);
      const writer = await issue(canvasId, "viewer", "Writer");
      const rawBody = JSON.stringify({ text: "a", x: 0, y: 0, pad: "p".repeat(8200) });
      expect(Buffer.byteLength(rawBody)).toBeGreaterThan(8192);
      await expectError(await call("POST", chatPath(canvasId), { token: writer.token, rawBody }), 400, "body-too-large");
      expect(MAX_CHAT_BODY_BYTES).toBe(8192);
    });
  });
});
