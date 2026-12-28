// 0000191 REQ-008: tokens end after a chosen time, from 6 hours to 12 months (ADR-0197).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  AgentTokenError,
  createMemoryAgentTokenStore,
  DEFAULT_EXPIRES_IN_HOURS,
  EXPIRY_CHOICES,
  MAX_EXPIRES_IN_HOURS,
  MIN_EXPIRES_IN_HOURS,
  type AgentTokenStore,
} from "../src/agentTokens";
import { createSyncServer } from "../src/index";
import type { Person } from "../src/team";
import { PATIENCE_MS } from "./pg";
import { createMemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const HOUR_MS = 60 * 60 * 1000;
const OWNER = "alice-sub";
const T0 = new Date("2026-12-28T00:00:00.000Z");

/** The eleven named choices and the hours each one gives. */
const NAMED: Array<[string, number]> = [
  ["6h", 6],
  ["12h", 12],
  ["1d", 24],
  ["3d", 72],
  ["7d", 168],
  ["14d", 336],
  ["30d", 720],
  ["60d", 1440],
  ["90d", 2160],
  ["6mo", 4380],
  ["12mo", 8760],
];

/** Expiry fields the server must refuse with `invalid-input` or 400 `invalid-body`. */
const BAD_EXPIRY: Array<[string, Record<string, unknown>]> = [
  ["5 hours", { expiresInHours: 5 }],
  ["8761 hours", { expiresInHours: 8761 }],
  ["a fraction of an hour", { expiresInHours: 6.5 }],
  ["hours as a string", { expiresInHours: "24" }],
  ["hours as null", { expiresInHours: null }],
  ["an unknown named choice", { expiresIn: "2d" }],
  ["a named choice in another case", { expiresIn: "7D" }],
  ["a named choice as a number", { expiresIn: 7 }],
  ["zero days", { expiresInDays: 0 }],
  ["366 days", { expiresInDays: 366 }],
  ["hours and a named choice at once", { expiresInHours: 24, expiresIn: "1d" }],
  ["hours and days at once", { expiresInHours: 24, expiresInDays: 1 }],
  ["a named choice and days at once", { expiresIn: "1d", expiresInDays: 1 }],
];

function hoursOf(token: { createdAt: Date | string; expiresAt: Date | string }): number {
  return (new Date(token.expiresAt).getTime() - new Date(token.createdAt).getTime()) / HOUR_MS;
}

describe("0000191 REQ-008 AC-1: the expiry choices", () => {
  it("lists the eleven named choices in order, from 6 hours to 12 months", () => {
    expect(EXPIRY_CHOICES.map((choice) => [choice.id, choice.hours])).toEqual(NAMED);
  });

  it("takes 6 to 8760 hours and defaults to 7 days", () => {
    expect(MIN_EXPIRES_IN_HOURS).toBe(6);
    expect(MAX_EXPIRES_IN_HOURS).toBe(8760);
    expect(DEFAULT_EXPIRES_IN_HOURS).toBe(168);
  });
});

describe("0000191 REQ-008 AC-1: the token store maps each expiry field to hours", () => {
  let store: AgentTokenStore;
  const base = { canvasId: "board", name: "Bot", role: "editor" as const, createdBy: OWNER };

  beforeEach(() => {
    store = createMemoryAgentTokenStore({ log: () => {}, now: () => T0 });
  });

  it("gives a 7-day board token and a 7-day team token when the caller names no expiry", async () => {
    expect(hoursOf((await store.issue(base)).token)).toBe(168);
    expect(hoursOf((await store.issueTeam({ name: "Team", role: "viewer", createdBy: OWNER })).token)).toBe(168);
  });

  it("takes hours at both ends of the range", async () => {
    expect(hoursOf((await store.issue({ ...base, expiresInHours: 6 })).token)).toBe(6);
    expect(hoursOf((await store.issue({ ...base, expiresInHours: 8760 })).token)).toBe(8760);
    expect(hoursOf((await store.issueTeam({ name: "Team", role: "editor", createdBy: OWNER, expiresInHours: 30 })).token)).toBe(30);
  });

  it.each(NAMED)("maps the named choice %s to %i hours", async (id, hours) => {
    expect(hoursOf((await store.issue({ ...base, expiresIn: id })).token)).toBe(hours);
    expect(hoursOf((await store.issueTeam({ name: "Team", role: "editor", createdBy: OWNER, expiresIn: id })).token)).toBe(hours);
  });

  it("keeps the days field working, mapped to 24 hours a day, from 1 to 365 days", async () => {
    expect(hoursOf((await store.issue({ ...base, expiresInDays: 1 })).token)).toBe(24);
    expect(hoursOf((await store.issue({ ...base, expiresInDays: 30 })).token)).toBe(720);
    expect(hoursOf((await store.issue({ ...base, expiresInDays: 365 })).token)).toBe(8760);
  });

  it.each(BAD_EXPIRY)("refuses %s with invalid-input and stores no token", async (_label, expiry) => {
    await expect(store.issue({ ...base, ...expiry } as never)).rejects.toEqual(new AgentTokenError("invalid-input"));
    await expect(
      store.issueTeam({ name: "Team", role: "editor", createdBy: OWNER, ...expiry } as never),
    ).rejects.toEqual(new AgentTokenError("invalid-input"));
    expect(await store.listAll()).toEqual([]);
  });
});

function waitForSynced(provider: HocuspocusProvider): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) {
      resolve();
      return;
    }
    const timer = setTimeout(() => reject(new Error("provider did not sync")), PATIENCE_MS);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

