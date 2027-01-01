// 0000183: team agent tokens, the boards a team token creates, and their routes (ADR-0194).
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { performance } from "node:perf_hooks";
import { fileURLToPath } from "node:url";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { DEFAULT_CANVAS_NAME, setCanvasName } from "@event-storming/board-model";
import pg from "pg";
import WebSocket from "ws";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryAccessStore, createPostgresAccessStore, type AccessStore } from "../src/access";
import { MAX_ACTIVE_TEAM_TOKENS, MAX_TEAM_TOKEN_BOARDS } from "../src/agentTokens";
import { createSyncServer, type SyncServerOptions } from "../src/index";
import type { Person } from "../src/team";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const SPEC_PATH = fileURLToPath(new URL("../docs/openapi.yaml", import.meta.url));
const AGENT_API_DOC_PATH = fileURLToPath(new URL("../../../docs/agent-api.md", import.meta.url));
const SECRET_PATTERN = /^esa_[A-Za-z0-9_-]{43}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const TEAM_TOKENS = "/api/v1/team/agent-tokens";
const CANVASES = "/api/v1/canvases";

interface TokenRecord {
  id: string;
  name: string;
  role: string;
  scope: string;
  canvasId: string | null;
  boards: { canvasId: string; name: string }[];
  issuer: { id: string; name: string };
  createdAt: string;
  expiresAt: string;
  status?: string;
}

interface IssuedToken extends TokenRecord {
  token: string;
}

interface Stream {
  socket: WebSocket;
  /** Resolves on the first message. */
  first: Promise<unknown>;
  /** Resolves with the close code and the time the close arrived. */
  closed: Promise<{ code: number; at: number }>;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitForSynced(provider: HocuspocusProvider, timeoutMs = PATIENCE_MS): Promise<void> {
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

function refusalReason(provider: HocuspocusProvider, timeoutMs = 5000): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("no refusal")), timeoutMs);
    provider.on("authenticationFailed", ({ reason }: { reason: string }) => {
      clearTimeout(timer);
      resolve(reason);
    });
  });
}

/** Reads the paths and their methods from the OpenAPI file, as the canvas API test does. */
function specRoutes(): Map<string, Set<string>> {
  const routes = new Map<string, Set<string>>();
  let inPaths = false;
  let current: Set<string> | undefined;
  for (const line of readFileSync(SPEC_PATH, "utf8").split("\n")) {
    if (/^\S/.test(line)) {
      inPaths = line.startsWith("paths:");
      current = undefined;
      continue;
    }
    if (!inPaths) continue;
    const path = /^ {2}(\/\S*):\s*$/.exec(line);
    if (path?.[1]) {
      current = new Set();
      routes.set(path[1], current);
      continue;
    }
    const method = /^ {4}(get|post|put|patch|delete|options|head):\s*$/.exec(line);
    if (method?.[1]) current?.add(method[1].toUpperCase());
  }
  return routes;
}

/** One running server with a memory team: an Owner, an Admin, and a Member. */
function teamHarness() {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  const people = {} as { owner: Person; admin: Person; member: Person };
  const providers: HocuspocusProvider[] = [];
  const sockets: WebSocket[] = [];
  let counter = 0;

  async function start(extra: Partial<SyncServerOptions> = {}): Promise<void> {
    await server?.stop();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
      teamDirectory: team,
      ...extra,
    });
  }

  beforeEach(async () => {
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    people.owner = team.seed({ username: "olive", firstName: "Olive", lastName: "Owner", role: "owner" });
    people.admin = team.seed({ username: "adam", firstName: "Adam", lastName: "Admin", role: "admin" });
    people.member = team.seed({ username: "mia", firstName: "Mia", lastName: "Member" });
  });

  afterEach(async () => {
    while (providers.length > 0) providers.pop()?.destroy();
    while (sockets.length > 0) sockets.pop()?.terminate();
    await server?.stop();
  });

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  function sign(person: Person): Promise<string> {
    return keys.sign({ sub: person.id, email: person.email ?? undefined, emailVerified: true, username: person.username });
  }

  /** Calls the server as a person or with a raw bearer token. */
  async function call(as: Person | string, method: string, path: string, body?: unknown): Promise<Response> {
    const token = typeof as === "string" ? as : await sign(as);
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function errorOf(response: Response): Promise<[number, string]> {
    return [response.status, ((await response.json()) as { error: string }).error];
  }

  function connect(canvasId: string, token: string | (() => Promise<string>)): HocuspocusProvider {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token });
    providers.push(provider);
    return provider;
  }

  /** A person opens the canvas, which claims it. The provider stays connected. */
  async function claim(canvasId: string, person: Person = people.owner): Promise<HocuspocusProvider> {
    const provider = connect(canvasId, () => sign(person));
    await waitForSynced(provider);
    return provider;
  }

  /** Opens an event stream with the token in the subprotocol list. */
  function openStream(canvasId: string, token: string): Promise<Stream> {
    const socket = new WebSocket(
      `ws://127.0.0.1:${server.port}/api/v1/canvases/${canvasId}/events`,
      ["event-storming.v1", `bearer.${token}`],
      { headers: { Origin: TEST_ORIGIN } },
    );
    sockets.push(socket);
    const first = new Promise<unknown>((resolve) => socket.once("message", (data) => resolve(JSON.parse(String(data)))));
    const closed = new Promise<{ code: number; at: number }>((resolve) => {
      socket.on("close", (code) => resolve({ code, at: performance.now() }));
    });
    return new Promise((resolve, reject) => {
      socket.once("open", () => resolve({ socket, first, closed }));
      socket.once("unexpected-response", (_request, response) => reject(new Error(`refused with ${response.statusCode}`)));
      socket.once("error", reject);
    });
  }

  /** Opens a stream that the server must refuse, and returns the HTTP status and JSON body. */
  function streamRefusal(canvasId: string, token: string): Promise<{ status: number; body: unknown }> {
    const socket = new WebSocket(
      `ws://127.0.0.1:${server.port}/api/v1/canvases/${canvasId}/events`,
      ["event-storming.v1", `bearer.${token}`],
      { headers: { Origin: TEST_ORIGIN } },
    );
    sockets.push(socket);
    return new Promise((resolve, reject) => {
      socket.once("open", () => reject(new Error("the stream opened")));
      socket.once("error", () => undefined);
      socket.once("unexpected-response", (_request, response) => {
        const chunks: Buffer[] = [];
        response.on("data", (chunk: Buffer) => chunks.push(chunk));
        response.on("end", () => {
          resolve({ status: response.statusCode ?? 0, body: JSON.parse(Buffer.concat(chunks).toString("utf8")) as unknown });
        });
      });
    });
  }

  /** The canvas owner issues a canvas token through the existing route. */
  async function issueCanvasToken(canvasId: string, person: Person, body: Record<string, unknown>): Promise<IssuedToken> {
    const response = await call(person, "POST", `/api/v1/canvases/${canvasId}/agent-tokens`, body);
    expect(response.status).toBe(201);
    return (await response.json()) as IssuedToken;
  }

  /** An Owner or Admin issues a team token. */
  async function issueTeam(person: Person, body: Record<string, unknown> = { name: "Builder", role: "editor" }): Promise<IssuedToken> {
    const response = await call(person, "POST", TEAM_TOKENS, body);
    expect(response.status).toBe(201);
    return (await response.json()) as IssuedToken;
  }

  /** A team token creates a board and returns its id. */
  async function createBoard(secret: string): Promise<string> {
    const response = await call(secret, "POST", CANVASES);
    expect(response.status).toBe(201);
    return ((await response.json()) as { canvasId: string }).canvasId;
  }

  async function listTokens(person: Person = people.owner): Promise<TokenRecord[]> {
    const response = await call(person, "GET", TEAM_TOKENS);
    expect(response.status).toBe(200);
    return ((await response.json()) as { tokens: TokenRecord[] }).tokens;
  }

  return {
    get server() {
      return server;
    },
    get team() {
      return team;
    },
    people,
    start,
    fresh,
    sign,
    call,
    errorOf,
    connect,
    claim,
    openStream,
    streamRefusal,
    issueCanvasToken,
    issueTeam,
    createBoard,
    listTokens,
  };
}

