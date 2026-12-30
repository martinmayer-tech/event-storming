import { createHash } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createPostgresAccessStore } from "../src/access";
import { createCallerResolver } from "../src/api";
import {
  AgentTokenError,
  createMemoryAgentTokenStore,
  createPostgresAgentTokenStore,
  type AgentTokenStore,
} from "../src/agentTokens";
import type { LogEvent } from "../src/index";
import { createPostgresStorage, type PostgresStorage } from "../src/storage";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";

const crypto = vi.hoisted(() => ({ timingSafeEqualCalls: 0 }));

vi.mock("node:crypto", async (importOriginal) => {
  const actual = await importOriginal<typeof import("node:crypto")>();
  return {
    ...actual,
    timingSafeEqual: (a: NodeJS.ArrayBufferView, b: NodeJS.ArrayBufferView) => {
      crypto.timingSafeEqualCalls += 1;
      return actual.timingSafeEqual(a, b);
    },
  };
});

const url = testDatabaseUrl ?? "";
const SECRET_PATTERN = /^esa_[A-Za-z0-9_-]{43}$/;
const DAY_MS = 24 * 60 * 60 * 1000;
const OWNER = "alice-sub";
const T0 = new Date("2026-12-10T00:00:00.000Z");

interface Harness {
  store: () => AgentTokenStore;
  logs: LogEvent[];
  /** Moves the store's clock. */
  setNow: (now: Date) => void;
  /** Ensures the canvas row exists, where the store needs one. */
  canvas: (canvasId: string) => Promise<void>;
  /** Builds a new store on the same database, as a server restart would. */
  restart?: () => Promise<void>;
}

function sha256(secret: string): Buffer {
  return createHash("sha256").update(secret).digest();
}

/** Changes the last character of a secret, so it keeps the format but misses the hash. */
function nearMiss(secret: string): string {
  const last = secret.at(-1) === "A" ? "B" : "A";
  return secret.slice(0, -1) + last;
}

