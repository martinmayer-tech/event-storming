import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { describeWithDatabase, PATIENCE_MS, resetDatabase, testDatabaseUrl } from "./pg";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true };
const stranger: TestUser = {
  sub: "stranger-sub",
  email: "stranger@example.com",
  emailVerified: true,
};

async function waitFor(condition: () => boolean, timeoutMs = PATIENCE_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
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
  user?: TestUser | null;
  token?: string;
  body?: unknown;
  rawBody?: string;
  origin?: string;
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
    if (options.origin) headers.set("Origin", options.origin);
    let body: string | undefined = options.rawBody;
    if (options.body !== undefined) body = JSON.stringify(options.body);
    if (body !== undefined && !headers.has("Content-Type")) {
      headers.set("Content-Type", "application/json");
    }
    return fetch(`http://127.0.0.1:${getServer().port}${path}`, { method, headers, body });
  }

  function connect(canvasId: string, user: TestUser): HocuspocusProvider {
    const provider = new HocuspocusProvider({
      url: getServer().url,
      name: canvasId,
      token: () => getKeys().sign(user),
    });
    providers.push(provider);
    return provider;
  }

  /** The owner opens the canvas, which claims it. */
  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = connect(canvasId, owner);
    await waitForSynced(provider);
    return provider;
  }

  function destroyProviders(): void {
    while (providers.length > 0) providers.pop()?.destroy();
  }

  return { call, connect, claim, destroyProviders };
}

