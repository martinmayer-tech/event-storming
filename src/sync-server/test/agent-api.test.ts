import { createHash } from "node:crypto";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies, peopleOf } from "@event-storming/board-model";
import pg from "pg";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };

const SECRET_PATTERN = /^esa_[A-Za-z0-9_-]{43}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

interface IssuedBody {
  id: string;
  name: string;
  role: string;
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  token: string;
}

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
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

function refusalReason(provider: HocuspocusProvider, timeoutMs = PATIENCE_MS): Promise<string> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error("no refusal")), timeoutMs);
    provider.on("authenticationFailed", ({ reason }: { reason: string }) => {
      clearTimeout(timer);
      resolve(reason);
    });
  });
}

interface CallOptions {
  /** An OIDC user to sign a token for. Null sends no token. Defaults to the owner. */
  user?: TestUser | null;
  /** A raw bearer token, such as an agent token secret. */
  token?: string;
  body?: unknown;
  rawBody?: string;
  headers?: Record<string, string>;
}

/** Shared helpers over one running server. */
function harness(getServer: () => SyncServer, getKeys: () => TestKeys) {
  const providers: HocuspocusProvider[] = [];

  async function call(method: string, path: string, options: CallOptions = {}): Promise<Response> {
    const headers = new Headers(options.headers);
    const user = options.user === undefined ? owner : options.user;
    const token = options.token ?? (user ? await getKeys().sign(user) : undefined);
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
    let body: string | undefined = options.rawBody;
    if (options.body !== undefined) body = JSON.stringify(options.body);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(`http://127.0.0.1:${getServer().port}${path}`, { method, headers, body });
  }

  function connect(canvasId: string, token: string | (() => Promise<string>)): HocuspocusProvider {
    const provider = new HocuspocusProvider({ url: getServer().url, name: canvasId, token });
    providers.push(provider);
    return provider;
  }

  /** The owner opens the canvas, which claims it. */
  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = connect(canvasId, () => getKeys().sign(owner));
    await waitForSynced(provider);
    return provider;
  }

  const tokensPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/agent-tokens`;

  /** The owner issues a token through the API and returns the 201 body. */
  async function issue(
    canvasId: string,
    body: Record<string, unknown> = { name: "Summariser", role: "editor" },
  ): Promise<IssuedBody> {
    const response = await call("POST", tokensPath(canvasId), { body });
    expect(response.status).toBe(201);
    return (await response.json()) as IssuedBody;
  }

  function destroyProviders(): void {
    while (providers.length > 0) providers.pop()?.destroy();
  }

  return { call, connect, claim, issue, tokensPath, destroyProviders };
}

describe("req-001-agent-tokens: owner routes and token checks (U4)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  const closedSubjects: Array<[string, string]> = [];
  let counter = 0;
  const h = harness(
    () => server,
    () => keys,
  );
  const { call, connect, claim, issue, tokensPath } = h;

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  async function withEditor(prefix: string): Promise<string> {
    const canvasId = fresh(prefix);
    await claim(canvasId);
    await server.accessStore.putInvite(canvasId, editor.email ?? "", "editor", owner.sub);
    await waitForSynced(connect(canvasId, () => keys.sign(editor)));
    return canvasId;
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
    server.onConnectionsClosed((canvasId, subject) => {
      closedSubjects.push([canvasId, subject]);
    });
  });

  afterEach(() => {
    h.destroyProviders();
  });

  afterAll(async () => {
    await server?.stop();
  });

  describe("req-001-agent-tokens: issue, list, revoke", () => {
    it("AC-1: the owner lists none, issues one with a 7-day expiry (ADR-0197), and lists it with no secret", async () => {
      const canvasId = fresh("issue");
      await claim(canvasId);

      const empty = await call("GET", tokensPath(canvasId));
      expect(empty.status).toBe(200);
      expect(await empty.json()).toEqual([]);

      const created = await issue(canvasId);
      expect(created).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        name: "Summariser",
        role: "editor",
        createdBy: owner.sub,
        createdAt: expect.any(String),
        expiresAt: expect.any(String),
        status: "active",
        token: expect.stringMatching(SECRET_PATTERN),
      });
      expect(Date.parse(created.expiresAt) - Date.parse(created.createdAt)).toBe(7 * DAY_MS);

      const list = await call("GET", tokensPath(canvasId));
      expect(list.status).toBe(200);
      const { token: secret, ...record } = created;
      expect(await list.json()).toEqual([record]);

      expect(logs).toContainEqual({
        event: "agent-token-issued",
        canvasId,
        tokenId: created.id,
        role: "editor",
      });
      expect(JSON.stringify(logs)).not.toContain(secret);
    });

    it("AC-1: expiresInDays sets the expiry", async () => {
      const canvasId = fresh("days");
      await claim(canvasId);
      const created = await issue(canvasId, { name: "Reader", role: "viewer", expiresInDays: 30 });
      expect(created.role).toBe("viewer");
      expect(Date.parse(created.expiresAt) - Date.parse(created.createdAt)).toBe(30 * DAY_MS);
    });

    it("AC-1: the owner revokes a token, which leaves the list, and a second revoke gets token-not-found", async () => {
      const canvasId = fresh("revoke");
      await claim(canvasId);
      const created = await issue(canvasId);

      const revoked = await call("DELETE", `${tokensPath(canvasId)}/${created.id}`);
      expect(revoked.status).toBe(204);
      expect(await (await call("GET", tokensPath(canvasId))).json()).toEqual([]);
      expect(logs).toContainEqual({ event: "agent-token-revoked", canvasId, tokenId: created.id });

      const again = await call("DELETE", `${tokensPath(canvasId)}/${created.id}`);
      expect(again.status).toBe(404);
      expect(await again.json()).toEqual({ error: "token-not-found" });

      const unknown = await call(
        "DELETE",
        `${tokensPath(canvasId)}/00000000-0000-4000-8000-000000000000`,
      );
      expect(unknown.status).toBe(404);
      expect(await unknown.json()).toEqual({ error: "token-not-found" });

      const malformed = await call("DELETE", `${tokensPath(canvasId)}/not-a-uuid`);
      expect(malformed.status).toBe(400);
      expect(await malformed.json()).toEqual({ error: "invalid-body" });
    });

    it("AC-1: a token of another canvas cannot be revoked through this canvas", async () => {
      const canvasA = fresh("own-a");
      const canvasB = fresh("own-b");
      await claim(canvasA);
      await claim(canvasB);
      const created = await issue(canvasA);
      const foreign = await call("DELETE", `${tokensPath(canvasB)}/${created.id}`);
      expect(foreign.status).toBe(404);
      expect(await foreign.json()).toEqual({ error: "token-not-found" });
      expect(await (await call("GET", tokensPath(canvasA))).json()).toHaveLength(1);
    });

    it("0000201 AC-1: the owner rotates a token: 200 with a new secret once, the same id, and the old secret ends", async () => {
      const canvasId = fresh("rotate");
      await claim(canvasId);
      const created = await issue(canvasId);
      // A valid agent token reaches the route and gets human-only. A dead one gets invalid-token.
      expect((await call("GET", tokensPath(canvasId), { token: created.token })).status).toBe(403);
      closedSubjects.length = 0;

      const response = await call("POST", `${tokensPath(canvasId)}/${created.id}/rotate`, { body: { expiresIn: "30d" } });
      expect(response.status).toBe(200);
      const rotated = (await response.json()) as IssuedBody;
      expect(rotated).toMatchObject({ id: created.id, name: "Summariser", role: "editor", status: "active" });
      expect(rotated.token).toMatch(SECRET_PATTERN);
      expect(rotated.token).not.toBe(created.token);
      expect(Date.parse(rotated.expiresAt) - Date.now()).toBeGreaterThan(29 * DAY_MS);
      expect(closedSubjects).toContainEqual([canvasId, `agent:${created.id}`]);

      expect((await call("GET", tokensPath(canvasId), { token: created.token })).status).toBe(401);
      expect((await call("GET", tokensPath(canvasId), { token: rotated.token })).status).toBe(403);
      const { token: secret, ...record } = rotated;
      expect(await (await call("GET", tokensPath(canvasId))).json()).toEqual([record]);
      expect(logs).toContainEqual({ event: "agent-token-renewed", canvasId, tokenId: created.id, expired: false });
      const text = JSON.stringify(logs);
      expect(text).not.toContain(secret);
      expect(text).not.toContain(created.token);
    });

    it("0000201 AC-4: rotate refuses a bad body, a revoked or foreign token, an editor, and an agent", async () => {
      const canvasId = await withEditor("rotate-refuse");
      const other = fresh("rotate-other");
      await claim(other);
      const created = await issue(canvasId);
      const path = `${tokensPath(canvasId)}/${created.id}/rotate`;
      const errorOf = async (response: Response) => [response.status, ((await response.json()) as { error: string }).error];

      expect(await errorOf(await call("POST", path, { body: { expiresInHours: 2 } }))).toEqual([400, "invalid-body"]);
      expect(await errorOf(await call("POST", path, { body: { name: "New" } }))).toEqual([400, "invalid-body"]);
      expect(await errorOf(await call("POST", path, { body: [] }))).toEqual([400, "invalid-body"]);
      expect(await errorOf(await call("POST", path, { rawBody: "{" }))).toEqual([400, "invalid-body"]);
      expect(await errorOf(await call("POST", path, { body: {}, user: editor }))).toEqual([403, "not-owner"]);
      expect(await errorOf(await call("POST", path, { body: {}, token: created.token }))).toEqual([403, "human-only"]);
      expect(await errorOf(await call("POST", `${tokensPath(other)}/${created.id}/rotate`, { body: {} }))).toEqual([
        404,
        "token-not-found",
      ]);
      expect(await errorOf(await call("POST", `${tokensPath(canvasId)}/not-a-uuid/rotate`, { body: {} }))).toEqual([
        400,
        "invalid-body",
      ]);
      expect((await call("GET", path)).status).toBe(404);
      expect((await call("DELETE", `${tokensPath(canvasId)}/${created.id}`)).status).toBe(204);
      expect(await errorOf(await call("POST", path, { body: {} }))).toEqual([404, "token-not-found"]);
    });

    it("0000211 REQ-001 AC-1: the owner renames a token: 200 with no secret, and the secret keeps working", async () => {
      const canvasId = fresh("rename");
      await claim(canvasId);
      const created = await issue(canvasId);
      const response = await call("PATCH", `${tokensPath(canvasId)}/${created.id}`, { body: { name: "Board scribe" } });
      expect(response.status).toBe(200);
      const body = (await response.json()) as Record<string, unknown>;
      const record: Record<string, unknown> = { ...created };
      delete record.token;
      expect(body).toEqual({ ...record, name: "Board scribe" });
      expect(body).not.toHaveProperty("token");
      expect(await (await call("GET", tokensPath(canvasId))).json()).toEqual([{ ...record, name: "Board scribe" }]);
      expect((await call("GET", `/api/v1/canvases/${canvasId}/stickies`, { token: created.token })).status).toBe(200);
    });

    it("0000211 REQ-001 AC-3: rename refuses a bad name or body, an editor, an agent, and a revoked or foreign token", async () => {
      const canvasId = await withEditor("rename-refuse");
      const other = fresh("rename-other");
      await claim(other);
      const created = await issue(canvasId);
      const path = `${tokensPath(canvasId)}/${created.id}`;
      const errorOf = async (response: Response) => [response.status, ((await response.json()) as { error: string }).error];

      for (const body of [{ name: "" }, { name: "a".repeat(65) }, { name: "bot@example.com" }, { name: 7 }, {}, { name: "A", role: "viewer" }, []]) {
        expect(await errorOf(await call("PATCH", path, { body }))).toEqual([400, "invalid-body"]);
      }
      expect(await errorOf(await call("PATCH", path, { rawBody: "{" }))).toEqual([400, "invalid-body"]);
      expect(await errorOf(await call("PATCH", path, { body: { name: "B" }, user: editor }))).toEqual([403, "not-owner"]);
      expect(await errorOf(await call("PATCH", path, { body: { name: "B" }, token: created.token }))).toEqual([403, "human-only"]);
      expect(await errorOf(await call("PATCH", `${tokensPath(other)}/${created.id}`, { body: { name: "B" } }))).toEqual([
        404,
        "token-not-found",
      ]);
      expect(await errorOf(await call("PATCH", `${tokensPath(canvasId)}/not-a-uuid`, { body: { name: "B" } }))).toEqual([
        400,
        "invalid-body",
      ]);
      expect((await call("DELETE", path)).status).toBe(204);
      expect(await errorOf(await call("PATCH", path, { body: { name: "B" } }))).toEqual([404, "token-not-found"]);
    });

    it("0000211 REQ-002 AC-1, AC-2: a rename shows in presence and the people map, and the agent's socket comes back", async () => {
      const canvasId = fresh("rename-live");
      const ownerView = await claim(canvasId);
      const created = await issue(canvasId, { name: "Old bot", role: "editor" });
      const agentView = connect(canvasId, created.token);
      await waitForSynced(agentView);
      expect(await waitFor(() => peopleOf(ownerView.document).get(`agent:${created.id}`) === "Old bot")).toBe(true);
      const presence = async () =>
        ((await (await call("GET", `/api/v1/canvases/${canvasId}/presence`)).json()) as { actors: { id: string; name: string }[] }).actors;
      expect((await presence()).find((actor) => actor.id === created.id)?.name).toBe("Old bot");
      const closedBefore = closedSubjects.length;

      expect((await call("PATCH", `${tokensPath(canvasId)}/${created.id}`, { body: { name: "New bot" } })).status).toBe(200);

      // The socket closed, so the agent may be away until it connects again. It never shows the old name.
      expect((await presence()).find((actor) => actor.id === created.id)?.name).not.toBe("Old bot");
      expect(await waitFor(() => peopleOf(ownerView.document).get(`agent:${created.id}`) === "New bot")).toBe(true);
      expect(closedSubjects.slice(closedBefore)).toContainEqual([canvasId, `agent:${created.id}`]);
      expect(logs).toContainEqual({ event: "agent-token-renamed", canvasId, tokenId: created.id });
      // The agent's provider connects again with the same secret, under the new name.
      const pushes: string[] = [];
      agentView.on("stateless", ({ payload }: { payload: string }) => pushes.push(payload));
      expect(await waitFor(() => pushes.some((payload) => payload.includes('"type":"self"') && payload.includes("New bot")))).toBe(true);
      expect((await presence()).find((actor) => actor.id === created.id)?.name).toBe("New bot");
    });

    it("AC-1: an unknown canvas gets 404 canvas-not-found on all three routes", async () => {
      const canvasId = fresh("nobody");
      const responses = [
        await call("GET", tokensPath(canvasId)),
        await call("POST", tokensPath(canvasId), { body: { name: "A", role: "editor" } }),
        await call("DELETE", `${tokensPath(canvasId)}/00000000-0000-4000-8000-000000000000`),
      ];
      for (const response of responses) {
        expect(response.status).toBe(404);
        expect(await response.json()).toEqual({ error: "canvas-not-found" });
      }
    });

    it("AC-1: no token gets 401 invalid-token", async () => {
      const canvasId = fresh("anon");
      await claim(canvasId);
      const response = await call("GET", tokensPath(canvasId), { user: null });
      expect(response.status).toBe(401);
      expect(await response.json()).toEqual({ error: "invalid-token" });
    });
  });

  describe("req-001-agent-tokens: body checks", () => {
    const badBodies: Array<[string, unknown]> = [
      ["no name", { role: "editor" }],
      ["no role", { name: "A" }],
      ["an empty name", { name: "", role: "editor" }],
      ["a 65-character name", { name: "a".repeat(65), role: "editor" }],
      ["a control character", { name: "a\u0007b", role: "editor" }],
      ["a numeric name", { name: 7, role: "editor" }],
      ["an email name (0000114, ADR-0130)", { name: "alice@example.com", role: "editor" }],
      ["the owner role", { name: "A", role: "owner" }],
      ["zero days", { name: "A", role: "editor", expiresInDays: 0 }],
      ["366 days", { name: "A", role: "editor", expiresInDays: 366 }],
      ["a fraction of a day", { name: "A", role: "editor", expiresInDays: 1.5 }],
      ["days as a string", { name: "A", role: "editor", expiresInDays: "30" }],
      ["days as null", { name: "A", role: "editor", expiresInDays: null }],
      ["an extra field", { name: "A", role: "editor", scope: "all" }],
      ["an array", [{ name: "A", role: "editor" }]],
      ["null", null],
    ];

    it("AC-1: a bad create body gets 400 invalid-body and issues nothing", async () => {
      const canvasId = fresh("bad");
      await claim(canvasId);
      for (const [label, body] of badBodies) {
        const response = await call("POST", tokensPath(canvasId), { rawBody: JSON.stringify(body) });
        expect(response.status, label).toBe(400);
        expect(await response.json(), label).toEqual({ error: "invalid-body" });
      }
      const notJson = await call("POST", tokensPath(canvasId), { rawBody: "{name" });
      expect(notJson.status).toBe(400);
      expect(await notJson.json()).toEqual({ error: "invalid-body" });
      const wrongType = await call("POST", tokensPath(canvasId), {
        rawBody: JSON.stringify({ name: "A", role: "editor" }),
        headers: { "Content-Type": "text/plain" },
      });
      expect(wrongType.status).toBe(400);
      expect(await wrongType.json()).toEqual({ error: "invalid-body" });
      expect(await (await call("GET", tokensPath(canvasId))).json()).toEqual([]);
    });

    it("0000070 REQ-001 AC-2: a name with no visible character gets 400 invalid-body", async () => {
      const canvasId = fresh("blank");
      await claim(canvasId);
      const response = await call("POST", tokensPath(canvasId), { body: { name: "\u200B ", role: "editor" } });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "invalid-body" });
      expect(await (await call("GET", tokensPath(canvasId))).json()).toEqual([]);
    });

    it("AC-1: a body over 4,096 bytes gets 400 body-too-large", async () => {
      const canvasId = fresh("big");
      await claim(canvasId);
      const response = await call("POST", tokensPath(canvasId), {
        rawBody: JSON.stringify({ name: "A", role: "editor", pad: "x".repeat(5000) }),
      });
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: "body-too-large" });
    });
  });

  describe("req-001-agent-tokens: owner only, up to 20", () => {
    it("AC-2: the 21st active token gets 409 token-limit, and a revoked token frees a place", async () => {
      const canvasId = fresh("limit");
      await claim(canvasId);
      const issued: IssuedBody[] = [];
      for (let i = 0; i < 20; i += 1) issued.push(await issue(canvasId, { name: `Agent ${i}`, role: "viewer" }));

      const over = await call("POST", tokensPath(canvasId), { body: { name: "Agent 20", role: "viewer" } });
      expect(over.status).toBe(409);
      expect(await over.json()).toEqual({ error: "token-limit" });
      expect(await (await call("GET", tokensPath(canvasId))).json()).toHaveLength(20);

      expect((await call("DELETE", `${tokensPath(canvasId)}/${issued[0]?.id}`)).status).toBe(204);
      await issue(canvasId, { name: "Agent 21", role: "viewer" });
    });

    it("AC-2: an editor member gets 403 not-owner on all three owner routes", async () => {
      const canvasId = await withEditor("editor");
      const created = await issue(canvasId);
      const responses = [
        await call("GET", tokensPath(canvasId), { user: editor }),
        await call("POST", tokensPath(canvasId), { user: editor, body: { name: "A", role: "editor" } }),
        await call("DELETE", `${tokensPath(canvasId)}/${created.id}`, { user: editor }),
      ];
      for (const response of responses) {
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ error: "not-owner" });
      }
      expect(await (await call("GET", tokensPath(canvasId))).json()).toHaveLength(1);
    });

    it("AC-2: an agent token gets 403 human-only on all three owner routes", async () => {
      const canvasId = fresh("human");
      await claim(canvasId);
      const created = await issue(canvasId);
      const responses = [
        await call("GET", tokensPath(canvasId), { token: created.token }),
        await call("POST", tokensPath(canvasId), {
          token: created.token,
          body: { name: "A", role: "editor" },
        }),
        await call("DELETE", `${tokensPath(canvasId)}/${created.id}`, { token: created.token }),
      ];
      for (const response of responses) {
        expect(response.status).toBe(403);
        expect(await response.json()).toEqual({ error: "human-only" });
      }
      expect(await (await call("GET", tokensPath(canvasId))).json()).toHaveLength(1);
    });

    it("AC-2: an agent token is no member on the sharing routes", async () => {
      const canvasId = fresh("share");
      await claim(canvasId);
      const created = await issue(canvasId);
      const response = await call("GET", `/api/v1/canvases/${canvasId}/members`, {
        token: created.token,
      });
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: "not-member" });
    });

    it("AC-2: an agent token for another canvas, or an unknown one, gets 401 invalid-token", async () => {
      const canvasA = fresh("bind-a");
      const canvasB = fresh("bind-b");
      await claim(canvasA);
      await claim(canvasB);
      const created = await issue(canvasA);
      const unknown = `esa_${"A".repeat(43)}`;
      for (const [label, token, canvasId] of [
        ["foreign", created.token, canvasB],
        ["unknown", unknown, canvasA],
      ] as const) {
        const response = await call("GET", tokensPath(canvasId), { token });
        expect(response.status, label).toBe(401);
        expect(await response.json(), label).toEqual({ error: "invalid-token" });
      }
    });
  });

  describe("req-001-agent-tokens: Yjs sync with an agent token", () => {
    it("AC-3: an editor token joins read-write and its sticky reaches the owner", async () => {
      const canvasId = fresh("yjs-editor");
      const ownerProvider = await claim(canvasId);
      const created = await issue(canvasId);
      const agent = connect(canvasId, created.token);
      await waitForSynced(agent);
      expect(agent.authorizedScope).toBe("read-write");

      const added = addSticky(agent.document, { text: "agent note", x: 1, y: 1 });
      expect(
        await waitFor(() => listStickies(ownerProvider.document).some((s) => s.id === added.id)),
      ).toBe(true);
      expect(logs).toContainEqual(
        expect.objectContaining({
          event: "connected",
          canvasId,
          subject: `agent:${created.id}`,
          role: "editor",
        }),
      );
      expect(JSON.stringify(logs)).not.toContain(created.token);
    });

    it("AC-3: a viewer token joins read-only and the server drops its update", async () => {
      const canvasId = fresh("yjs-viewer");
      const ownerProvider = await claim(canvasId);
      const created = await issue(canvasId, { name: "Reader", role: "viewer" });
      const agent = connect(canvasId, created.token);
      await waitForSynced(agent);
      expect(agent.authorizedScope).toBe("readonly");

      addSticky(agent.document, { text: "viewer note", x: 1, y: 1 });
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(listStickies(ownerProvider.document)).toEqual([]);
      const check = connect(canvasId, () => keys.sign(owner));
      await waitForSynced(check);
      expect(listStickies(check.document)).toEqual([]);
    });

    it("AC-3: a token for another canvas, or an unknown one, is refused with invalid-token", async () => {
      const canvasA = fresh("yjs-a");
      const canvasB = fresh("yjs-b");
      await claim(canvasA);
      await claim(canvasB);
      const created = await issue(canvasA);
      expect(await refusalReason(connect(canvasB, created.token))).toBe("invalid-token");
      expect(await refusalReason(connect(canvasA, `esa_${"B".repeat(43)}`))).toBe("invalid-token");
    });

    it("AC-3: an agent token never claims an unowned canvas", async () => {
      const canvasA = fresh("yjs-home");
      await claim(canvasA);
      const created = await issue(canvasA);
      const unowned = fresh("yjs-unowned");
      expect(await refusalReason(connect(unowned, created.token))).toBe("invalid-token");
      expect(await server.accessStore.canvasExists(unowned)).toBe(false);
    });

    it("AC-3: revocation closes the token's connections within 1 s and the next call gets invalid-token", async () => {
      const canvasId = fresh("yjs-revoke");
      const ownerProvider = await claim(canvasId);
      const revokedToken = await issue(canvasId, { name: "Revoked", role: "editor" });
      const keptToken = await issue(canvasId, { name: "Kept", role: "editor" });
      const revokedAgent = connect(canvasId, revokedToken.token);
      const keptAgent = connect(canvasId, keptToken.token);
      await waitForSynced(revokedAgent);
      await waitForSynced(keptAgent);

      let closedAt = 0;
      revokedAgent.on("close", () => {
        if (!closedAt) closedAt = Date.now();
      });
      let keptClosed = false;
      keptAgent.on("close", () => {
        keptClosed = true;
      });
      let ownerClosed = false;
      ownerProvider.on("close", () => {
        ownerClosed = true;
      });
      const refused = refusalReason(revokedAgent, 4000);

      const startedAt = Date.now();
      const response = await call("DELETE", `${tokensPath(canvasId)}/${revokedToken.id}`);
      expect(response.status).toBe(204);
      expect(await waitFor(() => closedAt > 0, 1000)).toBe(true);
      expect(closedAt - startedAt).toBeLessThan(1000);
      expect(closedSubjects).toContainEqual([canvasId, `agent:${revokedToken.id}`]);
      expect(await refused).toBe("invalid-token");

      const next = await call("GET", tokensPath(canvasId), { token: revokedToken.token });
      expect(next.status).toBe(401);
      expect(await next.json()).toEqual({ error: "invalid-token" });

      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(keptClosed).toBe(false);
      expect(ownerClosed).toBe(false);
      expect(keptAgent.isSynced).toBe(true);
    });
  });
});

const url = testDatabaseUrl ?? "";

describeWithDatabase("req-001-agent-tokens: PostgreSQL store and restart (U4)", () => {
  let server: SyncServer | undefined;
  let keys: TestKeys;
  const h = harness(
    () => server as SyncServer,
    () => keys,
  );

  async function start(): Promise<void> {
    server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
  }

  beforeEach(async () => {
    await resetDatabase(url);
    keys ??= await createTestKeys();
    await start();
  });

  afterEach(async () => {
    h.destroyProviders();
    await server?.stop();
    server = undefined;
  });

  it("AC-1: the agent_tokens row holds the SHA-256 hash and never the secret", async () => {
    const canvasId = "pg-agent-hash";
    await h.claim(canvasId);
    const created = await h.issue(canvasId);
    const pool = new pg.Pool({ connectionString: url });
    try {
      const rows = await pool.query("select * from agent_tokens");
      expect(rows.rows).toHaveLength(1);
      const row = rows.rows[0] as Record<string, unknown>;
      expect(row.token_hash).toEqual(createHash("sha256").update(created.token).digest());
      expect(JSON.stringify(row)).not.toContain(created.token);
    } finally {
      await pool.end();
    }
    const list = await h.call("GET", h.tokensPath(canvasId));
    const listed = (await list.json()) as Array<Record<string, unknown>>;
    expect(listed).toHaveLength(1);
    expect(listed[0]).toEqual({ ...created, token: undefined });
    expect(listed[0]).not.toHaveProperty("token");
  });

  it("AC-3: a revoked token stays refused after a restart, and an unrevoked one still works", async () => {
    const canvasId = "pg-agent-restart";
    await h.claim(canvasId);
    const revoked = await h.issue(canvasId, { name: "Revoked", role: "editor" });
    const kept = await h.issue(canvasId, { name: "Kept", role: "viewer" });
    expect((await h.call("DELETE", `${h.tokensPath(canvasId)}/${revoked.id}`)).status).toBe(204);

    h.destroyProviders();
    await server?.stop();
    await start();

    const refusedCall = await h.call("GET", h.tokensPath(canvasId), { token: revoked.token });
    expect(refusedCall.status).toBe(401);
    expect(await refusedCall.json()).toEqual({ error: "invalid-token" });
    expect(await refusalReason(h.connect(canvasId, revoked.token))).toBe("invalid-token");

    // A valid agent token passes the token check and meets the human-only rule.
    const keptCall = await h.call("GET", h.tokensPath(canvasId), { token: kept.token });
    expect(keptCall.status).toBe(403);
    expect(await keptCall.json()).toEqual({ error: "human-only" });
    const agent = h.connect(canvasId, kept.token);
    await waitForSynced(agent);
    expect(agent.authorizedScope).toBe("readonly");

    const list = await h.call("GET", h.tokensPath(canvasId));
    expect(((await list.json()) as Array<{ id: string }>).map((t) => t.id)).toEqual([kept.id]);
  });
});