describe("0000183 team agent tokens: list (ADR-0194)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("Owner and Admin list every token with board names and issuer names, oldest first, and no secret", async () => {
    await h.start();
    const named = h.fresh("named");
    const ownerBoard = await h.claim(named);
    setCanvasName(ownerBoard.document, "Order flow");
    const canvasToken = await h.issueCanvasToken(named, people.owner, { name: "Reader", role: "viewer" });
    await sleep(5);
    const teamToken = await h.issueTeam(people.admin, { name: "Builder", role: "editor" });
    const created = await h.createBoard(teamToken.token);

    const expected: TokenRecord[] = [
      {
        id: canvasToken.id,
        name: "Reader",
        role: "viewer",
        scope: "canvas",
        canvasId: named,
        boards: [{ canvasId: named, name: "Order flow" }],
        issuer: { id: people.owner.id, name: "Olive Owner" },
        createdAt: canvasToken.createdAt,
        expiresAt: canvasToken.expiresAt,
        status: "active",
      },
      {
        id: teamToken.id,
        name: "Builder",
        role: "editor",
        scope: "team",
        canvasId: null,
        boards: [{ canvasId: created, name: DEFAULT_CANVAS_NAME }],
        issuer: { id: people.admin.id, name: "Adam Admin" },
        createdAt: teamToken.createdAt,
        expiresAt: teamToken.expiresAt,
        status: "active",
      },
    ];
    // The board name reaches the list once the store keeps the canvas.
    await expect.poll(() => h.listTokens(people.owner), { timeout: 10_000 }).toEqual(expected);
    for (const viewer of [people.owner, people.admin]) {
      const response = await call(viewer, "GET", TEAM_TOKENS);
      const text = await response.text();
      expect(JSON.parse(text)).toEqual({ tokens: expected });
      expect(text).not.toContain(canvasToken.token);
      expect(text).not.toContain(teamToken.token);
      expect(text).not.toContain("esa_");
      expect(text).not.toMatch(/hash/i);
    }
  });

  it("names an issuer by username without a full name, and as Removed person when the team has no such person", async () => {
    await h.start();
    const plain = h.team.seed({ username: "pat", firstName: "", lastName: "", role: "admin" });
    const fromPlain = await h.issueTeam(plain, { name: "Plain", role: "viewer" });
    // A canvas owner outside the team directory issues a canvas token.
    const outsider = h.team.seed({ username: "otto" });
    const board = h.fresh("outsider");
    await h.claim(board, outsider);
    const fromOutsider = await h.issueCanvasToken(board, outsider, { name: "Outsider", role: "viewer" });
    await h.team.delete(outsider.id);

    const tokens = await h.listTokens();
    expect(tokens.find((t) => t.id === fromPlain.id)?.issuer).toEqual({ id: plain.id, name: "pat" });
    expect(tokens.find((t) => t.id === fromOutsider.id)?.issuer).toEqual({ id: outsider.id, name: "Removed person" });
  });

  it("refuses Members with 403 not-allowed and agent tokens with 403 human-only on every route", async () => {
    await h.start();
    const board = h.fresh("refuse");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Reader", role: "editor" });
    const teamToken = await h.issueTeam(people.owner);
    const target = `${TEAM_TOKENS}/${teamToken.id}`;

    expect(await errorOf(await call(people.member, "GET", TEAM_TOKENS))).toEqual([403, "not-allowed"]);
    expect(await errorOf(await call(people.member, "POST", TEAM_TOKENS, { name: "M", role: "editor" }))).toEqual([403, "not-allowed"]);
    expect(await errorOf(await call(people.member, "DELETE", target))).toEqual([403, "not-allowed"]);
    for (const secret of [canvasToken.token, teamToken.token]) {
      expect(await errorOf(await call(secret, "GET", TEAM_TOKENS))).toEqual([403, "human-only"]);
      expect(await errorOf(await call(secret, "POST", TEAM_TOKENS, { name: "A", role: "editor" }))).toEqual([403, "human-only"]);
      expect(await errorOf(await call(secret, "DELETE", target))).toEqual([403, "human-only"]);
    }
    const forged = await h.call(`not-a-token`, "GET", TEAM_TOKENS);
    expect(forged.status).toBe(401);
    // Nothing changed: the team token is still active and only the two tokens exist.
    expect((await h.listTokens()).map((t) => t.id)).toEqual([canvasToken.id, teamToken.id]);
  });
});