/** The rules every AgentTokenStore implementation must keep. */
function agentTokenContract(harness: Harness): void {
  describe("req-001-agent-tokens", () => {
    it("AC-1: issue returns an esa_ secret once and a record with a 7-day expiry (ADR-0197)", async () => {
      await harness.canvas("tokens");
      const store = harness.store();
      expect(await store.list("tokens")).toEqual([]);
      const issued = await store.issue({
        canvasId: "tokens",
        name: "Summariser",
        role: "editor",
        createdBy: OWNER,
      });
      expect(issued.secret).toMatch(SECRET_PATTERN);
      expect(issued.secret).toHaveLength(47);
      expect(issued.token).toEqual({
        id: expect.stringMatching(/^[0-9a-f-]{36}$/),
        name: "Summariser",
        role: "editor",
        scope: "canvas",
        canvasId: "tokens",
        canvases: ["tokens"],
        createdBy: OWNER,
        createdAt: T0,
        expiresAt: new Date(T0.getTime() + 7 * DAY_MS),
      });
      expect(harness.logs).toContainEqual(
        expect.objectContaining({ event: "agent-token-issued", canvasId: "tokens", tokenId: issued.token.id }),
      );
    });

    it("AC-1: two issues give different secrets and ids", async () => {
      await harness.canvas("unique");
      const store = harness.store();
      const a = await store.issue({ canvasId: "unique", name: "A", role: "editor", createdBy: OWNER });
      const b = await store.issue({ canvasId: "unique", name: "B", role: "viewer", createdBy: OWNER });
      expect(a.secret).not.toBe(b.secret);
      expect(a.token.id).not.toBe(b.token.id);
    });

    it("AC-1: list returns active and recently expired tokens with a status, and no secret or hash (ADR-0211)", async () => {
      await harness.canvas("listed");
      const store = harness.store();
      const kept = await store.issue({ canvasId: "listed", name: "Kept", role: "viewer", createdBy: OWNER });
      const revoked = await store.issue({ canvasId: "listed", name: "Gone", role: "editor", createdBy: OWNER });
      const short = await store.issue({ canvasId: "listed", name: "Short", role: "editor", createdBy: OWNER, expiresInDays: 1 });
      expect(await store.revoke("listed", revoked.token.id)).toBe(true);
      harness.setNow(new Date(T0.getTime() + DAY_MS));

      // Both tokens share one issue time, so PostgreSQL orders them by id.
      const list = (await store.list("listed")).sort((a, b) => a.name.localeCompare(b.name));
      expect(list).toEqual([
        { ...kept.token, status: "active" },
        { ...short.token, status: "expired" },
      ]);
      expect(Object.keys(list[0] ?? {}).sort()).toEqual(
        ["canvasId", "canvases", "createdAt", "createdBy", "expiresAt", "id", "name", "role", "scope", "status"],
      );
      const text = JSON.stringify(list);
      expect(text).not.toContain(kept.secret);
      expect(text).not.toContain(sha256(kept.secret).toString("hex"));
      expect(text).not.toContain(sha256(kept.secret).toString("base64"));
    });

    it("AC-1: an expired token leaves the list 90 days after it ends (ADR-0211)", async () => {
      await harness.canvas("aged");
      const store = harness.store();
      await store.issue({ canvasId: "aged", name: "Aged", role: "editor", createdBy: OWNER, expiresInDays: 1 });
      harness.setNow(new Date(T0.getTime() + 90 * DAY_MS));
      expect((await store.list("aged")).map((token) => token.status)).toEqual(["expired"]);
      harness.setNow(new Date(T0.getTime() + 91 * DAY_MS));
      expect(await store.list("aged")).toEqual([]);
      expect(await store.listAll()).toEqual([]);
    });

    it("0000201 AC-2: renew gives an active token a new secret and expiry, and keeps the rest", async () => {
      await harness.canvas("rotate");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "rotate", name: "Rotor", role: "viewer", createdBy: OWNER });
      harness.setNow(new Date(T0.getTime() + DAY_MS));
      const renewed = await store.renew(issued.token.id, { expiresIn: "30d" });
      expect(renewed).not.toBeNull();
      expect(renewed!.wasExpired).toBe(false);
      expect(renewed!.secret).toMatch(SECRET_PATTERN);
      expect(renewed!.secret).not.toBe(issued.secret);
      expect(renewed!.token).toEqual({ ...issued.token, expiresAt: new Date(T0.getTime() + 31 * DAY_MS) });
      // The old secret stops at once, and the new one works.
      expect(await store.verify(issued.secret)).toBeNull();
      expect(await store.verify(renewed!.secret)).toMatchObject({ tokenId: issued.token.id, role: "viewer" });
      expect(await store.list("rotate")).toEqual([{ ...renewed!.token, status: "active" }]);
    });

    it("0000201 AC-2: renew regenerates an expired token, and the default lifetime is 7 days", async () => {
      await harness.canvas("regen");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "regen", name: "Old", role: "editor", createdBy: OWNER, expiresInDays: 1 });
      harness.setNow(new Date(T0.getTime() + 3 * DAY_MS));
      expect(await store.verify(issued.secret)).toBeNull();
      const renewed = await store.renew(issued.token.id, {}, "regen");
      expect(renewed?.wasExpired).toBe(true);
      expect(renewed?.token.expiresAt).toEqual(new Date(T0.getTime() + 10 * DAY_MS));
      expect(await store.verify(renewed!.secret)).toMatchObject({ tokenId: issued.token.id, canvasId: "regen" });
      expect(await store.verify(issued.secret)).toBeNull();
    });

    it("0000201 AC-2: renew refuses a revoked, unknown, or other board's token, and a bad expiry", async () => {
      await harness.canvas("refuse-renew");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "refuse-renew", name: "R", role: "editor", createdBy: OWNER });
      await expect(store.renew(issued.token.id, { expiresInHours: 2 })).rejects.toMatchObject({ reason: "invalid-input" });
      await expect(store.renew(issued.token.id, { expiresIn: "7d", expiresInDays: 7 })).rejects.toMatchObject({
        reason: "invalid-input",
      });
      expect(await store.renew(issued.token.id, {}, "elsewhere")).toBeNull();
      expect(await store.renew("00000000-0000-4000-8000-000000000000", {})).toBeNull();
      expect(await store.renew("not-a-uuid", {})).toBeNull();
      expect(await store.revoke("refuse-renew", issued.token.id)).toBe(true);
      expect(await store.renew(issued.token.id, {})).toBeNull();
      expect(await store.verify(issued.secret)).toBeNull();
    });

    it("0000211 REQ-001 AC-4: rename changes only the name, of an active or an expired token", async () => {
      await harness.canvas("rename");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "rename", name: "Old name", role: "viewer", createdBy: OWNER, expiresInDays: 1 });
      const renamed = await store.rename(issued.token.id, "Summariser", "rename");
      expect(renamed).toEqual({ ...issued.token, name: "Summariser", status: "active" });
      expect(await store.verify(issued.secret)).toMatchObject({ tokenId: issued.token.id, name: "Summariser", role: "viewer" });
      expect(await store.list("rename")).toEqual([{ ...issued.token, name: "Summariser", status: "active" }]);
      harness.setNow(new Date(T0.getTime() + 3 * DAY_MS));
      expect(await store.rename(issued.token.id, "Expired agent")).toMatchObject({ name: "Expired agent", status: "expired" });
      expect(harness.logs).toContainEqual({ event: "agent-token-renamed", canvasId: "rename", tokenId: issued.token.id });
      expect(JSON.stringify(harness.logs)).not.toContain(issued.secret);
    });

    it("0000211 REQ-001 AC-3: rename keeps the rules of a new name, and refuses a revoked or other board's token", async () => {
      await harness.canvas("rename-refuse");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "rename-refuse", name: "R", role: "editor", createdBy: OWNER });
      for (const bad of ["", "   ", "a".repeat(65), "bot@example.com", "line\nbreak", "\u200b"]) {
        await expect(store.rename(issued.token.id, bad)).rejects.toMatchObject({ reason: "invalid-input" });
      }
      expect(await store.rename(issued.token.id, "a".repeat(64))).toMatchObject({ name: "a".repeat(64) });
      expect(await store.rename(issued.token.id, "X", "elsewhere")).toBeNull();
      expect(await store.rename("00000000-0000-4000-8000-000000000000", "X")).toBeNull();
      expect(await store.rename("not-a-uuid", "X")).toBeNull();
      expect(await store.revoke("rename-refuse", issued.token.id)).toBe(true);
      expect(await store.rename(issued.token.id, "X")).toBeNull();
    });

    it("0000211 REQ-001 AC-4: rename of a team token keeps its boards", async () => {
      await harness.canvas("rename-team-a");
      const store = harness.store();
      const issued = await store.issueTeam({ name: "Team bot", role: "editor", createdBy: OWNER });
      expect(await store.addCanvas(issued.token.id, "rename-team-a")).toBe(true);
      const renamed = await store.rename(issued.token.id, "Facilitator bot");
      expect(renamed).toMatchObject({ name: "Facilitator bot", scope: "team", canvases: ["rename-team-a"] });
      expect(await store.rename(issued.token.id, "X", "rename-team-a")).toBeNull();
    });

    it("0000201 AC-4: regenerating an expired token counts against the limit, and rotating does not", async () => {
      await harness.canvas("full-renew");
      const store = harness.store();
      const old = await store.issue({ canvasId: "full-renew", name: "Old", role: "editor", createdBy: OWNER, expiresInDays: 1 });
      harness.setNow(new Date(T0.getTime() + 2 * DAY_MS));
      const live = [];
      for (let i = 0; i < 20; i++) {
        live.push(await store.issue({ canvasId: "full-renew", name: `Agent ${i}`, role: "viewer", createdBy: OWNER }));
      }
      await expect(store.renew(old.token.id, {})).rejects.toMatchObject({ reason: "token-limit" });
      expect((await store.renew(live[0]!.token.id, {}))?.wasExpired).toBe(false);
      expect(await store.revoke("full-renew", live[1]!.token.id)).toBe(true);
      expect((await store.renew(old.token.id, {}))?.wasExpired).toBe(true);
    });

    it("0000201 AC-6: no renew log line holds a secret or a hash", async () => {
      await harness.canvas("quiet-renew");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "quiet-renew", name: "Q", role: "editor", createdBy: OWNER });
      const renewed = await store.renew(issued.token.id, {});
      expect(harness.logs).toContainEqual({
        event: "agent-token-renewed",
        canvasId: "quiet-renew",
        tokenId: issued.token.id,
        expired: false,
      });
      const text = JSON.stringify(harness.logs);
      for (const secret of [issued.secret, renewed!.secret]) {
        expect(text).not.toContain(secret);
        expect(text).not.toContain(secret.slice(4));
        expect(text).not.toContain(sha256(secret).toString("hex"));
        expect(text).not.toContain(sha256(secret).toString("base64"));
      }
    });

    it("AC-1: verify finds a live token", async () => {
      await harness.canvas("live");
      const store = harness.store();
      const issued = await store.issue({
        canvasId: "live",
        name: "Reader",
        role: "viewer",
        createdBy: OWNER,
        expiresInDays: 7,
      });
      crypto.timingSafeEqualCalls = 0;
      expect(await store.verify(issued.secret)).toEqual({
        tokenId: issued.token.id,
        scope: "canvas",
        canvasId: "live",
        canvases: ["live"],
        role: "viewer",
        name: "Reader",
        createdBy: OWNER,
        expiresAt: new Date(T0.getTime() + 7 * DAY_MS),
      });
      expect(crypto.timingSafeEqualCalls).toBe(1);
    });

    it("AC-1: verify refuses an expired, unknown, near-miss, or malformed secret", async () => {
      await harness.canvas("refuse");
      const store = harness.store();
      const issued = await store.issue({
        canvasId: "refuse",
        name: "Brief",
        role: "editor",
        createdBy: OWNER,
        expiresInDays: 1,
      });
      expect(await store.verify(nearMiss(issued.secret))).toBeNull();
      expect(await store.verify(`esa_${"A".repeat(43)}`)).toBeNull();
      expect(await store.verify(`${issued.secret}x`)).toBeNull();
      expect(await store.verify(issued.secret.slice(4))).toBeNull();
      expect(await store.verify("")).toBeNull();

      harness.setNow(new Date(T0.getTime() + DAY_MS - 1));
      expect(await store.verify(issued.secret)).not.toBeNull();
      harness.setNow(new Date(T0.getTime() + DAY_MS));
      expect(await store.verify(issued.secret)).toBeNull();
    });

    it("AC-1: verify binds the token to its own canvas", async () => {
      await harness.canvas("home");
      await harness.canvas("other");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "home", name: "Bound", role: "editor", createdBy: OWNER });
      expect((await store.verify(issued.secret))?.canvasId).toBe("home");
      expect(await store.list("other")).toEqual([]);
      expect(await store.revoke("other", issued.token.id)).toBe(false);
      expect(await store.verify(issued.secret)).not.toBeNull();
    });

    it("AC-1: issue refuses a bad name, role, or expiry", async () => {
      await harness.canvas("bad");
      const store = harness.store();
      const base = { canvasId: "bad", role: "editor" as const, createdBy: OWNER };
      const refusals = [
        { ...base, name: "" },
        { ...base, name: "x".repeat(65) },
        { ...base, name: "tab\there" },
        { ...base, name: "line\nbreak" },
        { ...base, name: "ok", role: "owner" as unknown as "editor" },
        { ...base, name: "ok", expiresInDays: 0 },
        { ...base, name: "ok", expiresInDays: 366 },
        { ...base, name: "ok", expiresInDays: 1.5 },
      ];
      for (const input of refusals) {
        await expect(store.issue(input)).rejects.toBeInstanceOf(AgentTokenError);
      }
      expect(await store.list("bad")).toEqual([]);
      const wide = await store.issue({ ...base, name: "ä".repeat(64), expiresInDays: 365 });
      expect(wide.token.name).toBe("ä".repeat(64));
    });

    it("0000070 REQ-001 AC-1: issue refuses a name with no visible character", async () => {
      await harness.canvas("blank");
      const store = harness.store();
      const base = { canvasId: "blank", role: "editor" as const, createdBy: OWNER };
      const blanks = ["   ", "\u200B", "\u200B \u2060", "\u3000", "\u3164", "\u2800", "\u0301", "\u00A0\uFEFF"];
      for (const name of blanks) {
        const refusal = await store.issue({ ...base, name }).catch((error: unknown) => error);
        expect(refusal, JSON.stringify(name)).toBeInstanceOf(AgentTokenError);
        expect((refusal as AgentTokenError).reason).toBe("invalid-input");
      }
      expect(await store.list("blank")).toEqual([]);
      for (const name of ["Bot", " x ", "\u8a18\u9332", "\u0645\u0633\u0627\u0639\u062f", "\u{1F916}", "1", "-"]) {
        expect((await store.issue({ ...base, name })).token.name).toBe(name);
      }
    });

    it("0000084 REQ-001 AC-2: issue refuses a name with a lone surrogate (ADR-0100)", async () => {
      await harness.canvas("lone");
      const store = harness.store();
      const base = { canvasId: "lone", role: "editor" as const, createdBy: OWNER };
      for (const name of ["bot\ud800", "\udc00bot", "a\udbffb", "\udc00\ud83e"]) {
        const refusal = await store.issue({ ...base, name }).catch((error: unknown) => error);
        expect(refusal, JSON.stringify(name)).toBeInstanceOf(AgentTokenError);
        expect((refusal as AgentTokenError).reason).toBe("invalid-input");
      }
      expect(await store.list("lone")).toEqual([]);
      expect((await store.issue({ ...base, name: "bot\ud83e\udd16" })).token.name).toBe("bot\u{1F916}");
    });

    it("AC-2: the 21st active token fails with token-limit, and inactive tokens do not count", async () => {
      await harness.canvas("full");
      await harness.canvas("spare");
      const store = harness.store();
      const issued = [];
      for (let i = 0; i < 20; i += 1) {
        issued.push(await store.issue({ canvasId: "full", name: `T${i}`, role: "viewer", createdBy: OWNER }));
      }
      const refusal = await store
        .issue({ canvasId: "full", name: "T20", role: "viewer", createdBy: OWNER })
        .catch((error: unknown) => error);
      expect(refusal).toBeInstanceOf(AgentTokenError);
      expect((refusal as AgentTokenError).reason).toBe("token-limit");
      expect(await store.list("full")).toHaveLength(20);

      // Another canvas has its own limit.
      await store.issue({ canvasId: "spare", name: "S", role: "viewer", createdBy: OWNER });

      expect(await store.revoke("full", issued[0]!.token.id)).toBe(true);
      await store.issue({ canvasId: "full", name: "After revoke", role: "viewer", createdBy: OWNER });
      await expect(
        store.issue({ canvasId: "full", name: "Over", role: "viewer", createdBy: OWNER }),
      ).rejects.toMatchObject({ reason: "token-limit" });
    });

    it("AC-2: simultaneous issues never pass the limit", async () => {
      await harness.canvas("burst");
      const store = harness.store();
      const results = await Promise.allSettled(
        Array.from({ length: 25 }, (_, i) =>
          store.issue({ canvasId: "burst", name: `B${i}`, role: "editor", createdBy: OWNER }),
        ),
      );
      expect(results.filter((r) => r.status === "fulfilled")).toHaveLength(20);
      expect(await store.list("burst")).toHaveLength(20);
    });

    it("AC-3: revoke ends an active token once and verify then refuses it", async () => {
      await harness.canvas("revoke");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "revoke", name: "Doomed", role: "editor", createdBy: OWNER });
      expect(await store.revoke("revoke", issued.token.id)).toBe(true);
      expect(await store.verify(issued.secret)).toBeNull();
      expect(await store.revoke("revoke", issued.token.id)).toBe(false);
      expect(await store.revoke("revoke", "00000000-0000-4000-8000-000000000000")).toBe(false);
      expect(await store.revoke("revoke", "not-a-uuid")).toBe(false);
      expect(harness.logs.filter((e) => e.event === "agent-token-revoked")).toEqual([
        expect.objectContaining({ canvasId: "revoke", tokenId: issued.token.id }),
      ]);
    });

    it("0000201 AC-5: revoke ends an expired token, so it leaves the list", async () => {
      await harness.canvas("stale");
      const store = harness.store();
      const issued = await store.issue({
        canvasId: "stale",
        name: "Old",
        role: "editor",
        createdBy: OWNER,
        expiresInDays: 1,
      });
      harness.setNow(new Date(T0.getTime() + 2 * DAY_MS));
      expect(await store.list("stale")).toHaveLength(1);
      expect(await store.revoke("stale", issued.token.id)).toBe(true);
      expect(await store.revoke("stale", issued.token.id)).toBe(false);
      expect(await store.list("stale")).toEqual([]);
    });

    it("AC-1: no log line holds a secret or a hash", async () => {
      await harness.canvas("quiet");
      const store = harness.store();
      const issued = await store.issue({ canvasId: "quiet", name: "Quiet", role: "editor", createdBy: OWNER });
      await store.verify(issued.secret);
      await store.list("quiet");
      await store.revoke("quiet", issued.token.id);
      const text = JSON.stringify(harness.logs);
      const hash = sha256(issued.secret);
      expect(text).not.toContain(issued.secret);
      expect(text).not.toContain(issued.secret.slice(4));
      expect(text).not.toContain(hash.toString("hex"));
      expect(text).not.toContain(hash.toString("base64"));
      expect(text).not.toContain(hash.toString("base64url"));
    });

    const restart = harness.restart;
    // The memory store keeps nothing across a restart, as M-005 states.
    it.runIf(restart !== undefined)(
      "AC-3: a token and its revocation survive a new store on the same database",
      async () => {
        if (!restart) throw new Error("restart is required");
        await harness.canvas("restart");
        const kept = await harness
          .store()
          .issue({ canvasId: "restart", name: "Kept", role: "editor", createdBy: OWNER });
        const revoked = await harness
          .store()
          .issue({ canvasId: "restart", name: "Gone", role: "viewer", createdBy: OWNER });
        await harness.store().revoke("restart", revoked.token.id);
        await restart();
        expect(await harness.store().verify(revoked.secret)).toBeNull();
        expect(await harness.store().verify(kept.secret)).toMatchObject({
          tokenId: kept.token.id,
          canvasId: "restart",
          role: "editor",
        });
        expect(await harness.store().list("restart")).toEqual([{ ...kept.token, status: "active" }]);
      },
    );
  });
}

