import { once } from "node:events";
import { request as httpRequest, type ClientRequest, type IncomingMessage } from "node:http";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { listStickies } from "@event-storming/board-model";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };

const STICKY = JSON.stringify({ text: "Late sticky", x: 1, y: 2 });
const CHAT = JSON.stringify({ text: "Late message", x: 1, y: 2 });
const PROGRESS = JSON.stringify({
  version: 3,
  stepId: "history",
  start: { phase: "chaotic-exploration", stickies: [] },
  events: [],
  heard: false,
});

/** Each case holds a body open, changes access, and then ends the body (ADR-0149). */
describe("req-001-rest-access-recheck (0000133)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let counter = 0;
  const providers: HocuspocusProvider[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  async function connect(canvasId: string, user: TestUser): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: () => keys.sign(user) });
    providers.push(provider);
    await new Promise<void>((resolve) => provider.on("synced", () => resolve()));
    return provider;
  }

  /** The owner claims a canvas, and the editor joins it. Returns the owner's provider. */
  async function canvasWithEditor(): Promise<{ canvasId: string; client: HocuspocusProvider }> {
    counter += 1;
    const canvasId = `recheck-${counter}`;
    const client = await connect(canvasId, owner);
    await server.accessStore.putInvite(canvasId, editor.email ?? "", "editor", owner.sub);
    await connect(canvasId, editor);
    return { canvasId, client };
  }

  async function ownerCall(method: string, path: string, body?: unknown): Promise<Response> {
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers: { Authorization: `Bearer ${await keys.sign(owner)}`, "Content-Type": "application/json" },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  }

  /** Sends the headers and half of the body, and waits until the server has let the call in. */
  async function holdBody(method: string, path: string, token: string, body: string): Promise<ClientRequest> {
    const request = httpRequest({
      host: "127.0.0.1",
      port: server.port,
      method,
      path,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(body),
      },
    });
    request.write(body.slice(0, 5));
    await new Promise((resolve) => setTimeout(resolve, 200));
    return request;
  }

  async function finish(request: ClientRequest, body: string): Promise<{ status: number; body: unknown }> {
    const answered = once(request, "response") as Promise<[IncomingMessage]>;
    request.end(body.slice(5));
    const [response] = await answered;
    let text = "";
    for await (const chunk of response) text += String(chunk);
    return { status: response.statusCode ?? 0, body: text === "" ? undefined : JSON.parse(text) };
  }

  it("a held body lands when access does not change", async () => {
    const { canvasId, client } = await canvasWithEditor();
    const held = await holdBody("POST", `/api/v1/canvases/${canvasId}/stickies`, await keys.sign(editor), STICKY);
    expect((await finish(held, STICKY)).status).toBe(201);
    await expect.poll(() => listStickies(client.document).length).toBe(1);
  });

  it("AC-1: a removed editor's pending sticky gets forbidden and stores nothing", async () => {
    const { canvasId, client } = await canvasWithEditor();
    const held = await holdBody("POST", `/api/v1/canvases/${canvasId}/stickies`, await keys.sign(editor), STICKY);
    expect((await ownerCall("DELETE", `/api/v1/canvases/${canvasId}/members/${editor.sub}`)).status).toBe(204);
    expect(await finish(held, STICKY)).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(listStickies(client.document)).toEqual([]);
  });

  it("AC-1: an editor made a viewer gets read-only for a pending sticky", async () => {
    const { canvasId, client } = await canvasWithEditor();
    const held = await holdBody("POST", `/api/v1/canvases/${canvasId}/stickies`, await keys.sign(editor), STICKY);
    const demoted = await ownerCall("PUT", `/api/v1/canvases/${canvasId}/invites/${editor.email}`, { role: "viewer" });
    expect(demoted.status).toBe(200);
    expect(await finish(held, STICKY)).toEqual({ status: 403, body: { error: "read-only" } });
    expect(listStickies(client.document)).toEqual([]);
  });

  it("AC-2: a revoked agent token's pending sticky gets invalid-token and stores nothing", async () => {
    const { canvasId, client } = await canvasWithEditor();
    const tokens = `/api/v1/canvases/${canvasId}/agent-tokens`;
    const issued = (await (await ownerCall("POST", tokens, { name: "agent", role: "editor" })).json()) as {
      id: string;
      token: string;
    };
    const held = await holdBody("POST", `/api/v1/canvases/${canvasId}/stickies`, issued.token, STICKY);
    expect((await ownerCall("DELETE", `${tokens}/${issued.id}`)).status).toBe(204);
    expect(await finish(held, STICKY)).toEqual({ status: 401, body: { error: "invalid-token" } });
    expect(listStickies(client.document)).toEqual([]);
  });

  it.each([
    { method: "POST", route: "chat", body: CHAT },
    { method: "PUT", route: "tutorial-progress", body: PROGRESS },
  ])("AC-3: a removed member's pending $route write gets forbidden", async ({ method, route, body }) => {
    const { canvasId } = await canvasWithEditor();
    const held = await holdBody(method, `/api/v1/canvases/${canvasId}/${route}`, await keys.sign(editor), body);
    expect((await ownerCall("DELETE", `/api/v1/canvases/${canvasId}/members/${editor.sub}`)).status).toBe(204);
    expect(await finish(held, body)).toEqual({ status: 403, body: { error: "forbidden" } });
    const chat = (await (await ownerCall("GET", `/api/v1/canvases/${canvasId}/chat`)).json()) as { messages: unknown[] };
    expect(chat.messages).toEqual([]);
  });
});