describe("0000183 team agent tokens: issue (ADR-0194)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("an Owner and an Admin each issue a team token: 201 with the esa_ secret once", async () => {
    await h.start();
    const fromOwner = await h.issueTeam(people.owner, { name: "Builder", role: "editor" });
    expect(fromOwner).toEqual({
      id: expect.stringMatching(UUID),
      name: "Builder",
      role: "editor",
      scope: "team",
      canvasId: null,
      boards: [],
      issuer: { id: people.owner.id, name: "Olive Owner" },
      createdAt: expect.any(String),
      expiresAt: expect.any(String),
      status: "active",
      token: expect.stringMatching(SECRET_PATTERN),
    });
    expect(Date.parse(fromOwner.expiresAt) - Date.parse(fromOwner.createdAt)).toBe(7 * DAY_MS);

    const fromAdmin = await h.issueTeam(people.admin, { name: "Reader", role: "viewer", expiresInDays: 7 });
    expect(fromAdmin).toMatchObject({ scope: "team", role: "viewer", issuer: { id: people.admin.id, name: "Adam Admin" } });
    expect(Date.parse(fromAdmin.expiresAt) - Date.parse(fromAdmin.createdAt)).toBe(7 * DAY_MS);

    const { token: secret, ...record } = fromOwner;
    expect(await h.listTokens()).toContainEqual(record);
    expect(JSON.stringify(await h.listTokens())).not.toContain(secret);
  });

  it("refuses a bad body with 400 invalid-body and issues nothing", async () => {
    await h.start();
    const bodies: unknown[] = [
      { name: "", role: "editor" },
      { name: "Builder", role: "owner" },
      { name: "Builder" },
      { name: "Builder", role: "editor", extra: 1 },
      { name: "Builder", role: "editor", expiresInDays: 0 },
      { name: "Builder", role: "editor", expiresInDays: 366 },
      { name: "Builder", role: "editor", expiresInDays: "7" },
      { name: "agent@example.com", role: "editor" },
      ["Builder"],
    ];
    for (const body of bodies) {
      expect(await errorOf(await call(people.owner, "POST", TEAM_TOKENS, body)), JSON.stringify(body)).toEqual([400, "invalid-body"]);
    }
    const notJson = await fetch(`http://127.0.0.1:${h.server.port}${TEAM_TOKENS}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await h.sign(people.owner)}`, "Content-Type": "application/json" },
      body: "{",
    });
    expect(await errorOf(notJson)).toEqual([400, "invalid-body"]);
    expect(await h.listTokens()).toEqual([]);
  });

  it(`refuses the token past ${MAX_ACTIVE_TEAM_TOKENS} with 409 token-limit, and a revoke frees a place`, async () => {
    await h.start();
    const issued: IssuedToken[] = [];
    for (let i = 0; i < MAX_ACTIVE_TEAM_TOKENS; i += 1) issued.push(await h.issueTeam(people.owner, { name: `T${i}`, role: "viewer" }));
    expect(await errorOf(await call(people.admin, "POST", TEAM_TOKENS, { name: "Late", role: "viewer" }))).toEqual([409, "token-limit"]);
    expect((await call(people.owner, "DELETE", `${TEAM_TOKENS}/${issued[0]?.id}`)).status).toBe(204);
    expect((await call(people.admin, "POST", TEAM_TOKENS, { name: "Late", role: "viewer" })).status).toBe(201);
  });
});

