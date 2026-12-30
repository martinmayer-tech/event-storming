// 0000024 REQ-003: the agent chat routes, passed to the proximity service (ADR-0035, ADR-0213).
import { request as httpRequest, type IncomingMessage } from "node:http";
import { once } from "node:events";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { MAX_CHAT_BODY_BYTES } from "../src/canvasApi";
import { createSyncServer } from "../src/index";
import { createProximityClient } from "../src/proximity";
import { FAKE_SECRET, startFakeProximityService, type FakeProximityService } from "./fakeProximityService";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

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

describe("0000024 REQ-003 chat routes through the proximity service (ADR-0213)", () => {
  let server: SyncServer;
  let bare: SyncServer;
  let keys: TestKeys;
  let fake: FakeProximityService;
  let counter = 0;
  const logs: unknown[] = [];

  const fresh = (prefix: string) => `${prefix}-${(counter += 1)}`;
  const chatPath = (canvasId: string, query = "") => `/api/v1/canvases/${canvasId}/chat${query}`;

  async function call(
    method: string,
    path: string,
    options: { user?: TestUser | null; token?: string; body?: unknown; rawBody?: string; to?: SyncServer } = {},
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
    return fetch(`http://127.0.0.1:${(options.to ?? server).port}${path}`, { method, headers, body });
  }

  async function claim(canvasId: string, on: SyncServer = server): Promise<void> {
    await on.accessStore.resolveRole(canvasId, { subject: owner.sub, emailVerified: false });
  }

  async function issue(canvasId: string, role: "editor" | "viewer", name: string, on: SyncServer = server) {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { body: { name, role }, to: on });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  async function expectError(response: Response, status: number, error: string): Promise<void> {
    expect({ status: response.status, body: await response.json() }).toEqual({ status, body: { error } });
  }

  async function read(canvasId: string, token: string, query = ""): Promise<ChatPageBody> {
    const response = await call("GET", chatPath(canvasId, query), { token });
    expect(response.status).toBe(200);
    return (await response.json()) as ChatPageBody;
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    fake = await startFakeProximityService();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      proximity: createProximityClient({ config: fake.config, log: (event) => logs.push(event) }),
    });
    bare = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => {} });
  });

  afterAll(async () => {
    await server?.stop();
    await bare?.stop();
    await fake?.stop();
  });

  it("AC-1: an empty canvas reads no message and cursor 0", async () => {
    const canvasId = fresh("chat-empty");
    await claim(canvasId);
    const reader = await issue(canvasId, "viewer", "Reader");
    expect(await read(canvasId, reader.token)).toEqual({ messages: [], cursor: 0 });
    // The route asks the space of the canvas for the most messages that the service keeps.
    expect(fake.calls.at(-1)).toMatchObject({ method: "GET", path: `/api/v1/spaces/canvas%3A${canvasId}/messages?limit=200` });
  });

  it("AC-2: an agent post reaches the service, and a read numbers people's messages too and filters near a point", async () => {
    const canvasId = fresh("chat-near");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor", "Helper");

    const sent = await call("POST", chatPath(canvasId), { token: agent.token, body: { text: " hello ", x: 10, y: 20 } });
    expect(sent.status).toBe(201);
    const message = (await sent.json()) as ChatMessageBody;
    expect(message).toMatchObject({ seq: expect.any(Number), actor: { kind: "agent", id: agent.id, name: "Helper" }, text: "hello", x: 10, y: 20 });
    expect(JSON.parse(fake.calls.filter((entry) => entry.method === "POST").at(-1)?.body ?? "{}")).toEqual({
      agent: { id: agent.id, name: "Helper" },
      text: "hello",
      position: { x: 10, y: 20 },
    });

    // A person sends from the page through the socket of the space, far from the agent.
    fake.say(`canvas:${canvasId}`, { id: owner.sub, name: "olive" }, "far away", { x: 4000, y: 0 });
    const all = await read(canvasId, agent.token);
    expect(all.messages.map((m) => m.text)).toEqual(["hello", "far away"]);
    expect(all.messages[0]).toEqual(message);
    expect(all.messages[1]?.actor).toEqual({ kind: "human", id: owner.sub, name: "olive" });
    expect(all.messages[1]?.seq).toBeGreaterThan(message.seq);
    expect(all.cursor).toBe(all.messages[1]?.seq);

    const near = await read(canvasId, agent.token, "?x=0&y=0");
    expect(near.messages.map((m) => m.text)).toEqual(["hello"]);
    const after = await read(canvasId, agent.token, `?after=${message.seq}`);
    expect(after.messages.map((m) => m.text)).toEqual(["far away"]);
    // A read again gives each message the same number.
    expect((await read(canvasId, agent.token)).messages).toEqual(all.messages);
    // A cursor above every number counts as 0, as after a restart of the sync server.
    expect((await read(canvasId, agent.token, "?after=999999")).messages).toHaveLength(2);

    // The sender counts as present.
    const presence = (await (await call("GET", `/api/v1/canvases/${canvasId}/presence`)).json()) as { actors: { id: string }[] };
    expect(presence.actors.map((a) => a.id)).toContain(agent.id);
  });

  it("a person sends from the page, so the route refuses a person's post", async () => {
    const canvasId = fresh("chat-person");
    await claim(canvasId);
    const before = fake.calls.length;
    await expectError(await call("POST", chatPath(canvasId), { body: { text: "hi", x: 0, y: 0 } }), 403, "forbidden");
    expect(fake.calls.length).toBe(before);
    // A person may still read through the route.
    expect((await call("GET", chatPath(canvasId))).status).toBe(200);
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
    }
    await expectError(await call("GET", chatPath(fresh("chat-unknown"))), 404, "canvas-not-found");

    const before = fake.calls.length;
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
      await expectError(await call("POST", chatPath(canvasId), { token: viewer.token, body }), 400, "invalid-body");
    }
    await expectError(await call("POST", chatPath(canvasId), { token: viewer.token, rawBody: "{not json" }), 400, "invalid-body");
    // A refused body never reaches the service.
    expect(fake.calls.length).toBe(before);

    const badQueries = ["?after=abc", "?after=-1", "?after=1234567890123456", "?x=1", "?y=1", "?x=a&y=1", "?x=1e11&y=0", "?after=1&after=2"];
    for (const query of badQueries) {
      await expectError(await call("GET", chatPath(canvasId, query)), 400, "invalid-query");
    }

    // The service allows 10 messages in 10 seconds for each sender.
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
    expect(JSON.stringify(logs)).not.toContain(FAKE_SECRET);
  });

  it("a point past the reach of the service goes there clamped, and the agent sees the point it sent", async () => {
    const canvasId = fresh("chat-clamp");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor", "Far");
    const sent = await call("POST", chatPath(canvasId), { token: agent.token, body: { text: "edge", x: 5e9, y: -5e9 } });
    expect(sent.status).toBe(201);
    expect((await sent.json()) as ChatMessageBody).toMatchObject({ x: 5e9, y: -5e9 });
    expect(fake.messages(`canvas:${canvasId}`)[0]?.position).toEqual({ x: 1e9, y: -1e9 });
  });

  it("a revoked agent's pending post gets invalid-token and posts nothing (ADR-0149)", async () => {
    const canvasId = fresh("chat-recheck");
    await claim(canvasId);
    const agent = await issue(canvasId, "editor", "Late");
    const body = JSON.stringify({ text: "Late message", x: 1, y: 2 });
    const held = httpRequest({
      host: "127.0.0.1",
      port: server.port,
      method: "POST",
      path: chatPath(canvasId),
      headers: { Authorization: `Bearer ${agent.token}`, "Content-Type": "application/json", "Content-Length": Buffer.byteLength(body) },
    });
    held.write(body.slice(0, 5));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect((await call("DELETE", `/api/v1/canvases/${canvasId}/agent-tokens/${agent.id}`)).status).toBe(204);
    held.end(body.slice(5));
    const [response] = (await once(held, "response")) as [IncomingMessage];
    let text = "";
    for await (const chunk of response) text += String(chunk);
    expect({ status: response.statusCode, body: JSON.parse(text) as unknown }).toEqual({ status: 401, body: { error: "invalid-token" } });
    expect(fake.messages(`canvas:${canvasId}`)).toEqual([]);
  });

  it("without the service, or while it is down, the routes answer 503 after the access checks", async () => {
    const canvasId = fresh("chat-off");
    await claim(canvasId, bare);
    const agent = await issue(canvasId, "editor", "Off", bare);
    for (const method of ["GET", "POST"]) {
      const body = method === "POST" ? { text: "x", x: 0, y: 0 } : undefined;
      await expectError(await call(method, chatPath(canvasId), { token: agent.token, body, to: bare }), 503, "proximity-unavailable");
      await expectError(await call(method, chatPath(canvasId), { user: stranger, body, to: bare }), 403, "forbidden");
    }

    const live = fresh("chat-down");
    await claim(live);
    const helper = await issue(live, "editor", "Helper");
    fake.setDown(true);
    try {
      await expectError(await call("GET", chatPath(live), { token: helper.token }), 503, "proximity-unavailable");
      await expectError(await call("POST", chatPath(live), { token: helper.token, body: { text: "x", x: 0, y: 0 } }), 503, "proximity-unavailable");
    } finally {
      fake.setDown(false);
    }
    expect((await call("GET", chatPath(live), { token: helper.token })).status).toBe(200);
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
      expect((await read(canvasId, writer.token)).messages.map((message) => message.text)).toEqual([text]);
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
