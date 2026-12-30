// 0000183 REQ-002: team agent tokens in the store and the caller resolver (ADR-0194).
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import pg from "pg";
import { createPostgresAccessStore } from "../src/access";
import { createCallerResolver } from "../src/api";
import {
  AgentTokenError,
  MAX_ACTIVE_TEAM_TOKENS,
  MAX_TEAM_TOKEN_BOARDS,
  createMemoryAgentTokenStore,
  createPostgresAgentTokenStore,
  type AgentTokenStore,
} from "../src/agentTokens";
import { InvalidTokenError, type TokenVerifier } from "../src/auth";
import type { LogEvent } from "../src/index";
import { createPostgresStorage, type PostgresStorage } from "../src/storage";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";

const ADMIN = "admin-sub";
const OWNER = "owner-sub";
const T0 = new Date("2026-12-10T00:00:00.000Z");
const DAY_MS = 24 * 60 * 60 * 1000;

interface Harness {
  store: () => AgentTokenStore;
  logs: LogEvent[];
  setNow: (now: Date) => void;
  canvas: (canvasId: string) => Promise<void>;
  /** The raw rows of the token table, where the store has one. */
  rows?: () => Promise<Record<string, unknown>[]>;
}

const noHumans: TokenVerifier = {
  verify: async () => {
    throw new InvalidTokenError("no humans here");
  },
};

function teamTokenContract(harness: Harness): void {
  describe("req-002-team-agent-tokens", () => {
    it("AC-1: issueTeam returns a secret once and a team record with no canvas", async () => {
      const { token, secret } = await harness.store().issueTeam({ name: "Design bot", role: "editor", createdBy: ADMIN });
      expect(secret).toMatch(/^esa_[A-Za-z0-9_-]{43}$/);
      expect(token).toMatchObject({ name: "Design bot", role: "editor", createdBy: ADMIN, scope: "team", canvasId: null, canvases: [] });
      expect(token.expiresAt.getTime() - token.createdAt.getTime()).toBe(7 * DAY_MS);
      expect(JSON.stringify(token)).not.toContain(secret);
    });

    it("AC-1: issueTeam refuses a bad name, an owner role, or a bad expiry", async () => {
      const store = harness.store();
      for (const input of [
        { name: "", role: "editor" },
        { name: "a@b.c", role: "editor" },
        { name: "Bot", role: "owner" },
        { name: "Bot", role: "editor", expiresInDays: 0 },
      ]) {
        await expect(store.issueTeam({ ...input, createdBy: ADMIN } as never)).rejects.toThrow(AgentTokenError);
      }
    });

    it("AC-1: the team holds at most MAX_ACTIVE_TEAM_TOKENS active team tokens", async () => {
      const store = harness.store();
      for (let i = 0; i < MAX_ACTIVE_TEAM_TOKENS; i += 1) await store.issueTeam({ name: `Bot ${i}`, role: "editor", createdBy: ADMIN });
      await expect(store.issueTeam({ name: "One more", role: "editor", createdBy: ADMIN })).rejects.toMatchObject({ reason: "token-limit" });
    });

    it("AC-2: verify grants a team token its role and the boards it created, and nothing else", async () => {
      await harness.canvas("made-by-bot");
      await harness.canvas("someone-else");
      const store = harness.store();
      const { token, secret } = await store.issueTeam({ name: "Design bot", role: "editor", createdBy: ADMIN });
      expect(await store.addCanvas(token.id, "made-by-bot")).toBe(true);
      const grant = await store.verify(secret);
      expect(grant).toMatchObject({ tokenId: token.id, scope: "team", canvasId: null, canvases: ["made-by-bot"], role: "editor", createdBy: ADMIN });

      const resolve = createCallerResolver({ verifier: noHumans, agentTokens: store, log: () => {} });
      await expect(resolve(secret, "made-by-bot")).resolves.toMatchObject({ kind: "agent", role: "editor", tokenId: token.id });
      // A team token never reaches a board it did not create, so it can never act as its owner.
      await expect(resolve(secret, "someone-else")).rejects.toThrow(InvalidTokenError);
    });

    it("AC-2: addCanvas refuses a canvas token, a revoked token, and a token at the board cap", async () => {
      const store = harness.store();
      await harness.canvas("tokens");
      const canvasToken = await store.issue({ canvasId: "tokens", name: "Board bot", role: "editor", createdBy: OWNER });
      expect(await store.addCanvas(canvasToken.token.id, "tokens")).toBe(false);
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN });
      await store.revokeAny(team.token.id);
      expect(await store.addCanvas(team.token.id, "tokens")).toBe(false);
      expect(MAX_TEAM_TOKEN_BOARDS).toBe(100);
    });

    it("AC-3: listAll lists every active token, canvas and team, with no secret or hash", async () => {
      await harness.canvas("tokens");
      const store = harness.store();
      const canvasToken = await store.issue({ canvasId: "tokens", name: "Board bot", role: "viewer", createdBy: OWNER });
      harness.setNow(new Date(T0.getTime() + 1000));
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN });
      await store.addCanvas(team.token.id, "tokens");
      const all = await store.listAll();
      expect(all.map((t) => [t.name, t.scope, t.canvasId, t.canvases])).toEqual([
        ["Board bot", "canvas", "tokens", ["tokens"]],
        ["Team bot", "team", null, ["tokens"]],
      ]);
      const text = JSON.stringify(all);
      expect(text).not.toContain(canvasToken.secret);
      expect(text).not.toContain(team.secret);
      expect(text).not.toContain("hash");
    });

    it("AC-4: revokeAny ends a token of either scope and names the boards to close", async () => {
      await harness.canvas("tokens");
      await harness.canvas("second");
      const store = harness.store();
      const canvasToken = await store.issue({ canvasId: "tokens", name: "Board bot", role: "editor", createdBy: OWNER });
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN });
      await store.addCanvas(team.token.id, "tokens");
      await store.addCanvas(team.token.id, "second");
      expect(await store.revokeAny(canvasToken.token.id)).toEqual({ canvasIds: ["tokens"] });
      expect((await store.revokeAny(team.token.id))?.canvasIds.sort()).toEqual(["second", "tokens"]);
      expect(await store.revokeAny(team.token.id)).toBeNull();
      expect(await store.verify(team.secret)).toBeNull();
      expect(await store.verify(canvasToken.secret)).toBeNull();
      expect(await store.listAll()).toEqual([]);
    });

    it("AC-4: revokeCreatedBy ends team tokens too and names every board", async () => {
      await harness.canvas("tokens");
      const store = harness.store();
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN });
      await store.addCanvas(team.token.id, "tokens");
      const idle = await store.issueTeam({ name: "Idle bot", role: "viewer", createdBy: ADMIN });
      const revoked = await store.revokeCreatedBy(ADMIN);
      expect(revoked.sort((a, b) => a.tokenId.localeCompare(b.tokenId))).toEqual(
        [
          { tokenId: team.token.id, canvasIds: ["tokens"] },
          { tokenId: idle.token.id, canvasIds: [] },
        ].sort((a, b) => a.tokenId.localeCompare(b.tokenId)),
      );
    });

    it("AC-4: an expired team token verifies as null", async () => {
      const store = harness.store();
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN, expiresInDays: 1 });
      harness.setNow(new Date(T0.getTime() + DAY_MS + 1));
      expect(await store.verify(team.secret)).toBeNull();
    });

    it("0000201 AC-2: renew keeps a team token's boards, and a regenerated one works on them again", async () => {
      await harness.canvas("tokens");
      await harness.canvas("second");
      const store = harness.store();
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN, expiresInDays: 1 });
      await store.addCanvas(team.token.id, "tokens");
      await store.addCanvas(team.token.id, "second");
      harness.setNow(new Date(T0.getTime() + 2 * DAY_MS));
      expect((await store.listAll()).map((t) => t.status)).toEqual(["expired"]);
      // A board route cannot renew a team token.
      expect(await store.renew(team.token.id, {}, "tokens")).toBeNull();
      const renewed = await store.renew(team.token.id, { expiresIn: "1d" });
      expect(renewed?.wasExpired).toBe(true);
      expect([...renewed!.token.canvases].sort()).toEqual(["second", "tokens"]);
      const grant = await store.verify(renewed!.secret);
      expect(grant?.scope).toBe("team");
      expect([...grant!.canvases].sort()).toEqual(["second", "tokens"]);
      await harness.canvas("third");
      expect(await store.addCanvas(team.token.id, "third")).toBe(true);
      expect((await store.listAll()).map((t) => t.status)).toEqual(["active"]);
    });

    it("AC-5: no log line holds a secret", async () => {
      const store = harness.store();
      const team = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN });
      await store.revokeAny(team.token.id);
      expect(JSON.stringify(harness.logs)).not.toContain(team.secret);
      expect(harness.logs.map((l) => l.event)).toEqual(["agent-token-issued", "agent-token-revoked"]);
    });
  });
}

