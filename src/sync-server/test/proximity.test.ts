// 0000207 row 1: proximity tickets, settings, and removal on lost access (ADR-0213).
import { createServer, type IncomingMessage, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import {
  createProximityClient,
  parseProximityConfig,
  ProximityConfigError,
  spaceOf,
  type ProximityConfig,
} from "../src/proximity";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true, username: "eddie" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };
const SECRET = "sentinel-proximity-secret-0000207";

interface Call {
  method: string;
  path: string;
  authorization: string | undefined;
  body: string;
}

/** A fake proximity service and token endpoint on one port. */
async function startFake() {
  const calls: Call[] = [];
  let tokenRequests = 0;
  let ticketStatus = 201;
  let removalFailures = 0;
  const server: Server = createServer((request: IncomingMessage, response) => {
    let body = "";
    request.on("data", (chunk: Buffer) => (body += chunk.toString()));
    request.on("end", () => {
      const path = request.url ?? "";
      if (path === "/token") {
        tokenRequests += 1;
        const ok = body.includes(`client_secret=${SECRET}`) && body.includes("grant_type=client_credentials");
        response.writeHead(ok ? 200 : 401, { "Content-Type": "application/json" });
        response.end(JSON.stringify(ok ? { access_token: `backend-${tokenRequests}`, expires_in: 300 } : {}));
        return;
      }
      calls.push({ method: request.method ?? "", path, authorization: request.headers.authorization, body });
      if (request.method === "POST" && path.endsWith("/tickets")) {
        response.writeHead(ticketStatus, { "Content-Type": "application/json" });
        response.end(ticketStatus === 201 ? JSON.stringify({ ticket: "ticket-1", expiresAt: "2026-12-30T12:00:00Z" }) : "{}");
        return;
      }
      if (request.method === "DELETE") {
        const fail = removalFailures > 0;
        if (fail) removalFailures -= 1;
        response.writeHead(fail ? 500 : 204);
        response.end();
        return;
      }
      response.writeHead(404);
      response.end();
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
    clientSecret: SECRET,
  };
  return {
    config,
    calls,
    tokenRequests: () => tokenRequests,
    setTicketStatus: (status: number) => (ticketStatus = status),
    failRemovals: (count: number) => (removalFailures = count),
    stop: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

describe("0000207 proximity tickets and removal (ADR-0213)", () => {
  let keys: TestKeys;
  let fake: Awaited<ReturnType<typeof startFake>>;
  const servers: SyncServer[] = [];
  const logs: unknown[] = [];

  async function start(withService: boolean): Promise<SyncServer> {
    const server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      ...(withService
        ? {
            proximity: createProximityClient({
              config: fake.config,
              log: (event) => logs.push(event),
              removalRetry: { firstMs: 20, mostMs: 40 },
            }),
          }
        : {}),
    });
    servers.push(server);
    return server;
  }

  async function call(server: SyncServer, method: string, path: string, token?: string) {
    const response = await fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
    });
    const text = await response.text();
    return { status: response.status, body: text === "" ? undefined : (JSON.parse(text) as unknown) };
  }

  const ticket = (server: SyncServer, canvasId: string, token?: string) =>
    call(server, "POST", `/api/v1/canvases/${canvasId}/proximity/ticket`, token);

  async function canvasWithEditor(server: SyncServer, canvasId: string): Promise<void> {
    await server.accessStore.resolveRole(canvasId, { subject: owner.sub, emailVerified: false });
    await server.accessStore.putInvite(canvasId, editor.email ?? "", "editor", owner.sub);
    await server.accessStore.resolveRole(canvasId, { subject: editor.sub, email: editor.email ?? "", emailVerified: true });
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    fake = await startFake();
  });

  afterAll(async () => {
    for (const server of servers) await server.stop();
    await fake.stop();
  });

  it("reads all five settings or none, and never names the secret", () => {
    expect(parseProximityConfig({})).toBeUndefined();
    expect(parseProximityConfig({ PROXIMITY_URL: " " })).toBeUndefined();
    const env = {
      PROXIMITY_PUBLIC_URL: "https://chat.example.test/",
      PROXIMITY_URL: "http://proximity-server:1300",
      PROXIMITY_TOKEN_URL: "http://keycloak:8080/realms/eventstorming/protocol/openid-connect/token",
      PROXIMITY_CLIENT_ID: "event-storming-backend",
      PROXIMITY_CLIENT_SECRET: SECRET,
    };
    expect(parseProximityConfig(env)).toEqual({
      publicUrl: "https://chat.example.test",
      url: "http://proximity-server:1300",
      tokenUrl: env.PROXIMITY_TOKEN_URL,
      clientId: "event-storming-backend",
      clientSecret: SECRET,
    });
    for (const [bad, named] of [
      [{ ...env, PROXIMITY_CLIENT_ID: "" }, "PROXIMITY_CLIENT_ID"],
      [{ PROXIMITY_CLIENT_SECRET: SECRET }, "PROXIMITY_PUBLIC_URL"],
      [{ ...env, PROXIMITY_URL: "ftp://a.test" }, "PROXIMITY_URL"],
      [{ ...env, PROXIMITY_PUBLIC_URL: "not a url" }, "PROXIMITY_PUBLIC_URL"],
      [{ ...env, PROXIMITY_TOKEN_URL: "https://a.test/?x=1" }, "PROXIMITY_TOKEN_URL"],
      [{ ...env, PROXIMITY_CLIENT_SECRET: "short" }, "PROXIMITY_CLIENT_SECRET"],
    ] as const) {
      let message = "";
      try {
        parseProximityConfig(bad);
      } catch (error) {
        expect(error).toBeInstanceOf(ProximityConfigError);
        message = (error as Error).message;
      }
      expect(message).toContain(named);
      expect(message).not.toContain(SECRET);
      expect(message).not.toContain("short");
    }
    // A canvas id can start with a hyphen, and a space name can't.
    expect(spaceOf("-abc")).toBe("canvas:-abc");
  });

  it("without the service, the ticket route answers 503 after the access check", async () => {
    const server = await start(false);
    await server.accessStore.resolveRole("prox-off", { subject: owner.sub, emailVerified: false });
    expect(await ticket(server, "prox-off", await keys.sign(owner))).toEqual({ status: 503, body: { error: "proximity-unavailable" } });
    expect(await ticket(server, "prox-off", await keys.sign(stranger))).toEqual({ status: 403, body: { error: "forbidden" } });
  });

  it("0000209: the five empty settings that the server Compose file gives with no PROXIMITY_PUBLIC_URL turn voice and chat off", () => {
    const off = Object.fromEntries(
      ["PROXIMITY_PUBLIC_URL", "PROXIMITY_URL", "PROXIMITY_TOKEN_URL", "PROXIMITY_CLIENT_ID", "PROXIMITY_CLIENT_SECRET"].map((name) => [name, ""]),
    );
    expect(parseProximityConfig(off)).toBeUndefined();
  });

  it("0000209: with every setting but the service down, the ticket route answers 503, so the page tries again", async () => {
    const server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      // Port 1 answers nothing, as a stopped service would.
      proximity: createProximityClient({ config: { ...fake.config, url: "http://127.0.0.1:1" }, log: (event) => logs.push(event) }),
    });
    servers.push(server);
    await server.accessStore.resolveRole("prox-down", { subject: owner.sub, emailVerified: false });
    expect(await ticket(server, "prox-down", await keys.sign(owner))).toEqual({ status: 503, body: { error: "proximity-unavailable" } });
  });

  it("gives a member a ticket for the person in the checked token, and refuses others", async () => {
    const server = await start(true);
    await canvasWithEditor(server, "prox-ticket");
    const before = fake.calls.length;
    expect(await ticket(server, "prox-ticket", await keys.sign(editor))).toEqual({
      status: 201,
      body: { url: "https://chat.example.test", space: "canvas:prox-ticket", ticket: "ticket-1", expiresAt: "2026-12-30T12:00:00Z" },
    });
    const sent = fake.calls[before];
    expect(sent?.path).toBe("/api/v1/spaces/canvas%3Aprox-ticket/tickets");
    expect(JSON.parse(sent?.body ?? "{}")).toEqual({ userId: editor.sub });
    expect(sent?.authorization).toMatch(/^Bearer backend-\d+$/);

    // A second ticket reuses the backend token.
    const tokens = fake.tokenRequests();
    expect((await ticket(server, "prox-ticket", await keys.sign(owner))).status).toBe(201);
    expect(fake.tokenRequests()).toBe(tokens);

    const issued = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/prox-ticket/agent-tokens`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await keys.sign(owner)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Helper", role: "editor" }),
    });
    const agentToken = ((await issued.json()) as { token: string }).token;
    expect(await ticket(server, "prox-ticket", agentToken)).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(await ticket(server, "prox-ticket")).toEqual({ status: 401, body: { error: "invalid-token" } });
    expect(await ticket(server, "prox-ticket", await keys.sign(stranger))).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(await ticket(server, "prox-missing", await keys.sign(owner))).toEqual({ status: 404, body: { error: "canvas-not-found" } });

    fake.setTicketStatus(429);
    expect(await ticket(server, "prox-ticket", await keys.sign(owner))).toEqual({ status: 429, body: { error: "rate-limited" } });
    fake.setTicketStatus(500);
    expect(await ticket(server, "prox-ticket", await keys.sign(owner))).toEqual({ status: 503, body: { error: "proximity-unavailable" } });
    fake.setTicketStatus(201);
    expect(JSON.stringify(logs)).not.toContain(SECRET);
  });

  it("removes a person who loses access, tries again after a failure, and leaves a new role alone", async () => {
    const server = await start(true);
    await canvasWithEditor(server, "prox-remove");
    const removals = () => fake.calls.filter((entry) => entry.method === "DELETE" && entry.path.includes("prox-remove"));

    const changed = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/prox-remove/invites/${editor.email ?? ""}`, {
      method: "PUT",
      headers: { Authorization: `Bearer ${await keys.sign(owner)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ role: "viewer" }),
    });
    expect(changed.status).toBe(200);
    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(removals()).toEqual([]);

    fake.failRemovals(2);
    const removed = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/prox-remove/members/${editor.sub}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${await keys.sign(owner)}` },
    });
    expect(removed.status).toBe(204);
    await expect.poll(() => removals().length).toBe(3);
    expect(removals()[0]?.path).toBe(`/api/v1/spaces/canvas%3Aprox-remove/people/${editor.sub}`);
    expect(logs).toContainEqual({ event: "proximity-call-failed", step: "removal", reason: "status-500" });
    // An agent token holds no voice, so its revocation calls nothing.
    expect(removals().every((entry) => !entry.path.includes("agent"))).toBe(true);
  });

  it("stops trying once the person has access again", async () => {
    const client = createProximityClient({ config: fake.config, removalRetry: { firstMs: 20, mostMs: 20 } });
    fake.failRemovals(1000);
    const before = fake.calls.length;
    let member = false;
    client.remove("canvas:back", "back-sub", async () => member);
    await expect.poll(() => fake.calls.length - before).toBeGreaterThan(1);
    member = true;
    await new Promise((resolve) => setTimeout(resolve, 80));
    const count = fake.calls.length;
    await new Promise((resolve) => setTimeout(resolve, 80));
    expect(fake.calls.length).toBe(count);
    fake.failRemovals(0);
    await client.close();
  });
});
