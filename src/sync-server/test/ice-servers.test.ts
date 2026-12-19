// 0000025 REQ-003: the ICE servers route and the TURN settings (ADR-0036).
import { createHmac } from "node:crypto";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { ICE_CREDENTIAL_TTL_S, iceServersFor, parseTurnConfig, TurnConfigError } from "../src/iceServers";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };
const SECRET = "sentinel-turn-secret-0000025";
const URLS = "stun:turn.example.test:3478, turn:turn.example.test:3478?transport=udp";
const COMPOSE = readFileSync(fileURLToPath(new URL("../../../docker-compose.yml", import.meta.url)), "utf8");

describe("0000025 REQ-003 ICE servers (ADR-0036)", () => {
  let keys: TestKeys;
  const servers: SyncServer[] = [];
  const logs: unknown[] = [];
  const responses: string[] = [];

  async function start(turn?: { urls: string[]; secret?: string }, now?: () => number): Promise<SyncServer> {
    const server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      ...(turn ? { turn } : {}),
      ...(now ? { now } : {}),
    });
    servers.push(server);
    return server;
  }

  async function get(server: SyncServer, canvasId: string, token?: string) {
    const response = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/${canvasId}/voice/ice-servers`, {
      headers: token === undefined ? {} : { Authorization: `Bearer ${token}` },
    });
    const text = await response.text();
    responses.push(text);
    return { status: response.status, body: JSON.parse(text) as unknown };
  }

  beforeAll(async () => {
    keys = await createTestKeys();
  });

  afterAll(async () => {
    for (const server of servers) await server.stop();
  });

  it("AC-1: with no TURN settings the list is empty", async () => {
    const server = await start();
    await server.accessStore.resolveRole("ice-empty", { subject: owner.sub, emailVerified: false });
    expect(await get(server, "ice-empty", await keys.sign(owner))).toEqual({
      status: 200,
      body: { iceServers: [], ttl: ICE_CREDENTIAL_TTL_S },
    });
  });

  it("AC-2: with TURN settings the route returns a credential that coturn accepts", async () => {
    const turn = parseTurnConfig({ TURN_URLS: URLS, TURN_SECRET: SECRET });
    expect(turn).toEqual({
      urls: ["stun:turn.example.test:3478", "turn:turn.example.test:3478?transport=udp"],
      secret: SECRET,
    });
    const server = await start(turn, () => 1_800_000_000_000);
    await server.accessStore.resolveRole("ice-turn", { subject: owner.sub, emailVerified: false });
    const reply = await get(server, "ice-turn", await keys.sign(owner));
    const username = `${1_800_000_000 + ICE_CREDENTIAL_TTL_S}:${owner.sub}`;
    const credential = createHmac("sha1", SECRET).update(username).digest("base64");
    expect(reply).toEqual({
      status: 200,
      body: { iceServers: [{ urls: turn?.urls, username, credential }], ttl: 3600 },
    });
    // URLs alone give no credential.
    expect(iceServersFor("someone", { urls: ["stun:a.test:3478"] }, 0)).toEqual({
      iceServers: [{ urls: ["stun:a.test:3478"] }],
      ttl: 3600,
    });
  });

  it("AC-3: refuses agents, strangers, and bad settings, and never shows the secret", async () => {
    const server = await start(parseTurnConfig({ TURN_URLS: URLS, TURN_SECRET: SECRET }));
    await server.accessStore.resolveRole("ice-access", { subject: owner.sub, emailVerified: false });
    const issued = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/ice-access/agent-tokens`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await keys.sign(owner)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Helper", role: "editor" }),
    });
    const agentToken = ((await issued.json()) as { token: string }).token;

    expect(await get(server, "ice-access", agentToken)).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(await get(server, "ice-access")).toEqual({ status: 401, body: { error: "invalid-token" } });
    expect(await get(server, "ice-access", await keys.sign(stranger))).toEqual({ status: 403, body: { error: "forbidden" } });
    expect(await get(server, "ice-missing", await keys.sign(owner))).toEqual({ status: 404, body: { error: "canvas-not-found" } });

    expect(parseTurnConfig({})).toBeUndefined();
    expect(parseTurnConfig({ TURN_URLS: " " })).toBeUndefined();
    expect(parseTurnConfig({ TURN_URLS: "stun:a.test:3478" })).toEqual({ urls: ["stun:a.test:3478"] });
    for (const env of [
      { TURN_URLS: "http://a.test" },
      { TURN_URLS: "stun:a.test, ,turn:b.test" },
      { TURN_URLS: Array.from({ length: 11 }, (_, i) => `stun:a${i}.test`).join(",") },
      { TURN_URLS: `stun:${"a".repeat(260)}` },
      { TURN_URLS: "stun:a.test", TURN_SECRET: "short" },
      { TURN_SECRET: SECRET },
    ]) {
      expect(() => parseTurnConfig(env), JSON.stringify(env)).toThrow(TurnConfigError);
    }
    try {
      parseTurnConfig({ TURN_URLS: "stun:a.test", TURN_SECRET: "short" });
    } catch (error) {
      expect((error as Error).message).not.toContain("short");
    }

    expect(COMPOSE).toContain("image: coturn/coturn:4.19.2");
    expect(COMPOSE).toContain("--use-auth-secret");
    expect(COMPOSE).toContain("--static-auth-secret=${TURN_SECRET:-eventstorming-turn-secret}");
    expect(COMPOSE).toContain("TURN_SECRET: ${TURN_SECRET:-eventstorming-turn-secret}");
    expect(COMPOSE).toContain("TURN_URLS:");

    expect(JSON.stringify(logs)).not.toContain(SECRET);
    expect(responses.join("\n")).not.toContain(SECRET);
  });
});
