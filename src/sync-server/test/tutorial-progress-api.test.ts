// 0000032 REQ-002: the tutorial progress routes (ADR-0045).
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import type { ProgressRecord } from "../src/tutorialProgress";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true, username: "vera" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };

const RECORD: ProgressRecord = {
  version: 3,
  stepId: "history",
  start: { phase: "chaotic-exploration", stickies: [] },
  events: ["history-opened"],
  heard: false,
};

describe("0000032 REQ-002 tutorial progress routes (ADR-0045)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let counter = 0;
  const logs: Record<string, unknown>[] = [];

  const fresh = (prefix: string) => `${prefix}-${(counter += 1)}`;
  const progressPath = (canvasId: string) => `/api/v1/canvases/${canvasId}/tutorial-progress`;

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

  /** Claims the canvas for the owner and adds the viewer as a member. */
  async function canvasWithViewer(prefix: string): Promise<string> {
    const canvasId = fresh(prefix);
    await server.accessStore.resolveRole(canvasId, { subject: owner.sub, emailVerified: false });
    const invite = await call("PUT", `/api/v1/canvases/${canvasId}/invites/${viewer.email}`, { body: { role: "viewer" } });
    expect(invite.status).toBe(200);
    // The invite turns into membership when the viewer opens the canvas.
    await server.accessStore.resolveRole(canvasId, { subject: viewer.sub, email: viewer.email, emailVerified: true });
    return canvasId;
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
      logger: (event) => logs.push(event as Record<string, unknown>),
    });
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: each member reads back only their own record, and no record answers 204", async () => {
    const canvasId = await canvasWithViewer("progress-own");
    const empty = await call("GET", progressPath(canvasId));
    expect(empty.status).toBe(204);
    expect(await empty.text()).toBe("");

    const put = await call("PUT", progressPath(canvasId), { body: RECORD });
    expect(put.status).toBe(204);
    const viewerRecord = { ...RECORD, stepId: "chat", heard: true };
    expect((await call("PUT", progressPath(canvasId), { user: viewer, body: viewerRecord })).status).toBe(204);

    const mine = await call("GET", progressPath(canvasId));
    expect(mine.status).toBe(200);
    expect(await mine.json()).toEqual(RECORD);
    const theirs = await call("GET", progressPath(canvasId), { user: viewer });
    expect(await theirs.json()).toEqual(viewerRecord);

    // A second write replaces the first.
    await call("PUT", progressPath(canvasId), { body: { ...RECORD, stepId: "finish" } });
    expect(await (await call("GET", progressPath(canvasId))).json()).toEqual({ ...RECORD, stepId: "finish" });
  });

  it("AC-2: agents, non-members, bad records, and large bodies get refusals and change nothing", async () => {
    const canvasId = await canvasWithViewer("progress-refuse");
    await call("PUT", progressPath(canvasId), { body: RECORD });

    const issued = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, {
      body: { name: "Helper", role: "editor" },
    });
    const agent = (await issued.json()) as { token: string };
    await expectError(await call("GET", progressPath(canvasId), { token: agent.token }), 403, "forbidden");
    await expectError(await call("PUT", progressPath(canvasId), { token: agent.token, body: RECORD }), 403, "forbidden");

    await expectError(await call("GET", progressPath(canvasId), { user: stranger }), 403, "forbidden");
    await expectError(await call("PUT", progressPath(canvasId), { user: stranger, body: RECORD }), 403, "forbidden");
    await expectError(await call("GET", progressPath(canvasId), { user: null }), 401, "invalid-token");

    await expectError(await call("PUT", progressPath(canvasId), { body: { ...RECORD, version: 2 } }), 400, "invalid-body");
    await expectError(await call("PUT", progressPath(canvasId), { rawBody: "{" }), 400, "invalid-body");
    const large = { ...RECORD, start: { phase: "big-picture", stickies: [{ text: "x".repeat(300 * 1024) }] } };
    await expectError(await call("PUT", progressPath(canvasId), { body: large }), 400, "body-too-large");

    expect(await (await call("GET", progressPath(canvasId))).json()).toEqual(RECORD);
    // The log names the route and the code, never the body.
    expect(JSON.stringify(logs)).not.toContain("x".repeat(64));
  });

  it("AC-2: a missing canvas answers 404", async () => {
    await expectError(await call("GET", progressPath(fresh("progress-none"))), 404, "canvas-not-found");
  });

  it("0000065 REQ-002 AC-1: a NUL in any string or key, or a deep body, gets 400 invalid-body and stores nothing", async () => {
    const canvasId = await canvasWithViewer("progress-nul");
    const bodies = [
      { ...RECORD, start: { phase: "big\u0000picture", stickies: [] } },
      { ...RECORD, stepId: "a\u0000" },
      { ...RECORD, start: { phase: "big-picture", stickies: [{ id: "s\u0000" }] } },
      { ...RECORD, start: { phase: "big-picture", stickies: [{ ["k\u0000"]: 1 }] } },
    ];
    for (const body of bodies) {
      await expectError(await call("PUT", progressPath(canvasId), { body }), 400, "invalid-body");
    }
    expect((await call("GET", progressPath(canvasId))).status).toBe(204);
    // A body nested past the depth limit gets the same refusal, not a stack overflow.
    const deep = JSON.stringify({ ...RECORD, start: { phase: "big-picture", stickies: [] } }).replace(
      '"stickies":[]',
      `"stickies":${"[".repeat(100000)}${"]".repeat(100000)}`,
    );
    await expectError(await call("PUT", progressPath(canvasId), { rawBody: deep }), 400, "invalid-body");
    expect((await call("GET", progressPath(canvasId))).status).toBe(204);
    // A backslash and the letters u0000 are plain text, not a NUL.
    const escaped = { ...RECORD, start: { phase: "big-picture", stickies: [{ text: "\\u0000" }] } };
    expect((await call("PUT", progressPath(canvasId), { body: escaped })).status).toBe(204);
  });

  it("0000084 REQ-001 AC-1: a lone surrogate in any string or key gets 400 invalid-body, and an emoji saves (ADR-0100)", async () => {
    const canvasId = await canvasWithViewer("progress-surrogate");
    const bodies = [
      { ...RECORD, stepId: "a\ud800" },
      { ...RECORD, start: { phase: "big-picture", stickies: [{ id: "s\udc00" }] } },
      { ...RECORD, start: { phase: "big-picture", stickies: [{ ["k\udbff"]: 1 }] } },
      { ...RECORD, start: { phase: "big-picture", stickies: [{ text: "\udc00\ud800" }] } },
    ];
    for (const body of bodies) {
      await expectError(await call("PUT", progressPath(canvasId), { body }), 400, "invalid-body");
    }
    expect((await call("GET", progressPath(canvasId))).status).toBe(204);
    const emoji = { ...RECORD, start: { phase: "big-picture", stickies: [{ id: "\u{1F600}" }] } };
    expect((await call("PUT", progressPath(canvasId), { body: emoji })).status).toBe(204);
  });

  it("0000092 REQ-001 AC-1: a start sticky that is not an object gets 400 invalid-body, and objects save (ADR-0108)", async () => {
    const canvasId = await canvasWithViewer("progress-sticky-shape");
    for (const sticky of [1, "x", null, [], true]) {
      const body = { ...RECORD, start: { phase: "big-picture", stickies: [{ id: "a" }, sticky] } };
      await expectError(await call("PUT", progressPath(canvasId), { body }), 400, "invalid-body");
    }
    expect((await call("GET", progressPath(canvasId))).status).toBe(204);
    const objects = { ...RECORD, start: { phase: "big-picture", stickies: [{ id: "a" }, {}] } };
    expect((await call("PUT", progressPath(canvasId), { body: objects })).status).toBe(204);
  });

  it("0000093 REQ-001 AC-1: the step id and event names count code points, as the spec states (ADR-0109)", async () => {
    const canvasId = await canvasWithViewer("progress-length-unit");
    const emoji = "\u{1F600}";
    for (const body of [
      { ...RECORD, stepId: emoji.repeat(65) },
      { ...RECORD, events: [emoji.repeat(33)] },
    ]) {
      await expectError(await call("PUT", progressPath(canvasId), { body }), 400, "invalid-body");
    }
    expect((await call("GET", progressPath(canvasId))).status).toBe(204);
    const full = { ...RECORD, stepId: emoji.repeat(64), events: [emoji.repeat(32)] };
    expect((await call("PUT", progressPath(canvasId), { body: full })).status).toBe(204);
    const read = await call("GET", progressPath(canvasId));
    expect(await read.json()).toEqual(full);
  });

  it("0000035 REQ-001 AC-1: the 21st write in 10 s gets 429 rate-limited and stores nothing", async () => {
    const canvasId = await canvasWithViewer("progress-limit");
    for (let n = 1; n <= 20; n += 1) {
      const put = await call("PUT", progressPath(canvasId), { body: { ...RECORD, stepId: `step-${n}` } });
      expect(put.status).toBe(204);
    }
    await expectError(await call("PUT", progressPath(canvasId), { body: { ...RECORD, stepId: "step-21" } }), 429, "rate-limited");
    expect(await (await call("GET", progressPath(canvasId))).json()).toEqual({ ...RECORD, stepId: "step-20" });
  });

  it("0000035 REQ-001 AC-2: the limit counts per person and canvas", async () => {
    const canvasA = await canvasWithViewer("progress-limit-a");
    const canvasB = await canvasWithViewer("progress-limit-b");
    for (let n = 1; n <= 20; n += 1) {
      expect((await call("PUT", progressPath(canvasA), { body: RECORD })).status).toBe(204);
    }
    expect((await call("PUT", progressPath(canvasA), { body: RECORD })).status).toBe(429);
    expect((await call("PUT", progressPath(canvasB), { body: RECORD })).status).toBe(204);
    expect((await call("PUT", progressPath(canvasA), { user: viewer, body: RECORD })).status).toBe(204);
    // A refused write still reads back the stored record.
    expect((await call("GET", progressPath(canvasA))).status).toBe(200);
  });
});