describe("U2 agent token store: memory", () => {
  const logs: LogEvent[] = [];
  let now = T0;
  let store: AgentTokenStore;

  beforeEach(() => {
    logs.length = 0;
    now = T0;
    store = createMemoryAgentTokenStore({ log: (event) => logs.push(event), now: () => now });
  });

  agentTokenContract({
    store: () => store,
    logs,
    setNow: (next) => {
      now = next;
    },
    canvas: async () => {},
  });

  describe("0000114 REQ-001 agent names that hold an email (ADR-0130)", () => {
    it("AC-1: issue refuses a name that holds @ and stores no token", async () => {
      await expect(
        store.issue({ canvasId: "mail", name: "alice@example.com", role: "editor", createdBy: OWNER }),
      ).rejects.toThrow(AgentTokenError);
      expect(await store.list("mail")).toEqual([]);
    });

    it("AC-2: the caller resolver hides a stored name that holds @", async () => {
      const issued = await store.issue({ canvasId: "mail", name: "Summariser", role: "editor", createdBy: OWNER });
      const stored: AgentTokenStore = {
        ...store,
        verify: async (secret) => {
          const grant = await store.verify(secret);
          return grant ? { ...grant, name: "alice@example.com" } : grant;
        },
      };
      const resolve = createCallerResolver({
        verifier: { verify: async () => Promise.reject(new Error("no person token")) },
        agentTokens: stored,
        log: () => {},
      });
      const caller = await resolve(issued.secret, "mail");
      expect(caller).toMatchObject({ kind: "agent", name: `Agent ${issued.token.id.slice(0, 8)}` });
      const plain = await createCallerResolver({
        verifier: { verify: async () => Promise.reject(new Error("no person token")) },
        agentTokens: store,
        log: () => {},
      })(issued.secret, "mail");
      expect(plain).toMatchObject({ kind: "agent", name: "Summariser" });
    });
  });
});