describe("0000183 team agent tokens: revoke (ADR-0194)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("revokes a canvas token and a team token with 204, and a second revoke gets 404 token-not-found", async () => {
    await h.start();
    const board = h.fresh("revoke");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Reader", role: "editor" });
    const teamToken = await h.issueTeam(people.owner);
    const created = await h.createBoard(teamToken.token);

    // An Admin who owns neither board revokes both.
    for (const token of [canvasToken, teamToken]) {
      const response = await call(people.admin, "DELETE", `${TEAM_TOKENS}/${token.id}`);
      expect(response.status).toBe(204);
      expect(await response.text()).toBe("");
      expect(await errorOf(await call(people.admin, "DELETE", `${TEAM_TOKENS}/${token.id}`))).toEqual([404, "token-not-found"]);
    }
    expect(await h.listTokens()).toEqual([]);
    expect(await errorOf(await call(canvasToken.token, "GET", `/api/v1/canvases/${board}/stickies`))).toEqual([401, "invalid-token"]);
    expect(await errorOf(await call(teamToken.token, "GET", `/api/v1/canvases/${created}/stickies`))).toEqual([401, "invalid-token"]);
    expect(await errorOf(await call(teamToken.token, "POST", CANVASES))).toEqual([401, "invalid-token"]);
  });

  it("answers 400 invalid-token-id for a malformed id and 404 token-not-found for an unknown one", async () => {
    await h.start();
    expect(await errorOf(await call(people.owner, "DELETE", `${TEAM_TOKENS}/not-a-uuid`))).toEqual([400, "invalid-token-id"]);
    expect(await errorOf(await call(people.owner, "DELETE", `${TEAM_TOKENS}/00000000-0000-4000-8000-000000000000`))).toEqual([
      404,
      "token-not-found",
    ]);
  });

  it("security: revoking a team token closes its Yjs connection and event stream on every board it created within 1 s", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    const boards = [await h.createBoard(teamToken.token), await h.createBoard(teamToken.token)];
    // The first close of each provider, by board. A provider closes again on each reconnect attempt.
    const firstCloses = new Map<string, number>();
    const streams: Stream[] = [];
    for (const board of boards) {
      const provider = h.connect(board, teamToken.token);
      await waitForSynced(provider);
      provider.on("close", () => {
        if (!firstCloses.has(board)) firstCloses.set(board, performance.now());
      });
      const stream = await h.openStream(board, teamToken.token);
      await stream.first;
      streams.push(stream);
    }
    // The issuer's own connection to the first board stays open.
    const issuer = await h.claim(boards[0] as string, people.admin);
    let issuerClosed = false;
    issuer.on("close", () => {
      issuerClosed = true;
    });

    const startedAt = performance.now();
    const response = await call(people.owner, "DELETE", `${TEAM_TOKENS}/${teamToken.id}`);
    expect(response.status).toBe(204);
    const streamCloses = await Promise.all(streams.map((stream) => stream.closed));
    await expect.poll(() => firstCloses.size, { timeout: 1000, interval: 10 }).toBe(2);
    const providerCloses = [...firstCloses.values()];

    const slowest = Math.max(...providerCloses.map((at) => at - startedAt), ...streamCloses.map((c) => c.at - startedAt));
    console.info(`0000183 team token revocation closed 2 Yjs connections and 2 streams in ${slowest.toFixed(2)} ms`);
    expect(slowest).toBeLessThan(1000);
    expect(streamCloses.map((c) => c.code)).toEqual([4401, 4401]);
    expect(issuerClosed).toBe(false);

    for (const board of boards) {
      expect(await refusalReason(h.connect(board, teamToken.token))).toBe("invalid-token");
      expect(await h.streamRefusal(board, teamToken.token)).toEqual({ status: 401, body: { error: "invalid-token" } });
    }
  });

  it("security: revoking a canvas token through the team route closes its connection and stream within 1 s", async () => {
    await h.start();
    const board = h.fresh("canvas-revoke");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Reader", role: "viewer" });
    const provider = h.connect(board, canvasToken.token);
    await waitForSynced(provider);
    let providerClosedAt = 0;
    provider.on("close", () => {
      if (!providerClosedAt) providerClosedAt = performance.now();
    });
    const stream = await h.openStream(board, canvasToken.token);
    await stream.first;

    const startedAt = performance.now();
    expect((await call(people.admin, "DELETE", `${TEAM_TOKENS}/${canvasToken.id}`)).status).toBe(204);
    const streamClose = await stream.closed;
    await expect.poll(() => providerClosedAt, { timeout: 1000, interval: 10 }).toBeGreaterThan(0);
    expect(streamClose.at - startedAt).toBeLessThan(1000);
    expect(providerClosedAt - startedAt).toBeLessThan(1000);
  });
});

describe("0000201 team agent tokens: rotate and regenerate (ADR-0211)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("an Admin rotates a team token and a board token: 200 with a new secret once, and the old secrets end", async () => {
    await h.start();
    const board = h.fresh("rotate");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Reader", role: "viewer" });
    const teamToken = await h.issueTeam(people.owner, { name: "Builder", role: "editor" });
    const created = await h.createBoard(teamToken.token);

    for (const [token, scope] of [[canvasToken, "canvas"], [teamToken, "team"]] as const) {
      const response = await call(people.admin, "POST", `${TEAM_TOKENS}/${token.id}/rotate`, { expiresIn: "14d" });
      expect(response.status).toBe(200);
      const rotated = (await response.json()) as IssuedToken;
      expect(rotated).toMatchObject({ id: token.id, name: token.name, scope, status: "active" });
      expect(rotated.issuer.id).toBe(people.owner.id);
      expect(rotated.token).toMatch(SECRET_PATTERN);
      expect(rotated.token).not.toBe(token.token);
      expect(Date.parse(rotated.expiresAt) - Date.now()).toBeGreaterThan(13 * DAY_MS);
      token.token = rotated.token;
    }
    // The team token keeps its board, and the new secret works there.
    const listed = await h.listTokens();
    expect(listed.find((t) => t.id === teamToken.id)?.boards.map((b) => b.canvasId)).toEqual([created]);
    expect((await call(teamToken.token, "GET", `/api/v1/canvases/${created}/stickies`)).status).toBe(200);
    expect((await call(canvasToken.token, "GET", `/api/v1/canvases/${board}/stickies`)).status).toBe(200);
  });

  it("closes the old secret's connection and stream within 1 s", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    const board = await h.createBoard(teamToken.token);
    const stream = await h.openStream(board, teamToken.token);
    await stream.first;
    const startedAt = performance.now();
    expect((await call(people.admin, "POST", `${TEAM_TOKENS}/${teamToken.id}/rotate`, {})).status).toBe(200);
    const streamClose = await stream.closed;
    expect(streamClose.at - startedAt).toBeLessThan(1000);
    expect(await h.streamRefusal(board, teamToken.token)).toEqual({ status: 401, body: { error: "invalid-token" } });
  });

  it("refuses Members, agents, a bad body, a malformed id, and a revoked token", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.owner);
    const path = `${TEAM_TOKENS}/${teamToken.id}/rotate`;
    expect(await errorOf(await call(people.member, "POST", path, {}))).toEqual([403, "not-allowed"]);
    expect(await errorOf(await call(teamToken.token, "POST", path, {}))).toEqual([403, "human-only"]);
    expect(await errorOf(await call(people.admin, "POST", path, { expiresIn: "forever" }))).toEqual([400, "invalid-body"]);
    expect(await errorOf(await call(people.admin, "POST", path, { role: "viewer" }))).toEqual([400, "invalid-body"]);
    expect(await errorOf(await call(people.admin, "POST", `${TEAM_TOKENS}/not-a-uuid/rotate`, {}))).toEqual([
      400,
      "invalid-token-id",
    ]);
    expect((await call(people.admin, "DELETE", `${TEAM_TOKENS}/${teamToken.id}`)).status).toBe(204);
    expect(await errorOf(await call(people.admin, "POST", path, {}))).toEqual([404, "token-not-found"]);
  });
});

