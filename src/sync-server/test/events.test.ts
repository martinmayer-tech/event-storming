import { performance } from "node:perf_hooks";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, deleteSticky, updateSticky, type Sticky } from "@event-storming/board-model";
import WebSocket from "ws";
import * as Y from "yjs";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;
type Message = Record<string, unknown> & { type: string };

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };

const ONE_MIB = 1024 * 1024;

/** How far into a clock second the expiry test signs, the worst case for token life (ADR-0065). */
const LATE_IN_SECOND_MS = 900;

/** Waits until at least `LATE_IN_SECOND_MS` into the current clock second. */
async function lateInSecond(): Promise<void> {
  const into = Date.now() % 1000;
  if (into < LATE_IN_SECOND_MS) await new Promise((resolve) => setTimeout(resolve, LATE_IN_SECOND_MS - into));
}

/** The milliseconds from now until the token's exp claim. */
function lifeLeftMs(token: string): number {
  const payload = JSON.parse(Buffer.from(token.split(".")[1] as string, "base64url").toString("utf8")) as { exp: number };
  return payload.exp * 1000 - Date.now();
}

async function waitFor(condition: () => boolean, timeoutMs = WAIT_LIMIT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 5));
  }
  return condition();
}

function waitForSynced(provider: HocuspocusProvider, timeoutMs = WAIT_LIMIT_MS): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) {
      resolve();
      return;
    }
    const timer = setTimeout(() => reject(new Error("provider did not sync")), timeoutMs);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

/** An open event stream that records each message with its arrival time. */
interface Stream {
  socket: WebSocket;
  messages: { message: Message; at: number }[];
  /** Resolves with the close code and the time the close arrived. */
  closed: Promise<{ code: number; at: number }>;
  /** Resolves with the first message at or after `from` that matches. */
  next: (match: (message: Message) => boolean, from?: number, timeoutMs?: number) => Promise<{ message: Message; at: number; index: number }>;
}

interface StreamOptions {
  token?: string;
  via?: "header" | "protocol" | "query";
  origin?: string;
}

interface Refusal {
  status: number;
  body: unknown;
}