describeWithDatabase("U2 agent token store: postgres", () => {
  const logs: LogEvent[] = [];
  let now = T0;
  let storage: PostgresStorage;
  let store: AgentTokenStore;

  async function open(): Promise<void> {
    storage = createPostgresStorage({ databaseUrl: url, log: () => {} });
    await storage.start();
    store = createPostgresAgentTokenStore({
      pool: storage.pool,
      log: (event) => logs.push(event),
      now: () => now,
    });
  }

  beforeEach(async () => {
    logs.length = 0;
    now = T0;
    await resetDatabase(url);
    await open();
  });

  afterEach(async () => {
    await storage.stop();
  });

  agentTokenContract({
    store: () => store,
    logs,
    setNow: (next) => {
      now = next;
    },
    canvas: async (canvasId) => {
      const access = createPostgresAccessStore({ pool: storage.pool, log: () => {} });
      await access.resolveRole(canvasId, { subject: OWNER, emailVerified: false });
    },
    restart: async () => {
      await storage.stop();
      await open();
    },
  });

  it("AC-1: the agent_tokens row holds the 32-byte SHA-256 hash and never the secret", async () => {
    const access = createPostgresAccessStore({ pool: storage.pool, log: () => {} });
    await access.resolveRole("stored", { subject: OWNER, emailVerified: false });
    const issued = await store.issue({ canvasId: "stored", name: "Stored", role: "editor", createdBy: OWNER });
    const rows = await storage.pool.query<Record<string, unknown>>("select * from agent_tokens");
    expect(rows.rows).toHaveLength(1);
    const row = rows.rows[0]!;
    expect(row.token_hash).toBeInstanceOf(Buffer);
    expect((row.token_hash as Buffer).equals(sha256(issued.secret))).toBe(true);
    expect((row.token_hash as Buffer).length).toBe(32);
    expect(row.token_id).toBe(issued.token.id);
    expect(row.created_by).toBe(OWNER);
    expect(row.revoked_at).toBeNull();
    const text = JSON.stringify(rows.rows);
    expect(text).not.toContain(issued.secret);
    expect(text).not.toContain(issued.secret.slice(4));
  });

  it("AC-1: deleting the canvas deletes its tokens", async () => {
    const access = createPostgresAccessStore({ pool: storage.pool, log: () => {} });
    await access.resolveRole("cascade", { subject: OWNER, emailVerified: false });
    const issued = await store.issue({ canvasId: "cascade", name: "C", role: "editor", createdBy: OWNER });
    await storage.pool.query("delete from canvases where canvas_id = $1", ["cascade"]);
    expect(await store.verify(issued.secret)).toBeNull();
  });

  it("AC-1: issue on a canvas with no row fails with canvas-not-found", async () => {
    await expect(
      store.issue({ canvasId: "nowhere", name: "N", role: "editor", createdBy: OWNER }),
    ).rejects.toMatchObject({ reason: "canvas-not-found" });
  });
});