describe("req-004-sharing: REST API", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  let counter = 0;
  const h = harness(
    () => server,
    () => keys,
  );
  const { call, connect, claim } = h;

  function fresh(prefix: string): string {
    counter += 1;
    return `${prefix}-${counter}`;
  }

  const base = (canvasId: string) => `/api/v1/canvases/${canvasId}`;
  const invitePath = (canvasId: string, email: string) =>
    `${base(canvasId)}/invites/${encodeURIComponent(email)}`;
  const memberPath = (canvasId: string, subject: string) =>
    `${base(canvasId)}/members/${encodeURIComponent(subject)}`;

  /** The owner claims the canvas and the editor joins it through an invite. */
  async function withEditor(prefix: string): Promise<{ canvasId: string; member: HocuspocusProvider }> {
    const canvasId = fresh(prefix);
    await claim(canvasId);
    expect((await call("PUT", invitePath(canvasId, editor.email ?? ""), { body: { role: "editor" } })).status).toBe(200);
    const member = connect(canvasId, editor);
    await waitForSynced(member);
    return { canvasId, member };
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
    h.destroyProviders();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: an invite turns into membership when the invitee opens the canvas", async () => {
    const canvasId = fresh("invite");
    await claim(canvasId);

    const put = await call("PUT", invitePath(canvasId, "Editor@Example.com"), {
      body: { role: "editor" },
    });
    expect(put.status).toBe(200);
    const invited = (await put.json()) as Record<string, unknown>;
    expect(invited).toEqual({
      kind: "invite",
      email: "editor@example.com",
      role: "editor",
      invitedAt: expect.any(String),
      // 0000228: the answer says what the email delivery did (ADR-0232).
      delivery: expect.objectContaining({ mail: expect.any(String) }),
    });
    expect(Number.isNaN(Date.parse(String(invited.invitedAt)))).toBe(false);

    const pending = await call("GET", `${base(canvasId)}/members`);
    expect(pending.status).toBe(200);
    expect(await pending.json()).toEqual({
      canvasId,
      role: "owner",
      members: [{ subject: owner.sub, email: owner.email, role: "owner", team: null }],
      invites: [{ email: "editor@example.com", role: "editor", invitedAt: invited.invitedAt }],
    });

    const member = connect(canvasId, editor);
    await waitForSynced(member);
    expect(member.authorizedScope).toBe("read-write");

    const after = await call("GET", `${base(canvasId)}/members`, { user: editor });
    expect(after.status).toBe(200);
    expect(await after.json()).toEqual({
      canvasId,
      role: "editor",
      members: [
        { subject: owner.sub, email: owner.email, role: "owner", team: null },
        { subject: editor.sub, email: editor.email, role: "editor", team: null },
      ],
      invites: [],
    });
    expect(logs).toContainEqual({ event: "invite-added", canvasId, actor: owner.sub });
  });

  it("AC-2: removal closes the editor's connection within 1 s and the reconnect gets forbidden", async () => {
    const { canvasId, member } = await withEditor("remove");
    const refused = refusalReason(member, 4000);
    let closedAt = 0;
    member.on("close", () => {
      if (!closedAt) closedAt = Date.now();
    });

    const startedAt = Date.now();
    const removed = await call("DELETE", memberPath(canvasId, editor.sub));
    expect(removed.status).toBe(204);
    expect(await removed.text()).toBe("");

    expect(await waitFor(() => closedAt > 0, 1000)).toBe(true);
    expect(closedAt - startedAt).toBeLessThan(1000);
    expect(await refused).toBe("forbidden");
    expect(logs).toContainEqual({ event: "member-removed", canvasId, actor: owner.sub });

    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as {
      members: unknown[];
    };
    // The server has no team directory, so the team state reads null (ADR-0232).
    expect(list.members).toEqual([{ subject: owner.sub, email: owner.email, role: "owner", team: null }]);
  });

  it("0000068 REQ-001 AC-2: a re-invite with the same role answers 200 and closes nothing", async () => {
    const { canvasId, member } = await withEditor("same-role");
    let closed = false;
    member.on("close", () => {
      closed = true;
    });

    const put = await call("PUT", invitePath(canvasId, "EDITOR@example.com"), {
      body: { role: "editor" },
    });
    expect(put.status).toBe(200);
    expect(await put.json()).toEqual({ kind: "member", subject: editor.sub, email: editor.email, role: "editor" });
    expect(await waitFor(() => closed, 500)).toBe(false);
    expect(logs).not.toContainEqual(expect.objectContaining({ event: "role-changed", canvasId }));
  });

  it("0000069 REQ-001 AC-1: an invite to the caller's own verified email answers 409 is-owner", async () => {
    const canvasId = fresh("self-invite");
    // The owner claims before verifying, so the member row holds no email.
    await server.accessStore.resolveRole(canvasId, {
      subject: owner.sub,
      email: owner.email,
      emailVerified: false,
    });

    const put = await call("PUT", invitePath(canvasId, "OWNER@example.com"), {
      body: { role: "viewer" },
    });
    expect(put.status).toBe(409);
    expect(await put.json()).toEqual({ error: "is-owner" });
    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as {
      invites: unknown[];
    };
    expect(list.invites).toEqual([]);
  });

  it("a role change closes the member's connection, which reconnects read-only", async () => {
    const { canvasId, member } = await withEditor("role");
    let closed = false;
    member.on("close", () => {
      closed = true;
    });

    const put = await call("PUT", invitePath(canvasId, "EDITOR@example.com"), {
      body: { role: "viewer" },
    });
    expect(put.status).toBe(200);
    expect(await put.json()).toEqual({
      kind: "member",
      subject: editor.sub,
      email: editor.email,
      role: "viewer",
    });
    expect(await waitFor(() => closed, 1000)).toBe(true);
    expect(await waitFor(() => member.isSynced && member.authorizedScope === "readonly", 3000)).toBe(
      true,
    );
    expect(logs).toContainEqual({ event: "role-changed", canvasId, actor: owner.sub });
  });

  it("AC-3: refuses a missing token with 401, role admin with 400 and an unknown canvas with 404", async () => {
    const { canvasId } = await withEditor("refuse");

    const noToken = await call("PUT", invitePath(canvasId, "x@example.com"), {
      user: null,
      body: { role: "editor" },
    });
    expect(noToken.status).toBe(401);
    expect(await noToken.json()).toEqual({ error: "invalid-token" });

    const admin = await call("PUT", invitePath(canvasId, "x@example.com"), {
      body: { role: "admin" },
    });
    expect(admin.status).toBe(400);
    expect(await admin.json()).toEqual({ error: expect.any(String) });

    const unknown = await call("GET", `${base("no-such-canvas")}/members`);
    expect(unknown.status).toBe(404);
    expect(await unknown.json()).toEqual({ error: "canvas-not-found" });

    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as {
      invites: unknown[];
    };
    expect(list.invites).toEqual([]);
  });

  it("answers 401 without a token on every route, and for forged or expired tokens", async () => {
    const canvasId = fresh("no-token");
    await claim(canvasId);
    const routes: [string, string][] = [
      ["GET", `${base(canvasId)}/members`],
      ["PUT", invitePath(canvasId, "x@example.com")],
      ["DELETE", invitePath(canvasId, "x@example.com")],
      ["DELETE", memberPath(canvasId, editor.sub)],
    ];
    for (const [method, path] of routes) {
      const body = method === "PUT" ? { role: "editor" } : undefined;
      const response = await call(method, path, { user: null, body });
      expect(response.status, `${method} ${path}`).toBe(401);
    }
    const forged = await keys.signForged(owner);
    const expired = await keys.sign(owner, { expiresIn: -120 });
    for (const token of [forged, expired, "not.a.jwt"]) {
      expect((await call("GET", `${base(canvasId)}/members`, { token })).status).toBe(401);
    }
    const basic = await call("GET", `${base(canvasId)}/members`, {
      user: null,
      headers: { Authorization: "Basic dXNlcjpwYXNz" },
    });
    expect(basic.status).toBe(401);
    expect(JSON.stringify(logs)).not.toContain(forged);
  });

  it("answers 403 to a signed-in non-member, even on GET", async () => {
    const canvasId = fresh("outsider");
    await claim(canvasId);
    const response = await call("GET", `${base(canvasId)}/members`, { user: stranger });
    expect(response.status).toBe(403);
    expect(await response.json()).toEqual({ error: "not-member" });
  });

  it("0000154 REQ-001 AC-1: an editor invites a new email as editor or viewer", async () => {
    const { canvasId } = await withEditor("editor-invites");
    const put = await call("PUT", invitePath(canvasId, "New@Example.com"), {
      user: editor,
      body: { role: "viewer" },
    });
    expect(put.status).toBe(200);
    expect(await put.json()).toMatchObject({ kind: "invite", email: "new@example.com", role: "viewer" });
    expect(logs).toContainEqual({ event: "invite-added", canvasId, actor: editor.sub });
    const list = (await (await call("GET", `${base(canvasId)}/members`, { user: editor })).json()) as {
      invites: { email: string; role: string }[];
    };
    expect(list.invites.map(({ email, role }) => ({ email, role }))).toEqual([
      { email: "new@example.com", role: "viewer" },
    ]);
  });

  it("0000154 REQ-001 AC-2: an editor's invite changes no member and no invite", async () => {
    const { canvasId } = await withEditor("editor-no-change");
    expect((await call("PUT", invitePath(canvasId, "pending@example.com"), { body: { role: "viewer" } })).status).toBe(200);
    for (const email of ["Editor@Example.com", "pending@example.com"]) {
      const put = await call("PUT", invitePath(canvasId, email), { user: editor, body: { role: "viewer" } });
      expect(put.status, email).toBe(409);
      expect(await put.json()).toEqual({ error: "already-shared" });
    }
    const ownerEmail = await call("PUT", invitePath(canvasId, owner.email ?? ""), {
      user: editor,
      body: { role: "viewer" },
    });
    expect(ownerEmail.status).toBe(409);
    expect(await ownerEmail.json()).toEqual({ error: "is-owner" });
    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as {
      members: { subject: string; role: string }[];
      invites: { email: string; role: string }[];
    };
    expect(list.members.find((m) => m.subject === editor.sub)?.role).toBe("editor");
    expect(list.invites.map(({ email, role }) => ({ email, role }))).toEqual([
      { email: "pending@example.com", role: "viewer" },
    ]);
  });

  it("0000154 REQ-001 AC-3: a viewer invites nobody, and only the owner withdraws or removes", async () => {
    const { canvasId } = await withEditor("viewer-invites");
    expect((await call("PUT", invitePath(canvasId, viewer.email ?? ""), { body: { role: "viewer" } })).status).toBe(200);
    await waitForSynced(connect(canvasId, viewer));
    const byViewer = await call("PUT", invitePath(canvasId, "x@example.com"), {
      user: viewer,
      body: { role: "viewer" },
    });
    expect(byViewer.status).toBe(403);
    expect(await byViewer.json()).toEqual({ error: "not-editor" });
    const withdraw = await call("DELETE", invitePath(canvasId, "x@example.com"), { user: editor });
    expect(await withdraw.json()).toEqual({ error: "not-owner" });
    const remove = await call("DELETE", memberPath(canvasId, viewer.sub), { user: editor });
    expect(remove.status).toBe(403);
    expect(await remove.json()).toEqual({ error: "not-owner" });
  });

  it("answers 403 to an editor's DELETE calls", async () => {
    const { canvasId } = await withEditor("editor-delete");
    expect((await call("DELETE", memberPath(canvasId, owner.sub), { user: editor })).status).toBe(403);
    expect(
      (await call("DELETE", invitePath(canvasId, "x@example.com"), { user: editor })).status,
    ).toBe(403);
  });

  it("answers 409 for the owner's own email and for removal of the owner", async () => {
    const canvasId = fresh("owner-conflict");
    await claim(canvasId);
    const own = await call("PUT", invitePath(canvasId, "OWNER@example.com"), {
      body: { role: "viewer" },
    });
    expect(own.status).toBe(409);
    expect(await own.json()).toEqual({ error: "is-owner" });
    const self = await call("DELETE", memberPath(canvasId, owner.sub));
    expect(self.status).toBe(409);
    expect(await self.json()).toEqual({ error: "is-owner" });
  });

  it("withdraws an invite, then answers 404 for it and for an unknown member", async () => {
    const canvasId = fresh("withdraw");
    await claim(canvasId);
    await call("PUT", invitePath(canvasId, "later@example.com"), { body: { role: "viewer" } });
    const withdrawn = await call("DELETE", invitePath(canvasId, "Later@Example.com"));
    expect(withdrawn.status).toBe(204);
    expect(logs).toContainEqual({ event: "invite-removed", canvasId, actor: owner.sub });

    const again = await call("DELETE", invitePath(canvasId, "later@example.com"));
    expect(again.status).toBe(404);
    expect(await again.json()).toEqual({ error: "invite-not-found" });
    const nobody = await call("DELETE", memberPath(canvasId, "nobody"));
    expect(nobody.status).toBe(404);
    expect(await nobody.json()).toEqual({ error: "member-not-found" });

    const unknownCanvas = await call("PUT", invitePath("no-such-canvas-2", "a@example.com"), {
      body: { role: "editor" },
    });
    expect(unknownCanvas.status).toBe(404);
  });

  it("answers 400 for bad path parameters and bad bodies and changes nothing", async () => {
    const canvasId = fresh("bad-input");
    await claim(canvasId);
    const cases: [string, string, CallOptions][] = [
      ["GET", `${base("Bad_Id")}/members`, {}],
      ["GET", `${base("a".repeat(65))}/members`, {}],
      ["GET", `${base("%E0%A4%A")}/members`, {}],
      ["PUT", invitePath(canvasId, "no-at-sign"), { body: { role: "editor" } }],
      ["PUT", invitePath(canvasId, "a@b@example.com"), { body: { role: "editor" } }],
      ["PUT", invitePath(canvasId, `${"a".repeat(250)}@example.com`), { body: { role: "editor" } }],
      ["PUT", invitePath(canvasId, "x@example.com"), { rawBody: "{not json" }],
      ["PUT", invitePath(canvasId, "x@example.com"), {}],
      ["PUT", invitePath(canvasId, "x@example.com"), { body: ["editor"] }],
      ["PUT", invitePath(canvasId, "x@example.com"), { body: { role: "owner" } }],
      ["PUT", invitePath(canvasId, "x@example.com"), { body: { role: "editor", extra: 1 } }],
      [
        "PUT",
        invitePath(canvasId, "x@example.com"),
        { rawBody: '{"role":"editor"}', headers: { "Content-Type": "text/plain" } },
      ],
      ["DELETE", memberPath(canvasId, "s".repeat(256)), {}],
    ];
    for (const [method, path, options] of cases) {
      const response = await call(method, path, options);
      expect(response.status, `${method} ${path.slice(0, 80)}`).toBe(400);
      expect(await response.json()).toEqual({ error: expect.any(String) });
    }
    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as {
      invites: unknown[];
    };
    expect(list.invites).toEqual([]);
  });

  it("0000083 REQ-001 AC-1: an email over 254 characters once lower-cased gets invalid-email (ADR-0099)", async () => {
    const canvasId = fresh("lower-email");
    await claim(canvasId);
    const email = `${"\u0130".repeat(10)}@${"b".repeat(243)}`;
    expect(email.length).toBe(254);
    expect(email.toLowerCase().length).toBe(264);
    const response = await call("PUT", invitePath(canvasId, email), { body: { role: "editor" } });
    expect({ status: response.status, body: await response.json() }).toEqual({
      status: 400,
      body: { error: "invalid-email" },
    });
    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as { invites: unknown[] };
    expect(list.invites).toEqual([]);
  });

  it("0000108 REQ-001 AC-1: email and subject limits count code points (ADR-0124)", async () => {
    const canvasId = fresh("code-points");
    await claim(canvasId);
    const emoji = "\u{1F600}";
    const email = `${emoji.repeat(129)}@ex.io`;
    expect([Array.from(email).length, email.length]).toEqual([135, 264]);
    const invite = await call("PUT", invitePath(canvasId, email), { body: { role: "editor" } });
    expect(invite.status).toBe(200);
    const member = await call("DELETE", memberPath(canvasId, emoji.repeat(200)));
    expect({ status: member.status, body: await member.json() }).toEqual({
      status: 404,
      body: { error: "member-not-found" },
    });
    const over = await call("DELETE", memberPath(canvasId, emoji.repeat(256)));
    expect({ status: over.status, body: await over.json() }).toEqual({
      status: 400,
      body: { error: "invalid-subject" },
    });
  });

  it("answers 400 to a body over 4096 bytes", async () => {
    const canvasId = fresh("big-body");
    await claim(canvasId);
    const rawBody = JSON.stringify({ role: "editor", pad: "x".repeat(5000) });
    const response = await call("PUT", invitePath(canvasId, "x@example.com"), { rawBody });
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "body-too-large" });

    const chunked = await fetch(`http://127.0.0.1:${server.port}${invitePath(canvasId, "x@example.com")}`, {
      method: "PUT",
      headers: {
        Authorization: `Bearer ${await keys.sign(owner)}`,
        "Content-Type": "application/json",
      },
      body: new ReadableStream({
        start(controller) {
          controller.enqueue(new TextEncoder().encode(rawBody));
          controller.close();
        },
      }),
      duplex: "half",
    } as RequestInit);
    expect(chunked.status).toBe(400);
    const list = (await (await call("GET", `${base(canvasId)}/members`)).json()) as {
      invites: unknown[];
    };
    expect(list.invites).toEqual([]);
  });

  it("answers unknown /api paths with 404 JSON and leaves /health alone", async () => {
    for (const path of ["/api", "/api/v2/x", `${base("demo")}/other`, `${base("demo")}/members/x/y`]) {
      const response = await call("GET", path);
      expect(response.status, path).toBe(404);
      expect(await response.json()).toEqual({ error: "not-found" });
    }
    const health = await fetch(`http://127.0.0.1:${server.port}/health`);
    expect(await health.json()).toEqual({ status: "ok" });
  });

  it("never logs a token or an email address", async () => {
    const canvasId = fresh("quiet");
    await claim(canvasId);
    await call("PUT", invitePath(canvasId, "secret.person@example.com"), { body: { role: "editor" } });
    await call("DELETE", invitePath(canvasId, "secret.person@example.com"));
    const text = JSON.stringify(logs);
    expect(text).not.toContain("secret.person");
    expect(text).not.toContain("@example.com");
  });

  describe("req-006-origin-allowlist: CORS", () => {
    it("AC-1: a listed origin gets Access-Control-Allow-Origin and Vary: Origin", async () => {
      const canvasId = fresh("cors");
      await claim(canvasId);
      const response = await call("GET", `${base(canvasId)}/members`, { origin: TEST_ORIGIN });
      expect(response.status).toBe(200);
      expect(response.headers.get("access-control-allow-origin")).toBe(TEST_ORIGIN);
      expect(response.headers.get("vary")).toBe("Origin");

      const refused = await call("GET", `${base(canvasId)}/members`, {
        origin: TEST_ORIGIN,
        user: null,
      });
      expect(refused.status).toBe(401);
      expect(refused.headers.get("access-control-allow-origin")).toBe(TEST_ORIGIN);
    });

    it("AC-1: answers a preflight from a listed origin with 204", async () => {
      const response = await fetch(
        `http://127.0.0.1:${server.port}${invitePath("demo", "x@example.com")}`,
        {
          method: "OPTIONS",
          headers: {
            Origin: TEST_ORIGIN,
            "Access-Control-Request-Method": "PUT",
            "Access-Control-Request-Headers": "authorization, content-type",
          },
        },
      );
      expect(response.status).toBe(204);
      expect(response.headers.get("access-control-allow-origin")).toBe(TEST_ORIGIN);
      expect(response.headers.get("access-control-allow-methods")).toBe(
        "GET, POST, PUT, PATCH, DELETE",
      );
      expect(response.headers.get("access-control-allow-headers")).toBe(
        "Authorization, Content-Type",
      );
      expect(response.headers.get("access-control-max-age")).toBe("600");
      expect(response.headers.get("vary")).toBe("Origin");
    });

    it("AC-2: an unlisted origin gets 403 with no CORS headers, before the token check", async () => {
      const canvasId = fresh("evil");
      await claim(canvasId);
      const before = logs.length;
      for (const method of ["GET", "OPTIONS"]) {
        const response = await call(method, `${base(canvasId)}/members`, {
          origin: "http://evil.example",
          user: null,
        });
        expect(response.status, method).toBe(403);
        expect(await response.json()).toEqual({ error: "origin" });
        expect(response.headers.get("access-control-allow-origin")).toBeNull();
        expect(response.headers.get("access-control-allow-methods")).toBeNull();
      }
      const lines = logs.slice(before).filter((e) => e.event === "rejected");
      expect(lines).toHaveLength(2);
      expect(lines.every((e) => e.reason === "origin")).toBe(true);
      expect(JSON.stringify(lines)).not.toContain("evil.example");
    });
  });
});