describe("0000191 REQ-008 AC-1: the board token and team token routes take each expiry field", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let owner: Person;
  const providers: HocuspocusProvider[] = [];
  let counter = 0;

  beforeEach(async () => {
    keys = await createTestKeys();
    const team = createMemoryTeamDirectory();
    owner = team.seed({ username: "olive", firstName: "Olive", lastName: "Owner", role: "owner" });
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
      teamDirectory: team,
    });
  });

  afterEach(async () => {
    while (providers.length > 0) providers.pop()?.destroy();
    await server.stop();
  });

  function sign(): Promise<string> {
    return keys.sign({ sub: owner.id, email: owner.email ?? undefined, emailVerified: true, username: owner.username });
  }

  async function post(path: string, body: unknown): Promise<Response> {
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await sign()}`, Origin: TEST_ORIGIN, "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  }

  /** The owner opens a new board, which claims it, and returns the board token path. */
  async function boardPath(): Promise<string> {
    counter += 1;
    const canvasId = `expiry-${counter}`;
    const provider = new HocuspocusProvider({ url: server.url, name: canvasId, token: sign });
    providers.push(provider);
    await waitForSynced(provider);
    return `/api/v1/canvases/${canvasId}/agent-tokens`;
  }

  const TEAM = "/api/v1/team/agent-tokens";

  async function issuedHours(path: string, expiry: Record<string, unknown>): Promise<number> {
    const response = await post(path, { name: "Bot", role: "editor", ...expiry });
    expect(response.status, JSON.stringify(expiry)).toBe(201);
    return hoursOf((await response.json()) as { createdAt: string; expiresAt: string });
  }

  it("issues a 7-day token by default, and takes hours, a named choice, or days on both routes", async () => {
    for (const path of [await boardPath(), TEAM]) {
      expect(await issuedHours(path, {})).toBe(168);
      expect(await issuedHours(path, { expiresInHours: 6 })).toBe(6);
      expect(await issuedHours(path, { expiresInHours: 8760 })).toBe(8760);
      expect(await issuedHours(path, { expiresIn: "12h" })).toBe(12);
      expect(await issuedHours(path, { expiresIn: "6mo" })).toBe(4380);
      expect(await issuedHours(path, { expiresIn: "12mo" })).toBe(8760);
      expect(await issuedHours(path, { expiresInDays: 3 })).toBe(72);
    }
  });

  it("refuses every bad expiry with 400 invalid-body on both routes", async () => {
    for (const path of [await boardPath(), TEAM]) {
      for (const [label, expiry] of BAD_EXPIRY) {
        const response = await post(path, { name: "Bot", role: "editor", ...expiry });
        expect([response.status, await response.json()], `${path} ${label}`).toEqual([400, { error: "invalid-body" }]);
      }
    }
  });
});
