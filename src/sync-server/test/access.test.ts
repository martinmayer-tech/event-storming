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
  describe("0000185 releaseClaim (ADR-0195)", () => {
    it("deletes a board that its owner alone holds, so the owner no longer lists it", async () => {
      const store = harness.store();
      expect(await store.resolveRole("empty-claim", alice)).toBe("owner");
      expect(await store.releaseClaim("empty-claim", alice.subject)).toBe(true);
      expect(await store.canvasExists("empty-claim")).toBe(false);
      expect(await store.ownedBoards(alice.subject)).toBe(0);
      expect((await store.canvasesOf(alice)).map((entry) => entry.canvasId)).toEqual([]);
    });

    it("keeps a board that another person owns, that has another member, or that holds an invite", async () => {
      const store = harness.store();
      await store.resolveRole("theirs", bob);
      expect(await store.releaseClaim("theirs", alice.subject)).toBe(false);
      expect(await store.canvasExists("theirs")).toBe(true);

      await store.resolveRole("shared", alice);
      await store.putInvite("shared", "bob@example.com", "editor", alice.subject);
      expect(await store.releaseClaim("shared", alice.subject)).toBe(false);
      expect(await store.resolveRole("shared", bob)).toBe("editor");
      expect(await store.releaseClaim("shared", alice.subject)).toBe(false);
      expect(await store.canvasExists("shared")).toBe(true);

      expect(await store.releaseClaim("never-claimed", alice.subject)).toBe(false);
    });
  });

  describe("0000165 REQ-002 canvasesOf (ADR-0181)", () => {
    it("AC-1: lists the canvases a person belongs to with their role, and pending invites to their verified email", async () => {
      const store = harness.store();
      await store.resolveRole("own-a", alice);
      await store.resolveRole("own-b", bob);
      await store.putInvite("own-b", "alice@example.com", "editor", bob.subject);
      await store.resolveRole("own-b", alice);
      await store.resolveRole("own-c", bob);
      await store.putInvite("own-c", "alice@example.com", "viewer", bob.subject);
      await store.resolveRole("own-d", bob);

      const listed = await store.canvasesOf(alice);
      const byId = Object.fromEntries(listed.map((entry) => [entry.canvasId, entry]));
      expect(Object.keys(byId).sort()).toEqual(["own-a", "own-b", "own-c"]);
      expect(byId["own-a"]).toMatchObject({ role: "owner", invited: false });
      expect(byId["own-b"]).toMatchObject({ role: "editor", invited: false });
      expect(byId["own-c"]).toMatchObject({ role: "viewer", invited: true });
      expect(byId["own-a"]?.createdAt).toBeInstanceOf(Date);
      // Listing reads only: the invite still waits for the first visit.
      expect((await store.listAccess("own-c")).invites).toHaveLength(1);
      expect(await store.canvasesOf(mallory)).toEqual([]);
    });

    it("AC-1: an unverified email sees no invite", async () => {
      const store = harness.store();
      await store.resolveRole("invite-only", bob);
      await store.putInvite("invite-only", "mallory@example.com", "editor", bob.subject);
      expect(await store.canvasesOf({ ...mallory, emailVerified: false })).toEqual([]);
      expect((await store.canvasesOf(mallory)).map((entry) => entry.canvasId)).toEqual(["invite-only"]);
    });
  });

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

    it("AC-1: two simultaneous first opens by the same user both return owner", async () => {
      const store = harness.store();
      const roles = await Promise.all([
        store.resolveRole("same-user", alice),
        store.resolveRole("same-user", alice),
        store.resolveRole("same-user", alice),
      ]);
      expect(roles).toEqual(["owner", "owner", "owner"]);
      expect((await store.listAccess("same-user")).members).toHaveLength(1);
      expect(harness.logs.filter((e) => e.event === "canvas-claimed")).toHaveLength(1);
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

  });

  describe("req-004-sharing", () => {
    it("AC-1: an invite turns into membership only for a verified matching email", async () => {
      const store = harness.store();
      await store.resolveRole("shared", alice);
      expect(await store.putInvite("shared", "BOB@example.com", "editor", alice.subject)).toEqual({
        outcome: "invited",
      });
      expect((await store.listAccess("shared")).invites).toEqual([
        expect.objectContaining({ email: "bob@example.com", role: "editor", invitedBy: "alice-sub" }),
      ]);

      expect(await store.resolveRole("shared", { ...bob, emailVerified: false })).toBeNull();
      expect((await store.listAccess("shared")).invites).toHaveLength(1);

      expect(await store.resolveRole("shared", bob)).toBe("editor");
      const access = await store.listAccess("shared");
      expect(access.invites).toEqual([]);
      expect(access.members.map((m) => [m.subject, m.role])).toEqual([
        ["alice-sub", "owner"],
        ["bob-sub", "editor"],
      ]);
      expect(harness.logs).toContainEqual(
        expect.objectContaining({ event: "invite-accepted", canvasId: "shared", subject: "bob-sub", role: "editor" }),
      );
      expect(JSON.stringify(harness.logs).toLowerCase()).not.toContain("bob@example.com");
    });

    it("AC-1: two simultaneous opens by an invited user both get the invited role", async () => {
      const store = harness.store();
      await store.resolveRole("invite-race", alice);
      await store.putInvite("invite-race", "bob@example.com", "viewer", alice.subject);
      const roles = await Promise.all([
        store.resolveRole("invite-race", bob),
        store.resolveRole("invite-race", bob),
        store.resolveRole("invite-race", bob),
      ]);
      expect(roles).toEqual(["viewer", "viewer", "viewer"]);
    });

    it("AC-1: a second invite for the same email updates its role", async () => {
      const store = harness.store();
      await store.resolveRole("reinvite", alice);
      await store.putInvite("reinvite", "carol@example.com", "editor", alice.subject);
      await store.putInvite("reinvite", "carol@example.com", "viewer", alice.subject);
      expect((await store.listAccess("reinvite")).invites.map((i) => i.role)).toEqual(["viewer"]);
    });

    it("0000094 REQ-001 AC-1: a re-invite moves the email after later invites (ADR-0110)", async () => {
      const store = harness.store();
      const pause = () => new Promise((resolve) => setTimeout(resolve, 5));
      await store.resolveRole("reorder", alice);
      await store.putInvite("reorder", "carol@example.com", "editor", alice.subject);
      await pause();
      await store.putInvite("reorder", "dave@example.com", "editor", alice.subject);
      await pause();
      await store.putInvite("reorder", "carol@example.com", "viewer", alice.subject);
      const invites = (await store.listAccess("reorder")).invites;
      expect(invites.map((i) => `${i.email}:${i.role}`)).toEqual(["dave@example.com:editor", "carol@example.com:viewer"]);
    });

    it("AC-1: an invite for a member's email changes that member's role", async () => {
      const store = harness.store();
      await store.resolveRole("promote", alice);
      await store.putInvite("promote", "bob@example.com", "viewer", alice.subject);
      expect(await store.resolveRole("promote", bob)).toBe("viewer");
      expect(await store.putInvite("promote", "Bob@Example.com", "editor", alice.subject)).toEqual({
        outcome: "role-changed",
        subject: "bob-sub",
      });
      expect(await store.resolveRole("promote", bob)).toBe("editor");
      expect((await store.listAccess("promote")).invites).toEqual([]);
    });

    it("0000068 REQ-001 AC-1: an invite with the member's current role reports unchanged", async () => {
      const store = harness.store();
      await store.resolveRole("same", alice);
      await store.putInvite("same", "bob@example.com", "editor", alice.subject);
      expect(await store.resolveRole("same", bob)).toBe("editor");
      expect(await store.putInvite("same", "BOB@example.com", "editor", alice.subject)).toEqual({
        outcome: "unchanged",
        subject: "bob-sub",
      });
      expect(await store.resolveRole("same", bob)).toBe("editor");
      expect((await store.listAccess("same")).invites).toEqual([]);
    });

    it("0000069 REQ-002 AC-1: a verified email fills an owner row that holds none", async () => {
      const store = harness.store();
      await store.resolveRole("late", { ...alice, email: "Alice@Example.com", emailVerified: false });
      expect((await store.listAccess("late")).members[0]?.email).toBeNull();
      expect(await store.resolveRole("late", { ...alice, email: "Alice@Example.com" })).toBe("owner");
      expect((await store.listAccess("late")).members[0]?.email).toBe("alice@example.com");
      expect(await store.putInvite("late", "alice@example.com", "viewer", alice.subject)).toEqual({
        outcome: "is-owner",
      });
    });

    it("0000069 REQ-002 AC-2: an unverified or over-long email leaves the stored email alone", async () => {
      const store = harness.store();
      await store.resolveRole("keep", alice);
      await store.resolveRole("keep", { ...alice, email: "other@example.com", emailVerified: false });
      expect((await store.listAccess("keep")).members[0]?.email).toBe("alice@example.com");
      const long = `${"a".repeat(250)}@x.io`;
      expect(await store.resolveRole("keep", { ...alice, email: long })).toBe("owner");
      expect((await store.listAccess("keep")).members[0]?.email).toBe("alice@example.com");
      // A first opener with an over-long email claims the canvas with no stored email.
      expect(await store.resolveRole("long", { ...alice, email: long })).toBe("owner");
      expect((await store.listAccess("long")).members[0]?.email).toBeNull();
    });

    it("0000083 REQ-001 AC-2: an email over 254 characters once lower-cased counts as none (ADR-0099)", async () => {
      const store = harness.store();
      const email = `${"\u0130".repeat(10)}@${"b".repeat(243)}`;
      expect(email.length).toBe(254);
      expect(await store.resolveRole("lower", { ...alice, email })).toBe("owner");
      expect((await store.listAccess("lower")).members[0]?.email).toBeNull();
    });

    it("AC-3: an invite for the owner's email changes nothing", async () => {
      const store = harness.store();
      await store.resolveRole("self", alice);
      expect(await store.putInvite("self", "alice@example.com", "viewer", alice.subject)).toEqual({
        outcome: "is-owner",
      });
      expect(await store.resolveRole("self", alice)).toBe("owner");
    });

    it("AC-3: an invite on an unknown canvas reports not-found", async () => {
      expect(await harness.store().putInvite("nowhere", "x@example.com", "editor", "a")).toEqual({
        outcome: "not-found",
      });
    });

    it("0000154 REQ-001 AC-1: a new-only invite creates an invite for a new email", async () => {
      const store = harness.store();
      await store.resolveRole("editor-new", alice);
      expect(
        await store.putInvite("editor-new", "Carol@Example.com", "viewer", bob.subject, { onlyNew: true }),
      ).toEqual({ outcome: "invited" });
      const [invite] = (await store.listAccess("editor-new")).invites;
      expect(invite).toMatchObject({ email: "carol@example.com", role: "viewer", invitedBy: "bob-sub" });
    });

    it("0000154 REQ-001 AC-2: a new-only invite changes no member and no invite", async () => {
      const store = harness.store();
      await store.resolveRole("editor-old", alice);
      await store.putInvite("editor-old", "bob@example.com", "viewer", alice.subject);
      await store.resolveRole("editor-old", bob);
      await store.putInvite("editor-old", "carol@example.com", "viewer", alice.subject);
      const onlyNew = { onlyNew: true };
      expect(await store.putInvite("editor-old", "BOB@example.com", "editor", bob.subject, onlyNew)).toEqual({
        outcome: "already-shared",
      });
      expect(await store.putInvite("editor-old", "carol@example.com", "editor", bob.subject, onlyNew)).toEqual({
        outcome: "already-shared",
      });
      expect(await store.putInvite("editor-old", "alice@example.com", "editor", bob.subject, onlyNew)).toEqual({
        outcome: "is-owner",
      });
      expect(await store.resolveRole("editor-old", bob)).toBe("viewer");
      const [invite] = (await store.listAccess("editor-old")).invites;
      expect(invite).toMatchObject({ email: "carol@example.com", role: "viewer", invitedBy: "alice-sub" });
    });

    it("withdraws an invite", async () => {
      const store = harness.store();
      await store.resolveRole("withdraw", alice);
      await store.putInvite("withdraw", "bob@example.com", "editor", alice.subject);
      expect(await store.deleteInvite("withdraw", "BOB@example.com")).toBe(true);
      expect(await store.deleteInvite("withdraw", "bob@example.com")).toBe(false);
      expect(await store.resolveRole("withdraw", bob)).toBeNull();
    });

    it("AC-2: removes a member and refuses to remove the owner", async () => {
      const store = harness.store();
      await store.resolveRole("remove", alice);
      await store.putInvite("remove", "bob@example.com", "editor", alice.subject);
      await store.resolveRole("remove", bob);
      expect(await store.removeMember("remove", "alice-sub")).toBe("is-owner");
      expect(await store.removeMember("remove", "bob-sub")).toBe("removed");
      expect(await store.removeMember("remove", "bob-sub")).toBe("not-found");
      expect(await store.resolveRole("remove", bob)).toBeNull();
      expect(await store.resolveRole("remove", alice)).toBe("owner");
    });

    if (harness.restart) {
      const restart = harness.restart;
      it("req-003 AC-3: an editor survives a restart", async () => {
        await harness.store().resolveRole("durable-editor", alice);
        await harness.store().putInvite("durable-editor", "bob@example.com", "editor", alice.subject);
        expect(await harness.store().resolveRole("durable-editor", bob)).toBe("editor");
        await restart();
        expect(await harness.store().resolveRole("durable-editor", bob)).toBe("editor");
        expect(await harness.store().resolveRole("durable-editor", alice)).toBe("owner");
      });
    }
  });

  if (harness.restart) {
    const restart = harness.restart;
    describe("req-003-canvas-owner: restart", () => {
      it("AC-3: the owner survives a restart and a non-member stays refused", async () => {
        await harness.store().resolveRole("durable", alice);
        await restart();
        expect(await harness.store().resolveRole("durable", alice)).toBe("owner");
        expect(await harness.store().resolveRole("durable", mallory)).toBeNull();
      });
    });
  }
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
    // Open several connections up front so concurrent calls really overlap in the database.
    await Promise.all(Array.from({ length: 4 }, () => storage.pool.query("select pg_sleep(0.02)")));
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