describe("0000211 team agent tokens: rename (ADR-0215)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("an Admin renames a team token and a board token: 200 with no secret, and both secrets keep working", async () => {
    await h.start();
    const board = h.fresh("rename");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Reader", role: "viewer" });
    const teamToken = await h.issueTeam(people.owner, { name: "Builder", role: "editor" });
    const created = await h.createBoard(teamToken.token);

    for (const [token, scope] of [[canvasToken, "canvas"], [teamToken, "team"]] as const) {
      const response = await call(people.admin, "PATCH", `${TEAM_TOKENS}/${token.id}`, { name: `${token.name} two` });
      expect(response.status).toBe(200);
      const renamed = (await response.json()) as Record<string, unknown>;
      expect(renamed).toMatchObject({ id: token.id, name: `${token.name} two`, scope, status: "active", expiresAt: token.expiresAt });
      expect(renamed).not.toHaveProperty("token");
    }
    const listed = await h.listTokens();
    expect(listed.find((t) => t.id === teamToken.id)).toMatchObject({ name: "Builder two", boards: [{ canvasId: created }] });
    expect(listed.find((t) => t.id === canvasToken.id)?.name).toBe("Reader two");
    expect((await call(teamToken.token, "GET", `/api/v1/canvases/${created}/stickies`)).status).toBe(200);
    expect((await call(canvasToken.token, "GET", `/api/v1/canvases/${board}/stickies`)).status).toBe(200);
  });

  it("refuses Members, agents, a bad name, a malformed id, and a revoked token", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.owner);
    const path = `${TEAM_TOKENS}/${teamToken.id}`;
    expect(await errorOf(await call(people.member, "PATCH", path, { name: "B" }))).toEqual([403, "not-allowed"]);
    expect(await errorOf(await call(teamToken.token, "PATCH", path, { name: "B" }))).toEqual([403, "human-only"]);
    for (const body of [{ name: "" }, { name: "x".repeat(65) }, { name: "a@b.c" }, { name: "B", role: "viewer" }, {}]) {
      expect(await errorOf(await call(people.admin, "PATCH", path, body))).toEqual([400, "invalid-body"]);
    }
    expect(await errorOf(await call(people.admin, "PATCH", `${TEAM_TOKENS}/not-a-uuid`, { name: "B" }))).toEqual([
      400,
      "invalid-token-id",
    ]);
    expect((await call(people.admin, "DELETE", path)).status).toBe(204);
    expect(await errorOf(await call(people.admin, "PATCH", path, { name: "B" }))).toEqual([404, "token-not-found"]);
  });
});