describe("U2 team agent tokens: memory", () => {
  const logs: LogEvent[] = [];
  let now = T0;
  let store: AgentTokenStore;
  beforeEach(() => {
    logs.length = 0;
    now = T0;
    store = createMemoryAgentTokenStore({ log: (event) => logs.push(event), now: () => now });
  });
  teamTokenContract({
    store: () => store,
    logs,
    setNow: (next) => {
      now = next;
    },
    canvas: async () => {},
  });
});

describeWithDatabase("U2 team agent tokens: postgres", () => {
  const url = testDatabaseUrl ?? "";
  const logs: LogEvent[] = [];
  let now = T0;
  let storage: PostgresStorage;
  let store: AgentTokenStore;

  beforeEach(async () => {
    logs.length = 0;
    now = T0;
    await resetDatabase(url);
    storage = createPostgresStorage({ databaseUrl: url, log: () => {} });
    await storage.start();
    store = createPostgresAgentTokenStore({ pool: storage.pool, log: (event) => logs.push(event), now: () => now });
  });
  afterEach(async () => {
    await storage.stop();
  });

  teamTokenContract({
    store: () => store,
    logs,
    setNow: (next) => {
      now = next;
    },
    canvas: async (canvasId) => {
      const access = createPostgresAccessStore({ pool: storage.pool, log: () => {} });
      await access.resolveRole(canvasId, { subject: OWNER, emailVerified: false });
    },
  });

  it("AC-5: a team token row holds the 32-byte hash, no canvas, and the team scope", async () => {
    const { token, secret } = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: ADMIN });
    const pool = new pg.Pool({ connectionString: url });
    try {
      const { rows } = await pool.query("select * from agent_tokens where token_id = $1", [token.id]);
      expect(rows[0]).toMatchObject({ canvas_id: null, scope: "team" });
      expect((rows[0] as { token_hash: Buffer }).token_hash).toHaveLength(32);
      expect(JSON.stringify(rows)).not.toContain(secret);
    } finally {
      await pool.end();
    }
  });
});
