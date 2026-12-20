import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true, username: "ed" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };
const EMAILS = [owner, editor, stranger].map((user) => user.email ?? "");

interface PresenceBody {
  actors: { kind: string; id: string; name: string; lastSeenAt: string }[];
}
interface HistoryBody {
  entries: { id: string; action: string; stickyId: string; actor: { kind: string; id: string; name: string } }[];
  next: string | null;
}

async function waitFor(condition: () => boolean | Promise<boolean>, timeoutMs = WAIT_LIMIT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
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

describe("req-004-presence-history-api: presence and history routes (U3)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let counter = 0;
  const providers: HocuspocusProvider[] = [];

  const fresh = (prefix: string) => `${prefix}-${(counter += 1)}`;
  const presencePath = (canvasId: string) => `/api/v1/canvases/${canvasId}/presence`;
  const historyPath = (canvasId: string, query = "") => `/api/v1/canvases/${canvasId}/history${query}`;

  async function call(
    method: string,
    path: string,
    options: { user?: TestUser | null; token?: string; body?: unknown } = {},
  ): Promise<Response> {
    const headers = new Headers();
    const user = options.user === undefined ? owner : options.user;
    const token = options.token ?? (user ? await keys.sign(user) : undefined);
    if (token !== undefined) headers.set("Authorization", `Bearer ${token}`);
    let body: string | undefined;
    if (options.body !== undefined) {
      body = JSON.stringify(options.body);
      headers.set("Content-Type", "application/json");
    }
    return fetch(`http://127.0.0.1:${server.port}${path}`, { method, headers, body });
  }

  /** Claims the canvas for the owner without a Yjs connection, so nobody else is present. */
  async function claim(canvasId: string): Promise<void> {
    await server.accessStore.resolveRole(canvasId, { subject: owner.sub, emailVerified: false });
  }

  async function issue(canvasId: string, role: "editor" | "viewer", name: string) {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, { body: { name, role } });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  async function addMember(canvasId: string, user: TestUser): Promise<void> {
    await server.accessStore.putInvite(canvasId, user.email ?? "", "editor", owner.sub);
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(user) });
    providers.push(provider);
    await waitForSynced(provider);
  }

  async function expectError(response: Response, status: number, error: string): Promise<string> {
    const text = await response.text();
    expect({ status: response.status, body: JSON.parse(text) }).toEqual({ status, body: { error } });
    return text;
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: a new canvas returns an empty history and lists the lone caller as present", async () => {
    const canvasId = fresh("lone");
    await claim(canvasId);
    const { id, token } = await issue(canvasId, "viewer", "Reader");

    const history = await call("GET", historyPath(canvasId), { token });
    expect(history.status).toBe(200);
    expect(await history.json()).toEqual({ entries: [], next: null });

    const presence = await call("GET", presencePath(canvasId), { token });
    expect(presence.status).toBe(200);
    const body = (await presence.json()) as PresenceBody;
    expect(body).toEqual({
      actors: [{ kind: "agent", id, name: "Reader", lastSeenAt: expect.any(String) }],
    });
    expect(Number.isNaN(Date.parse(body.actors[0]?.lastSeenAt ?? ""))).toBe(false);
  });

  it("0000118 REQ-001 AC-1: a call refused with 403 marks no presence (ADR-0134)", async () => {
    const canvasId = fresh("refused");
    await claim(canvasId);
    const { token } = await issue(canvasId, "viewer", "Viewer bot");

    const progress = await call("GET", `/api/v1/canvases/${canvasId}/tutorial-progress`, { token });
    expect(progress.status).toBe(403);
    expect(await progress.json()).toEqual({ error: "forbidden" });
    const write = await call("POST", `/api/v1/canvases/${canvasId}/stickies`, {
      token,
      body: { text: "no", x: 0, y: 0 },
    });
    expect(write.status).toBe(403);
    expect(await write.json()).toEqual({ error: "read-only" });

    const presence = await call("GET", presencePath(canvasId));
    const body = (await presence.json()) as PresenceBody;
    expect(body.actors.map((actor) => actor.kind)).not.toContain("agent");
  });

  it("AC-2: paging walks 120 entries in pages of 50, 50, and 20 with no repeat", async () => {
    const canvasId = fresh("paging");
    await claim(canvasId);
    const { token } = await issue(canvasId, "editor", "Writer");
    // One caller may write 100 times in 10 s, so two agents share the 120 writes (ADR-0151).
    const second = await issue(canvasId, "editor", "Second writer");
    const created: string[] = [];
    for (let index = 0; index < 120; index += 1) {
      const response = await call("POST", `/api/v1/canvases/${canvasId}/stickies`, {
        token: index < 60 ? token : second.token,
        body: { text: `note ${index}`, x: index, y: 0 },
      });
      expect(response.status).toBe(201);
      created.push(((await response.json()) as { id: string }).id);
    }
    // The recorder writes in order, so the newest sticky in the history means all 120 landed.
    const landed = async () => {
      const page = (await (await call("GET", historyPath(canvasId, "?limit=1"), { token })).json()) as HistoryBody;
      return page.entries[0]?.stickyId === created.at(-1);
    };
    expect(await waitFor(landed)).toBe(true);

    const pages: HistoryBody[] = [];
    let before: string | null = null;
    do {
      const query: string = before === null ? "?limit=50" : `?limit=50&before=${before}`;
      const response = await call("GET", historyPath(canvasId, query), { token });
      expect(response.status).toBe(200);
      const page = (await response.json()) as HistoryBody;
      pages.push(page);
      before = page.next;
    } while (before !== null && pages.length < 5);

    expect(pages.map((page) => page.entries.length)).toEqual([50, 50, 20]);
    expect(pages.at(-1)?.next).toBeNull();
    const entries = pages.flatMap((page) => page.entries);
    expect(new Set(entries.map((entry) => entry.id)).size).toBe(120);
    const ids = entries.map((entry) => BigInt(entry.id));
    expect(ids.every((value, index) => index === 0 || value < (ids[index - 1] ?? 0n))).toBe(true);
    expect(entries.map((entry) => entry.stickyId)).toEqual([...created].reverse());
    expect(entries.every((entry) => entry.action === "add")).toBe(true);
    expect(entries.map((entry) => entry.actor.name)).toEqual([
      ...Array<string>(60).fill("Second writer"),
      ...Array<string>(60).fill("Writer"),
    ]);

    const defaulted = (await (await call("GET", historyPath(canvasId), { token })).json()) as HistoryBody;
    expect(defaulted.entries).toHaveLength(50);
    expect(defaulted.next).toBe(pages[0]?.next);

    for (const query of ["?before=abc", "?before=-1", "?limit=0", "?limit=101", "?limit=2.5", "?before=", "?before=12345678901234567890", "?before=9223372036854775808"]) {
      await expectError(await call("GET", historyPath(canvasId, query), { token }), 400, "invalid-query");
    }
  });

  it("AC-3: both routes match the sticky route access checks and never send an email", async () => {
    const canvasId = fresh("access");
    await claim(canvasId);
    await addMember(canvasId, editor);
    const revoked = await issue(canvasId, "editor", "Gone");
    const revoke = await call("DELETE", `/api/v1/canvases/${canvasId}/agent-tokens/${revoked.id}`);
    expect(revoke.status).toBe(204);
    const bodies: string[] = [];

    for (const path of [presencePath(canvasId), historyPath(canvasId)]) {
      const member = await call("GET", path, { user: editor });
      expect(member.status).toBe(200);
      bodies.push(await member.text());

      const sticky = await call("GET", `/api/v1/canvases/${canvasId}/stickies`, { user: null });
      expect(sticky.status).toBe(401);
      bodies.push(await expectError(await call("GET", path, { user: null }), 401, "invalid-token"));
      bodies.push(await expectError(await call("GET", path, { token: revoked.token }), 401, "invalid-token"));
      const stickyStranger = await call("GET", `/api/v1/canvases/${canvasId}/stickies`, { user: stranger });
      const strangerCode = ((await stickyStranger.json()) as { error: string }).error;
      bodies.push(await expectError(await call("GET", path, { user: stranger }), 403, strangerCode));
      bodies.push(
        await expectError(await call("GET", path.replace(canvasId, "no-such-canvas"), { user: editor }), 404, "canvas-not-found"),
      );
    }

    // A member who lost access gets 403 on the next read.
    await server.accessStore.removeMember(canvasId, editor.sub);
    for (const path of [presencePath(canvasId), historyPath(canvasId)]) {
      bodies.push(await expectError(await call("GET", path, { user: editor }), 403, "forbidden"));
    }

    const owned = await call("GET", presencePath(canvasId));
    expect(owned.status).toBe(200);
    bodies.push(await owned.text());
    for (const body of bodies) {
      for (const email of EMAILS) expect(body).not.toContain(email);
    }
  });
});