describe("0000183 boards of a team token (ADR-0194)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("security: the token creates a board, its issuer owns it, and the token works there with its role", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    const response = await call(teamToken.token, "POST", CANVASES);
    expect(response.status).toBe(201);
    const body = (await response.json()) as { canvasId: string; name: string; role: string };
    expect(body).toEqual({ canvasId: expect.stringMatching(UUID), name: DEFAULT_CANVAS_NAME, role: "editor" });
    const board = body.canvasId;

    // An empty JSON object also creates a board.
    const withBody = await call(teamToken.token, "POST", CANVASES, {});
    expect(withBody.status).toBe(201);
    const second = ((await withBody.json()) as { canvasId: string }).canvasId;
    expect(second).not.toBe(board);

    const members = await call(people.admin, "GET", `/api/v1/canvases/${board}/members`);
    expect(members.status).toBe(200);
    const access = (await members.json()) as { role: string; members: { subject: string; role: string }[] };
    expect(access.role).toBe("owner");
    expect(access.members).toHaveLength(1);
    expect(access.members[0]).toMatchObject({ subject: people.admin.id, role: "owner" });

    const sticky = await call(teamToken.token, "POST", `/api/v1/canvases/${board}/stickies`, { text: "Order placed", x: 0, y: 0 });
    expect(sticky.status).toBe(201);
    expect(await sticky.json()).toMatchObject({ text: "Order placed", author: `agent:${teamToken.id}` });
    const agent = h.connect(board, teamToken.token);
    await waitForSynced(agent);
    expect(agent.authorizedScope).toBe("read-write");

    const listed = await h.listTokens();
    expect(listed.find((t) => t.id === teamToken.id)?.boards.map((b) => b.canvasId).sort()).toEqual([board, second].sort());
  });

  it("security: the token gets 401 on every board it did not create, through REST, Yjs, and the event stream", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    const other = await h.issueTeam(people.admin, { name: "Other", role: "editor" });
    await h.createBoard(teamToken.token);
    // The issuer's own board, a board of another token, and a board nobody claimed.
    const issuerBoard = h.fresh("issuer");
    await h.claim(issuerBoard, people.admin);
    const otherBoard = await h.createBoard(other.token);
    const unclaimed = h.fresh("unclaimed");

    for (const board of [issuerBoard, otherBoard, unclaimed]) {
      expect(await errorOf(await call(teamToken.token, "GET", `/api/v1/canvases/${board}/stickies`)), board).toEqual([401, "invalid-token"]);
      expect(await errorOf(await call(teamToken.token, "POST", `/api/v1/canvases/${board}/stickies`, { text: "x", x: 0, y: 0 }))).toEqual([
        401,
        "invalid-token",
      ]);
      expect(await refusalReason(h.connect(board, teamToken.token)), board).toBe("invalid-token");
      expect(await h.streamRefusal(board, teamToken.token)).toEqual({ status: 401, body: { error: "invalid-token" } });
    }
    // The token claimed nothing through Yjs.
    expect(await h.server.accessStore.canvasExists(unclaimed)).toBe(false);
  });

  it("security: the token never holds owner rights, not even on its own boards", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    const board = await h.createBoard(teamToken.token);
    const base = `/api/v1/canvases/${board}`;

    expect(await errorOf(await call(teamToken.token, "GET", `${base}/agent-tokens`))).toEqual([403, "human-only"]);
    expect(await errorOf(await call(teamToken.token, "POST", `${base}/agent-tokens`, { name: "Child", role: "editor" }))).toEqual([
      403,
      "human-only",
    ]);
    // 0000228: an editor token invites in new-only mode, as a person editor does (ADR-0232). Withdrawing is the owner's.
    const invite = await call(teamToken.token, "PUT", `${base}/invites/${encodeURIComponent("new@example.com")}`, { role: "editor" });
    expect(invite.status).toBe(200);
    const withdraw = await call(teamToken.token, "DELETE", `${base}/invites/${encodeURIComponent("new@example.com")}`);
    expect(withdraw.status).toBe(403);
    const removal = await call(teamToken.token, "DELETE", `${base}/members/${encodeURIComponent(people.admin.id)}`);
    expect(removal.status).toBe(403);

    const access = await h.server.accessStore.listAccess(board);
    expect(access.invites.map((i) => i.email)).toEqual(["new@example.com"]);
    expect(access.members.map((m) => [m.subject, m.role])).toEqual([[people.admin.id, "owner"]]);
    expect(await h.server.agentTokens.list(board)).toEqual([]);
  });

  it("a viewer team token gets 403 read-only on create, a canvas token 403 team-token-required, and a person 403 team-token-only", async () => {
    await h.start();
    const viewer = await h.issueTeam(people.owner, { name: "Reader", role: "viewer" });
    expect(await errorOf(await call(viewer.token, "POST", CANVASES))).toEqual([403, "read-only"]);
    const board = h.fresh("canvas-token");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Writer", role: "editor" });
    expect(await errorOf(await call(canvasToken.token, "POST", CANVASES))).toEqual([403, "team-token-required"]);
    expect(await errorOf(await call(people.owner, "POST", CANVASES))).toEqual([403, "team-token-only"]);
    expect(await errorOf(await call(`esa_${"a".repeat(43)}`, "POST", CANVASES))).toEqual([401, "invalid-token"]);
    expect((await h.listTokens()).find((t) => t.id === viewer.id)?.boards).toEqual([]);
  });

  it("GET /api/v1/canvases with a team token lists only its boards, and a canvas token gets 403 team-token-required", async () => {
    await h.start();
    const mine = await h.issueTeam(people.admin);
    const theirs = await h.issueTeam(people.admin, { name: "Theirs", role: "editor" });
    const created = [await h.createBoard(mine.token), await h.createBoard(mine.token)];
    await h.createBoard(theirs.token);
    const own = h.fresh("own");
    await h.claim(own, people.admin);

    const response = await call(mine.token, "GET", CANVASES);
    expect(response.status).toBe(200);
    const { canvases } = (await response.json()) as { canvases: Record<string, unknown>[] };
    expect(canvases.map((c) => c.canvasId).sort()).toEqual([...created].sort());
    for (const entry of canvases) {
      expect(entry).toEqual({
        canvasId: expect.stringMatching(UUID),
        name: DEFAULT_CANVAS_NAME,
        role: "editor",
        format: expect.any(String),
        phase: expect.any(String),
        changedAt: expect.any(String),
        preview: [],
        invited: false,
      });
    }

    const board = h.fresh("listed");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Writer", role: "editor" });
    expect(await errorOf(await call(canvasToken.token, "GET", CANVASES))).toEqual([403, "team-token-required"]);
  });

  it(`refuses a board past ${MAX_TEAM_TOKEN_BOARDS} with 409 board-limit`, async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    for (let i = 0; i < MAX_TEAM_TOKEN_BOARDS; i += 1) {
      expect(await h.server.agentTokens.addCanvas(teamToken.id, `filler-${i}`)).toBe(true);
    }
    expect(await errorOf(await call(teamToken.token, "POST", CANVASES))).toEqual([409, "board-limit"]);
  });

  it("refuses a board with 409 canvas-limit when the issuer owns the most boards allowed", async () => {
    await h.start({ accessStore: createMemoryAccessStore({ log: () => {}, maxOwnedCanvases: 1 }) });
    const teamToken = await h.issueTeam(people.admin);
    await h.claim(h.fresh("full"), people.admin);
    expect(await errorOf(await call(teamToken.token, "POST", CANVASES))).toEqual([409, "canvas-limit"]);
    expect((await h.listTokens()).find((t) => t.id === teamToken.id)?.boards).toEqual([]);
  });

  it("security: tokens stay hashed, so no response but the issue response holds a secret", async () => {
    await h.start();
    const issued = await h.issueTeam(people.admin);
    const board = h.fresh("hashed");
    await h.claim(board);
    const canvasToken = await h.issueCanvasToken(board, people.owner, { name: "Reader", role: "viewer" });
    const created = await h.createBoard(issued.token);
    const responses = [
      await call(people.owner, "GET", TEAM_TOKENS),
      await call(people.admin, "GET", TEAM_TOKENS),
      await call(issued.token, "GET", CANVASES),
      await call(issued.token, "POST", `/api/v1/canvases/${created}/stickies`, { text: "a", x: 0, y: 0 }),
      await call(issued.token, "GET", `/api/v1/canvases/${created}/stickies`),
      await call(people.admin, "GET", `/api/v1/canvases/${created}/members`),
      await call(people.owner, "GET", `/api/v1/canvases/${board}/agent-tokens`),
      await call(people.owner, "DELETE", `${TEAM_TOKENS}/${canvasToken.id}`),
      await call(people.owner, "DELETE", `${TEAM_TOKENS}/${issued.id}`),
    ];
    for (const response of responses) {
      expect(response.status).toBeLessThan(300);
      const text = await response.text();
      expect(text).not.toContain(issued.token);
      expect(text).not.toContain(canvasToken.token);
      expect(text).not.toContain("esa_");
    }
  });
});

