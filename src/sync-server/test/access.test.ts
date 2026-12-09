import { afterEach, beforeEach, describe, expect, it } from "vitest";
import {
  createMemoryAccessStore,
  createPostgresAccessStore,
  type AccessStore,
  type AccessUser,
} from "../src/access";
import type { LogEvent } from "../src/index";
import { createPostgresStorage, type PostgresStorage } from "../src/storage";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";

const url = testDatabaseUrl ?? "";

const alice: AccessUser = { subject: "alice-sub", email: "alice@example.com", emailVerified: true };
const bob: AccessUser = { subject: "bob-sub", email: "Bob@Example.com", emailVerified: true };
const mallory: AccessUser = { subject: "mallory-sub", email: "mallory@example.com", emailVerified: true };

interface Harness {
  store: () => AccessStore;
  logs: LogEvent[];
  /** Builds a new store on fresh resources, as a server restart would. */
  restart?: () => Promise<void>;
}

/** The rules every AccessStore implementation must keep. */
function accessContract(harness: Harness): void {
  describe("req-003-canvas-owner", () => {
    it("AC-1: the first opener claims an unclaimed canvas as owner", async () => {
      expect(await harness.store().canvasExists("fresh")).toBe(false);
      expect(await harness.store().resolveRole("fresh", alice)).toBe("owner");
      expect(await harness.store().canvasExists("fresh")).toBe(true);
      expect(await harness.store().resolveRole("fresh", alice)).toBe("owner");
      const claims = harness.logs.filter((e) => e.event === "canvas-claimed");
      expect(claims).toEqual([expect.objectContaining({ canvasId: "fresh", subject: "alice-sub" })]);
      expect(JSON.stringify(harness.logs)).not.toContain("alice@example.com");
    });

    it("AC-1: two simultaneous first openers give exactly one owner", async () => {
      const store = harness.store();
      const roles = await Promise.all([store.resolveRole("race", alice), store.resolveRole("race", bob)]);
      expect(roles.filter((role) => role === "owner")).toHaveLength(1);
      expect(roles.filter((role) => role === null)).toHaveLength(1);
      const { members } = await store.listAccess("race");
      expect(members).toHaveLength(1);
      expect(members[0]?.role).toBe("owner");
    });

    it("AC-2: a signed-in non-member gets no role", async () => {
      await harness.store().resolveRole("owned", alice);
      expect(await harness.store().resolveRole("owned", mallory)).toBeNull();
    });

    it("AC-2: the owner row stores the verified email in lower case", async () => {
      await harness.store().resolveRole("lower", bob);
      const { members } = await harness.store().listAccess("lower");
      expect(members).toEqual([
        expect.objectContaining({ subject: "bob-sub", email: "bob@example.com", role: "owner" }),
      ]);
    });

    it("AC-2: the owner row stores no unverified email", async () => {
      await harness.store().resolveRole("unverified", { subject: "eve", email: "eve@x.io", emailVerified: false });
      const { members } = await harness.store().listAccess("unverified");
      expect(members[0]?.email).toBeNull();
    });

    if (harness.restart) {
      const restart = harness.restart;
      it("AC-3: the owner survives a restart and a non-member stays refused", async () => {
        await harness.store().resolveRole("durable", alice);
        await restart();
        expect(await harness.store().resolveRole("durable", alice)).toBe("owner");
        expect(await harness.store().resolveRole("durable", mallory)).toBeNull();
      });
    }
  });
}

describe("access store: memory", () => {
  const logs: LogEvent[] = [];
  let store: AccessStore;
  beforeEach(() => {
    logs.length = 0;
    store = createMemoryAccessStore({ log: (event) => logs.push(event) });
  });
  accessContract({ store: () => store, logs });
});

describeWithDatabase("access store: postgres", () => {
  const logs: LogEvent[] = [];
  let storage: PostgresStorage;
  let store: AccessStore;

  async function open(): Promise<void> {
    storage = createPostgresStorage({ databaseUrl: url, log: () => {} });
    await storage.start();
    store = createPostgresAccessStore({ pool: storage.pool, log: (event) => logs.push(event) });
  }

  beforeEach(async () => {
    logs.length = 0;
    await resetDatabase(url);
    await open();
  });

  afterEach(async () => {
    await storage.stop();
  });

  accessContract({
    store: () => store,
    logs,
    restart: async () => {
      await storage.stop();
      await open();
    },
  });
});