describe("req-003-event-stream: JSON event stream WebSocket (U6)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  const providers: HocuspocusProvider[] = [];
  const sockets: WebSocket[] = [];
  let counter = 0;

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  const eventsPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/events`;

  function streamUrl(canvasId: string, options: StreamOptions) {
    const headers: Record<string, string> = {};
    const protocols: string[] = [];
    if (options.origin !== undefined) headers.Origin = options.origin;
    let url = `ws://127.0.0.1:${server.port}${eventsPath(canvasId)}`;
    if (options.token !== undefined) {
      if (options.via === "query") url += `?token=${encodeURIComponent(options.token)}`;
      else if (options.via === "protocol") protocols.push("event-storming.v1", `bearer.${options.token}`);
      else headers.Authorization = `Bearer ${options.token}`;
    }
    return { url, headers, protocols };
  }

  function openStream(canvasId: string, options: StreamOptions): Promise<Stream> {
    const { url, headers, protocols } = streamUrl(canvasId, options);
    const socket = new WebSocket(url, protocols, { headers });
    sockets.push(socket);
    const messages: Stream["messages"] = [];
    const waiters = new Set<() => void>();
    socket.on("message", (data) => {
      messages.push({ message: JSON.parse(String(data)) as Message, at: performance.now() });
      for (const wake of [...waiters]) wake();
    });
    const closed = new Promise<{ code: number; at: number }>((resolve) => {
      socket.on("close", (code) => resolve({ code, at: performance.now() }));
    });
    function next(
      match: (message: Message) => boolean,
      from = 0,
      timeoutMs = WAIT_LIMIT_MS,
    ): Promise<{ message: Message; at: number; index: number }> {
      return new Promise((resolve, reject) => {
        const check = () => {
          for (let index = from; index < messages.length; index += 1) {
            const entry = messages[index];
            if (entry && match(entry.message)) {
              waiters.delete(check);
              clearTimeout(timer);
              resolve({ ...entry, index });
              return;
            }
          }
        };
        const timer = setTimeout(() => {
          waiters.delete(check);
          reject(new Error("no matching stream message"));
        }, timeoutMs);
        waiters.add(check);
        check();
      });
    }
    return new Promise((resolve, reject) => {
      socket.once("open", () => resolve({ socket, messages, closed, next }));
      socket.once("unexpected-response", (_request, response) => {
        reject(new Error(`refused with ${response.statusCode}`));
      });
      socket.once("error", reject);
    });
  }

  /** Opens a stream that the server must refuse, and returns the HTTP status and JSON body. */
  function refusal(canvasId: string, options: StreamOptions): Promise<Refusal> {
    const { url, headers, protocols } = streamUrl(canvasId, options);
    const socket = new WebSocket(url, protocols, { headers });
    sockets.push(socket);
    return new Promise((resolve, reject) => {
      socket.once("open", () => reject(new Error("the stream opened")));
      socket.once("error", () => undefined);
      socket.once("unexpected-response", (_request, response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => {
          const text = Buffer.concat(chunks).toString("utf8");
          resolve({ status: response.statusCode ?? 0, body: JSON.parse(text) as unknown });
        });
      });
    });
  }

  async function call(method: string, path: string, token: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  function connect(canvasId: string, token: string | (() => Promise<string>)): HocuspocusProvider {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token });
    providers.push(provider);
    return provider;
  }

  /** The owner opens the canvas, which claims it. The provider stays connected. */
  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = connect(canvasId, () => keys.sign(owner));
    await waitForSynced(provider);
    return provider;
  }

  /** Adds a human member through an invite that the member's first connection accepts. */
  async function addMember(canvasId: string, user: TestUser, role: "editor" | "viewer") {
    await server.accessStore.putInvite(canvasId, user.email ?? "", role, owner.sub);
    const provider = connect(canvasId, () => keys.sign(user));
    await waitForSynced(provider);
    return provider;
  }

  async function issue(canvasId: string, role: "editor" | "viewer"): Promise<{ id: string; token: string }> {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, await keys.sign(owner), {
      name: `${role} agent`,
      role,
    });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => {
        logs.push(event);
      },
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
    while (sockets.length > 0) sockets.pop()?.terminate();
  });

  afterAll(async () => {
    await server?.stop();
  });

  describe("req-003-event-stream: AC-1 a new stream gets a snapshot", () => {
    it("AC-1: an empty canvas sends a snapshot with no stickies to a viewer agent token in the subprotocol list", async () => {
      const canvasId = fresh("empty");
      await claim(canvasId);
      const agent = await issue(canvasId, "viewer");

      const stream = await openStream(canvasId, { token: agent.token, via: "protocol" });
      const first = await stream.next(() => true);

      expect(first.index).toBe(0);
      expect(first.message).toEqual({ type: "snapshot", stickies: [] });
    });

    it("AC-1: a snapshot holds the same 3 stickies as GET stickies, in the same order, with the token in the header", async () => {
      const canvasId = fresh("three");
      await claim(canvasId);
      const writer = await issue(canvasId, "editor");
      const reader = await issue(canvasId, "viewer");
      for (const text of ["one", "two", "three"]) {
        const response = await call("POST", `/api/v1/canvases/${canvasId}/stickies`, writer.token, {
          text,
          x: 1,
          y: 2,
        });
        expect(response.status).toBe(201);
      }
      const listed = (await (
        await call("GET", `/api/v1/canvases/${canvasId}/stickies`, reader.token)
      ).json()) as Sticky[];

      const stream = await openStream(canvasId, { token: reader.token, via: "header" });
      const first = await stream.next(() => true);

      expect(listed).toHaveLength(3);
      expect(first.message).toEqual({ type: "snapshot", stickies: listed });
    });
  });

  describe("req-003-event-stream: AC-2 each change arrives with its actor", () => {
    it("AC-2: a browser add, a REST agent edit, and a Yjs agent delete arrive in order with their actors", async () => {
      const canvasId = fresh("actors");
      await claim(canvasId);
      const browser = await addMember(canvasId, editor, "editor");
      const restAgent = await issue(canvasId, "editor");
      const yjsAgent = await issue(canvasId, "editor");
      const reader = await issue(canvasId, "viewer");
      const yjsProvider = connect(canvasId, yjsAgent.token);
      await waitForSynced(yjsProvider);

      const stream = await openStream(canvasId, { token: reader.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");

      const sticky = addSticky(browser.document, { text: "from the browser", kind: "command", x: 10, y: 20 });
      const added = await stream.next((m) => m.type === "sticky.added");
      expect(added.message).toEqual({
        type: "sticky.added",
        stickyId: sticky.id,
        sticky,
        actor: { kind: "human", id: editor.sub },
      });

      const patched = await call("PATCH", `/api/v1/canvases/${canvasId}/stickies/${sticky.id}`, restAgent.token, {
        text: "edited by the agent",
      });
      expect(patched.status).toBe(200);
      const updated = await stream.next((m) => m.type === "sticky.updated");
      expect(updated.message).toEqual({
        type: "sticky.updated",
        stickyId: sticky.id,
        changes: { text: "edited by the agent" },
        actor: { kind: "agent", id: restAgent.id },
      });

      expect(await waitFor(() => yjsProvider.document.getMap("stickies").has(sticky.id))).toBe(true);
      expect(deleteSticky(yjsProvider.document, sticky.id)).toBe(true);
      const deleted = await stream.next((m) => m.type === "sticky.deleted");
      expect(deleted.message).toEqual({
        type: "sticky.deleted",
        stickyId: sticky.id,
        actor: { kind: "agent", id: yjsAgent.id },
      });

      expect(stream.messages.map((entry) => entry.message.type)).toEqual([
        "snapshot",
        "sticky.added",
        "sticky.updated",
        "sticky.deleted",
      ]);
      expect(logs.filter((e) => e.event === "events-actor-unknown")).toEqual([]);
    });

    it("AC-2: a REST human write names the OIDC subject, and a move sends only x and y", async () => {
      const canvasId = fresh("human-rest");
      await claim(canvasId);
      const reader = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: reader.token, via: "protocol" });
      await stream.next((m) => m.type === "snapshot");

      const ownerToken = await keys.sign(owner);
      const created = (await (
        await call("POST", `/api/v1/canvases/${canvasId}/stickies`, ownerToken, { text: "a", x: 0, y: 0 })
      ).json()) as Sticky;
      const added = await stream.next((m) => m.type === "sticky.added");
      expect(added.message.actor).toEqual({ kind: "human", id: owner.sub });

      await call("PATCH", `/api/v1/canvases/${canvasId}/stickies/${created.id}`, ownerToken, { x: 5, y: 6 });
      const moved = await stream.next((m) => m.type === "sticky.updated");
      expect(moved.message).toEqual({
        type: "sticky.updated",
        stickyId: created.id,
        changes: { x: 5, y: 6 },
        actor: { kind: "human", id: owner.sub },
      });
    });

    it("REQ-004: a note-only edit sends sticky.updated with the note (ADR-0024)", async () => {
      const canvasId = fresh("note-edit");
      await claim(canvasId);
      const reader = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: reader.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");

      const ownerToken = await keys.sign(owner);
      const created = (await (
        await call("POST", `/api/v1/canvases/${canvasId}/stickies`, ownerToken, { text: "a", x: 0, y: 0 })
      ).json()) as Sticky;
      await stream.next((m) => m.type === "sticky.added");

      await call("PATCH", `/api/v1/canvases/${canvasId}/stickies/${created.id}`, ownerToken, { note: "Runs on Kafka" });
      const noted = await stream.next((m) => m.type === "sticky.updated");
      expect(noted.message).toEqual({
        type: "sticky.updated",
        stickyId: created.id,
        changes: { note: "Runs on Kafka" },
        actor: { kind: "human", id: owner.sub },
      });

      await call("PATCH", `/api/v1/canvases/${canvasId}/stickies/${created.id}`, ownerToken, { note: "" });
      const cleared = await stream.next((m) => m.type === "sticky.updated", noted.index + 1);
      expect(cleared.message).toEqual({
        type: "sticky.updated",
        stickyId: created.id,
        changes: { note: "" },
        actor: { kind: "human", id: owner.sub },
      });
    });

    it("AC-2: a change reaches the stream with p95 below 200 ms over 100 writes from a browser and a REST agent", async () => {
      const canvasId = fresh("latency");
      await claim(canvasId);
      const browser = await addMember(canvasId, editor, "editor");
      const restAgent = await issue(canvasId, "editor");
      const reader = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: reader.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");
      const sticky = addSticky(browser.document, { text: "start", x: 0, y: 0 });
      await stream.next((m) => m.type === "sticky.added");

      const samples: number[] = [];
      for (let i = 0; i < 100; i += 1) {
        const text = `write ${i}`;
        if (i % 2 === 0) {
          // Let the browser see the last REST write first, so its write does not race it.
          const previous = i === 0 ? "start" : `write ${i - 1}`;
          const entry = browser.document.getMap<Y.Map<unknown>>("stickies").get(sticky.id);
          expect(await waitFor(() => entry?.get("text") === previous)).toBe(true);
        }
        const from = stream.messages.length;
        const start = performance.now();
        if (i % 2 === 0) {
          updateSticky(browser.document, sticky.id, { text });
        } else {
          void call("PATCH", `/api/v1/canvases/${canvasId}/stickies/${sticky.id}`, restAgent.token, { text });
        }
        const arrived = await stream.next(
          (m) => m.type === "sticky.updated" && (m.changes as { text?: string }).text === text,
          from,
        );
        samples.push(arrived.at - start);
      }

      const p50 = percentile(samples, 50);
      const p95 = percentile(samples, 95);
      console.info(`U6 write to event stream over 100 writes: p50 ${p50.toFixed(2)} ms, p95 ${p95.toFixed(2)} ms`);
      expect(samples).toHaveLength(100);
      expect(p95).toBeLessThan(200);
    });
  });

  describe("0000086 REQ-001 stream empty note (ADR-0102)", () => {
    it("AC-1: a sticky written with an empty note arrives with no note, as the sticky route reads it", async () => {
      const canvasId = fresh("empty-note");
      await claim(canvasId);
      const browser = await addMember(canvasId, editor, "editor");
      const reader = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: reader.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");

      const id = "22222222-2222-4222-8222-222222222222";
      const fields = { id, kind: "domain-event", text: "a", x: 0, y: 0, createdAt: 1, note: "" };
      browser.document.getMap("stickies").set(id, new Y.Map<unknown>(Object.entries(fields)));
      const added = await stream.next((m) => m.type === "sticky.added");
      const sticky = added.message.sticky as Record<string, unknown>;
      expect("note" in sticky).toBe(false);
      const read = await call("GET", `/api/v1/canvases/${canvasId}/stickies/${id}`, reader.token);
      expect(read.status).toBe(200);
      expect(sticky).toEqual(await read.json());
    });

    it("AC-2: a sticky with a note arrives with that note", async () => {
      const canvasId = fresh("real-note");
      await claim(canvasId);
      const browser = await addMember(canvasId, editor, "editor");
      const reader = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: reader.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");

      const sticky = addSticky(browser.document, { text: "b", kind: "command", x: 1, y: 2, note: "Kafka" });
      const added = await stream.next((m) => m.type === "sticky.added");
      expect(added.message.sticky).toEqual(sticky);
      expect(sticky.note).toBe("Kafka");
    });
  });

  describe("req-003-event-stream: AC-3 lost access closes the stream", () => {
    it("AC-3: revoking the agent token and removing the human member close both streams with 4401 within 1 s", async () => {
      const canvasId = fresh("revoke");
      await claim(canvasId);
      await addMember(canvasId, viewer, "viewer");
      const agent = await issue(canvasId, "viewer");
      const agentStream = await openStream(canvasId, { token: agent.token, via: "protocol" });
      const humanStream = await openStream(canvasId, { token: await keys.sign(viewer), via: "header" });
      await agentStream.next((m) => m.type === "snapshot");
      await humanStream.next((m) => m.type === "snapshot");

      const ownerToken = await keys.sign(owner);
      const revokedAt = performance.now();
      const revoked = await call("DELETE", `/api/v1/canvases/${canvasId}/agent-tokens/${agent.id}`, ownerToken);
      expect(revoked.status).toBe(204);
      const agentClose = await agentStream.closed;

      const removedAt = performance.now();
      const removed = await call("DELETE", `/api/v1/canvases/${canvasId}/members/${viewer.sub}`, ownerToken);
      expect(removed.status).toBe(204);
      const humanClose = await humanStream.closed;

      const agentMs = agentClose.at - revokedAt;
      const humanMs = humanClose.at - removedAt;
      console.info(`U6 close after revocation ${agentMs.toFixed(2)} ms, after member removal ${humanMs.toFixed(2)} ms`);
      expect(agentClose.code).toBe(4401);
      expect(humanClose.code).toBe(4401);
      expect(agentMs).toBeLessThan(1000);
      expect(humanMs).toBeLessThan(1000);
    });

    it("0000068 REQ-002 AC-1: a role change keeps the member's stream open, and a removal still closes it", async () => {
      const canvasId = fresh("role-stream");
      await claim(canvasId);
      await addMember(canvasId, viewer, "viewer");
      const stream = await openStream(canvasId, { token: await keys.sign(viewer), via: "header" });
      await stream.next((m) => m.type === "snapshot");
      let closed = false;
      stream.socket.on("close", () => {
        closed = true;
      });

      const ownerToken = await keys.sign(owner);
      const promoted = await call("PUT", `/api/v1/canvases/${canvasId}/invites/${viewer.email ?? ""}`, ownerToken, {
        role: "editor",
      });
      expect(promoted.status).toBe(200);
      expect(await waitFor(() => closed, 300)).toBe(false);
      const added = await call("POST", `/api/v1/canvases/${canvasId}/stickies`, ownerToken, { text: "after", x: 0, y: 0 });
      expect(added.status).toBe(201);
      await stream.next((m) => m.type === "sticky.added");

      const removed = await call("DELETE", `/api/v1/canvases/${canvasId}/members/${viewer.sub}`, ownerToken);
      expect(removed.status).toBe(204);
      expect((await stream.closed).code).toBe(4401);
    });

    it("AC-3: an expired OIDC token closes the stream with 4401", async () => {
      const canvasId = fresh("expiry");
      await claim(canvasId);
      // Signing late in a clock second meets the worst case on every run (ADR-0065).
      await lateInSecond();
      const token = await keys.sign(owner, { expiresIn: 2 });
      // The token keeps close to 1 s of life, so the stream opens before it expires.
      expect(lifeLeftMs(token)).toBeGreaterThan(LATE_IN_SECOND_MS);
      const stream = await openStream(canvasId, { token, via: "header" });
      await stream.next((m) => m.type === "snapshot");

      const closed = await stream.closed;

      expect(closed.code).toBe(4401);
    });

    it("AC-3: a client message over 1 MiB closes with 1009, a ping gets a pong, and other messages get no reply", async () => {
      const canvasId = fresh("inbound");
      await claim(canvasId);
      const agent = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: agent.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");

      stream.socket.send(JSON.stringify({ type: "hello" }));
      stream.socket.send("not json");
      stream.socket.send(JSON.stringify({ type: "ping" }));
      const pong = await stream.next((m) => m.type === "pong");
      expect(pong.message).toEqual({ type: "pong" });
      expect(stream.messages.map((entry) => entry.message.type)).toEqual(["snapshot", "pong"]);

      stream.socket.send("x".repeat(ONE_MIB + 1));
      const closed = await stream.closed;

      expect(closed.code).toBe(1009);
    });
  });

  describe("req-003-event-stream: refused upgrades", () => {
    it("refuses a missing token with 401 invalid-token", async () => {
      const canvasId = fresh("no-token");
      await claim(canvasId);

      expect(await refusal(canvasId, {})).toEqual({ status: 401, body: { error: "invalid-token" } });
    });

    it("refuses an agent token of another canvas with 401 invalid-token", async () => {
      const canvasId = fresh("other-a");
      const otherId = fresh("other-b");
      await claim(canvasId);
      await claim(otherId);
      const agent = await issue(otherId, "viewer");

      expect(await refusal(canvasId, { token: agent.token, via: "protocol" })).toEqual({
        status: 401,
        body: { error: "invalid-token" },
      });
    });

    it("refuses a signed-in non-member with 403 forbidden", async () => {
      const canvasId = fresh("stranger");
      await claim(canvasId);

      expect(await refusal(canvasId, { token: await keys.sign(stranger) })).toEqual({
        status: 403,
        body: { error: "forbidden" },
      });
    });

    it("refuses an unknown canvas with 404 canvas-not-found and does not claim it", async () => {
      const canvasId = fresh("unknown");

      expect(await refusal(canvasId, { token: await keys.sign(stranger) })).toEqual({
        status: 404,
        body: { error: "canvas-not-found" },
      });
      expect(await server.accessStore.canvasExists(canvasId)).toBe(false);
    });

    it("refuses a foreign origin with 403 origin before the token check", async () => {
      const canvasId = fresh("origin");
      await claim(canvasId);
      const agent = await issue(canvasId, "viewer");

      expect(await refusal(canvasId, { token: agent.token, origin: "https://evil.example" })).toEqual({
        status: 403,
        body: { error: "origin" },
      });
      // An allowed origin opens the stream.
      const stream = await openStream(canvasId, { token: agent.token, origin: TEST_ORIGIN });
      await stream.next((m) => m.type === "snapshot");
    });

    it("0000141 AC-1: a valid token in the URL gets 401 invalid-token (ADR-0157)", async () => {
      const canvasId = fresh("url-token");
      await claim(canvasId);
      const agent = await issue(canvasId, "viewer");

      expect(await refusal(canvasId, { token: agent.token, via: "query" })).toEqual({
        status: 401,
        body: { error: "invalid-token" },
      });
    });

    it("0000141 AC-2: the answer names the stream protocol and never the token (ADR-0157)", async () => {
      const canvasId = fresh("protocol");
      await claim(canvasId);
      const agent = await issue(canvasId, "viewer");
      const url = `ws://127.0.0.1:${server.port}${eventsPath(canvasId)}`;

      // The token comes first, because `ws` picks the first name by default.
      for (const offered of [[`bearer.${agent.token}`, "event-storming.v1"], [`bearer.${await keys.sign(owner)}`, "event-storming.v1"]]) {
        const socket = new WebSocket(url, offered, { headers: { Origin: TEST_ORIGIN } });
        sockets.push(socket);
        await new Promise((resolve, reject) => {
          socket.once("open", resolve);
          socket.once("error", reject);
        });
        expect(socket.protocol).toBe("event-storming.v1");
      }
    });

    it("never logs the token or the query string", async () => {
      const canvasId = fresh("logs");
      await claim(canvasId);
      const agent = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: agent.token, via: "protocol" });
      await stream.next((m) => m.type === "snapshot");
      await refusal(canvasId, { token: "esa_bad", via: "query" });
      await refusal(canvasId, { token: "esa_bad", via: "protocol" });
      stream.socket.close();
      await stream.closed;

      expect(await waitFor(() => logs.some((e) => e.event === "events-closed" && e.canvasId === canvasId))).toBe(true);
      const text = JSON.stringify(logs);
      expect(text).not.toContain(agent.token);
      expect(text).not.toContain("esa_bad");
      expect(text).not.toContain("token=");
      expect(logs).toContainEqual({ event: "events-opened", canvasId, actorKind: "agent" });
    });
  });

  describe("req-003-event-stream: streams share the port with Yjs sync", () => {
    it("syncs two Yjs providers on the root path while a stream is open on the same port", async () => {
      const canvasId = fresh("shared-port");
      const ownerProvider = await claim(canvasId);
      const agent = await issue(canvasId, "viewer");
      const stream = await openStream(canvasId, { token: agent.token, via: "header" });
      await stream.next((m) => m.type === "snapshot");
      const browser = await addMember(canvasId, editor, "editor");

      const sticky = addSticky(browser.document, { text: "shared", x: 1, y: 1 });

      expect(await waitFor(() => ownerProvider.document.getMap("stickies").has(sticky.id))).toBe(true);
      await stream.next((m) => m.type === "sticky.added" && m.stickyId === sticky.id);
    });

    it("keeps the canvas loaded for a stream, so a second stream gets the live state", async () => {
      const canvasId = fresh("feed");
      const ownerProvider = await claim(canvasId);
      const agent = await issue(canvasId, "viewer");
      const first = await openStream(canvasId, { token: agent.token, via: "header" });
      await first.next((m) => m.type === "snapshot");
      const sticky = addSticky(ownerProvider.document, { text: "live", x: 0, y: 0 });
      await first.next((m) => m.type === "sticky.added");

      ownerProvider.destroy();
      const second = await openStream(canvasId, { token: agent.token, via: "protocol" });
      const snapshot = await second.next((m) => m.type === "snapshot");

      expect(snapshot.message.stickies).toEqual([sticky]);
      first.socket.close();
      second.socket.close();
      await Promise.all([first.closed, second.closed]);
    });

    it("closes every stream when the server stops", async () => {
      const own = await createSyncServer({
        port: 0,
        auth: { verifier: keys.verifier },
        allowedOrigins: [TEST_ORIGIN],
        logger: () => undefined,
      });
      const canvasId = fresh("stop");
      const provider = new HocuspocusProvider({ url: own.url, name: canvasId, token: () => keys.sign(owner) });
      await waitForSynced(provider);
      const socket = new WebSocket(`ws://127.0.0.1:${own.port}${eventsPath(canvasId)}`, {
        headers: { Authorization: `Bearer ${await keys.sign(owner)}` },
      });
      const opened = new Promise<void>((resolve, reject) => {
        socket.once("message", () => resolve());
        socket.once("error", reject);
      });
      const closed = new Promise<number>((resolve) => socket.once("close", (code) => resolve(code)));
      await opened;
      provider.destroy();

      await own.stop();

      expect(await closed).toBe(1001);
    });
  });
});