describe("0000183 removing the issuer of a team token (ADR-0194)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("revokes their team tokens and closes the connections on the token's boards", async () => {
    await h.start();
    const teamToken = await h.issueTeam(people.admin);
    const kept = await h.issueTeam(people.owner, { name: "Kept", role: "editor" });
    const board = await h.createBoard(teamToken.token);
    const provider = h.connect(board, teamToken.token);
    await waitForSynced(provider);
    let providerClosedAt = 0;
    provider.on("close", () => {
      if (!providerClosedAt) providerClosedAt = performance.now();
    });
    const stream = await h.openStream(board, teamToken.token);
    await stream.first;

    const startedAt = performance.now();
    const removed = await call(people.owner, "POST", `/api/v1/team/people/${people.admin.id}/remove`, { inheritor: people.owner.id });
    expect(removed.status).toBe(200);
    const streamClose = await stream.closed;
    await expect.poll(() => providerClosedAt, { timeout: 1000, interval: 10 }).toBeGreaterThan(0);
    expect(streamClose.code).toBe(4401);
    expect(streamClose.at - startedAt).toBeLessThan(1000);

    expect((await h.listTokens()).map((t) => t.id)).toEqual([kept.id]);
    expect(await errorOf(await call(teamToken.token, "GET", `/api/v1/canvases/${board}/stickies`))).toEqual([401, "invalid-token"]);
    expect(await refusalReason(h.connect(board, teamToken.token))).toBe("invalid-token");
    // The board passed to the inheritor.
    const access = await h.server.accessStore.listAccess(board);
    expect(access.members.map((m) => [m.subject, m.role])).toEqual([[people.owner.id, "owner"]]);
  });
});

/**
 * Wraps an access store so a team token's revocation lands between the board claim and the token's
 * board record, the race of ADR-0195. The hook runs once, after the first claim.
 */
function revokeAfterClaim(store: AccessStore, revoke: () => Promise<unknown>): AccessStore {
  let armed = true;
  return {
    ...store,
    async resolveRole(canvasId, user) {
      const role = await store.resolveRole(canvasId, user);
      if (armed && role === "owner") {
        armed = false;
        await revoke();
      }
      return role;
    },
  };
}

describe("0000185 a team token revoked during board creation (ADR-0195)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;

  it("security: the server deletes the claimed board and answers 401 invalid-token, so the issuer holds no empty board", async () => {
    let tokenId = "";
    await h.start({
      accessStore: revokeAfterClaim(createMemoryAccessStore({ log: () => {} }), () => h.server.agentTokens.revokeAny(tokenId)),
    });
    const issued = await h.issueTeam(people.admin);
    tokenId = issued.id;
    expect(await errorOf(await call(issued.token, "POST", CANVASES))).toEqual([401, "invalid-token"]);
    expect(await h.server.accessStore.ownedBoards(people.admin.id)).toBe(0);
    const listed = await call(people.admin, "GET", CANVASES);
    expect(((await listed.json()) as { canvases: unknown[] }).canvases).toEqual([]);
  });

  it("a token that fills up during the claim gets 409 board-limit, and the server deletes that claim too", async () => {
    let tokenId = "";
    const fill = async (): Promise<void> => {
      for (let i = 0; i < MAX_TEAM_TOKEN_BOARDS; i += 1) await h.server.agentTokens.addCanvas(tokenId, `filler-${i}`);
    };
    await h.start({ accessStore: revokeAfterClaim(createMemoryAccessStore({ log: () => {} }), fill) });
    const issued = await h.issueTeam(people.admin);
    tokenId = issued.id;
    expect(await errorOf(await call(issued.token, "POST", CANVASES))).toEqual([409, "board-limit"]);
    expect(await h.server.accessStore.ownedBoards(people.admin.id)).toBe(0);
  });
});