const url = testDatabaseUrl ?? "";

describeWithDatabase("req-004-sharing: REST API on PostgreSQL", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const h = harness(
    () => server,
    () => keys,
  );

  beforeEach(async () => {
    await resetDatabase(url);
    keys ??= await createTestKeys();
    server = await createSyncServer({
      port: 0,
      databaseUrl: url,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
  });

  afterEach(async () => {
    h.destroyProviders();
    await server?.stop();
  });

  it("AC-1 and AC-2: invite, accept, list, and remove through the PostgreSQL store", async () => {
    const canvasId = "pg-sharing";
    await h.claim(canvasId);
    const put = await h.call("PUT", `/api/v1/canvases/${canvasId}/invites/editor%40example.com`, {
      body: { role: "editor" },
    });
    expect(put.status).toBe(200);
    expect(((await put.json()) as { kind: string }).kind).toBe("invite");

    const member = h.connect(canvasId, editor);
    await waitForSynced(member);
    const list = await h.call("GET", `/api/v1/canvases/${canvasId}/members`, { user: editor });
    expect(await list.json()).toEqual({
      canvasId,
      role: "editor",
      // 0000228: without a team directory the server knows no team state (ADR-0231).
      members: [
        { subject: owner.sub, email: owner.email, role: "owner", team: null },
        { subject: editor.sub, email: editor.email, role: "editor", team: null },
      ],
      invites: [],
    });

    const refused = refusalReason(member, 4000);
    const removed = await h.call("DELETE", `/api/v1/canvases/${canvasId}/members/${editor.sub}`);
    expect(removed.status).toBe(204);
    expect(await refused).toBe("forbidden");
    expect((await h.call("GET", "/api/v1/canvases/pg-unknown/members")).status).toBe(404);
  });
});