describe("0000185 the team tokens of a board (ADR-0195)", () => {
  const h = teamHarness();
  const { people, call, errorOf } = h;
  const teamTokensOf = (board: string): string => `/api/v1/canvases/${board}/team-tokens`;

  it("lists the active team tokens that work on the board to every member, read-only and without secrets", async () => {
    await h.start();
    const builder = await h.issueTeam(people.admin, { name: "Builder", role: "editor" });
    const other = await h.issueTeam(people.admin, { name: "Other", role: "editor" });
    const board = await h.createBoard(builder.token);
    await h.createBoard(other.token);
    const canvasToken = await h.issueCanvasToken(board, people.admin, { name: "Canvas agent", role: "editor" });

    expect((await call(people.admin, "PUT", `/api/v1/canvases/${board}/invites/${people.member.email}`, { role: "viewer" })).status).toBe(200);
    await h.claim(board, people.member);

    for (const person of [people.admin, people.member]) {
      const response = await call(person, "GET", teamTokensOf(board));
      expect(response.status).toBe(200);
      const text = await response.text();
      expect(text).not.toContain(builder.token);
      expect(JSON.parse(text)).toEqual({
        tokens: [{ id: builder.id, name: "Builder", role: "editor", createdAt: builder.createdAt, expiresAt: builder.expiresAt, status: "active" }],
      });
    }
    expect(await text(await call(people.admin, "GET", teamTokensOf(board)))).not.toContain(canvasToken.id);

    expect((await call(people.owner, "DELETE", `${TEAM_TOKENS}/${builder.id}`)).status).toBe(204);
    const after = await call(people.admin, "GET", teamTokensOf(board));
    expect(await after.json()).toEqual({ tokens: [] });
  });

  it("refuses a non-member with 403 not-member, an agent with 403 human-only, and an unknown board with 404", async () => {
    await h.start();
    const builder = await h.issueTeam(people.admin);
    const board = await h.createBoard(builder.token);
    expect(await errorOf(await call(people.owner, "GET", teamTokensOf(board)))).toEqual([403, "not-member"]);
    expect(await errorOf(await call(builder.token, "GET", teamTokensOf(board)))).toEqual([403, "human-only"]);
    expect(await errorOf(await call(people.admin, "GET", teamTokensOf("no-such-board")))).toEqual([404, "canvas-not-found"]);
    expect(await errorOf(await call(people.admin, "POST", teamTokensOf(board), {}))).toEqual([404, "not-found"]);
  });
});

function text(response: Response): Promise<string> {
  return response.text();
}

describe("0000183 docs for the new routes (ADR-0194)", () => {
  it("openapi.yaml documents every new route and docs/agent-api.md has a row for each", () => {
    const spec = specRoutes();
    const doc = readFileSync(AGENT_API_DOC_PATH, "utf8");
    const routes = [
      "POST /api/v1/canvases",
      "GET /api/v1/canvases",
      "POST /api/v1/canvases/{canvasId}/sticky-batches",
      "GET /api/v1/team/agent-tokens",
      "POST /api/v1/team/agent-tokens",
      "DELETE /api/v1/team/agent-tokens/{tokenId}",
      "GET /api/v1/canvases/{canvasId}/team-tokens",
    ];
    for (const route of routes) {
      const [method = "", path = ""] = route.split(" ");
      expect(spec.get(path), `${route} in openapi.yaml`).toContain(method);
      expect(doc, `${route} in docs/agent-api.md`).toContain(`\`${route}\``);
    }
  });
});

describeWithDatabase("0000183 team agent tokens with PostgreSQL (ADR-0194)", () => {
  const url = testDatabaseUrl as string;
  const h = teamHarness();
  const { people, call, errorOf } = h;

  beforeEach(async () => {
    await resetDatabase(url);
  });

  it("security: the row holds the SHA-256 hash and never the secret, and the token's board survives a restart", async () => {
    await h.start({ databaseUrl: url });
    const issued = await h.issueTeam(people.admin);
    const board = await h.createBoard(issued.token);
    const pool = new pg.Pool({ connectionString: url });
    try {
      const rows = await pool.query("select * from agent_tokens where token_id = $1", [issued.id]);
      expect(rows.rows).toHaveLength(1);
      const row = rows.rows[0] as Record<string, unknown>;
      expect(row.token_hash).toEqual(createHash("sha256").update(issued.token).digest());
      expect(row.scope).toBe("team");
      expect(JSON.stringify(row)).not.toContain(issued.token);
    } finally {
      await pool.end();
    }

    await h.start({ databaseUrl: url });
    expect((await call(issued.token, "POST", `/api/v1/canvases/${board}/stickies`, { text: "a", x: 0, y: 0 })).status).toBe(201);
    const listed = await h.listTokens();
    expect(listed.find((t) => t.id === issued.id)?.boards).toEqual([{ canvasId: board, name: DEFAULT_CANVAS_NAME }]);
    expect((await call(people.owner, "DELETE", `${TEAM_TOKENS}/${issued.id}`)).status).toBe(204);
    expect(await errorOf(await call(issued.token, "GET", `/api/v1/canvases/${board}/stickies`))).toEqual([401, "invalid-token"]);
  });
});

describeWithDatabase("0000185 the board creation race with PostgreSQL (ADR-0195)", () => {
  const url = testDatabaseUrl as string;
  const h = teamHarness();
  const { people, call, errorOf } = h;
  let pool: pg.Pool | undefined;

  beforeEach(async () => {
    await resetDatabase(url);
  });

  afterEach(async () => {
    await pool?.end();
    pool = undefined;
  });

  it("security: a revocation between the claim and the record leaves no board row, member row, or token board row", async () => {
    let tokenId = "";
    // The server migrates the database before it starts, so the store's pool opens first and waits.
    pool = new pg.Pool({ connectionString: url });
    const store = createPostgresAccessStore({ pool, log: () => {} });
    await h.start({ databaseUrl: url, accessStore: revokeAfterClaim(store, () => h.server.agentTokens.revokeAny(tokenId)) });
    const issued = await h.issueTeam(people.admin);
    tokenId = issued.id;
    expect(await errorOf(await call(issued.token, "POST", CANVASES))).toEqual([401, "invalid-token"]);
    const boards = await pool.query("select canvas_id from canvases where owner_subject = $1", [people.admin.id]);
    expect(boards.rows).toEqual([]);
    const members = await pool.query("select canvas_id from canvas_members where subject = $1", [people.admin.id]);
    expect(members.rows).toEqual([]);
    const records = await pool.query("select canvas_id from agent_token_canvases where token_id = $1", [issued.id]);
    expect(records.rows).toEqual([]);
  });
});
