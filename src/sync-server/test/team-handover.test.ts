import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryAccessStore, createPostgresAccessStore, type AccessStore, type AccessUser } from "../src/access";
import { createMemoryAgentTokenStore, createPostgresAgentTokenStore, type AgentTokenStore } from "../src/agentTokens";
import { createPostgresStorage, type PostgresStorage } from "../src/storage";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";

const leaver: AccessUser = { subject: "leaver-sub", email: "leaver@example.com", emailVerified: true };
const heir: AccessUser = { subject: "heir-sub", email: "heir@example.com", emailVerified: true };
const other: AccessUser = { subject: "other-sub", email: "other@example.com", emailVerified: true };

interface Stores {
  access: () => AccessStore;
  tokens: () => AgentTokenStore;
}

/** The handover rules that both stores keep (REQ-001 AC-3). */
function handOverContract(stores: Stores): void {
  it("AC-3: the heir owns every board the leaver owned, and the leaver leaves the rest", async () => {
    const access = stores.access();
    await access.resolveRole("leaver-1", leaver);
    await access.resolveRole("leaver-2", leaver);
    await access.resolveRole("other-1", other);
    await access.putInvite("other-1", "leaver@example.com", "editor", other.subject);
    await access.resolveRole("other-1", leaver);
    // The heir already edits one of the leaver's boards, so their row turns into owner.
    await access.putInvite("leaver-2", "heir@example.com", "editor", leaver.subject);
    await access.resolveRole("leaver-2", heir);

    const result = await access.handOver(leaver.subject, { subject: heir.subject, email: "heir@example.com" });
    expect(result.owned.sort()).toEqual(["leaver-1", "leaver-2"]);
    expect(result.left).toEqual(["other-1"]);

    for (const canvasId of ["leaver-1", "leaver-2"]) {
      const { members } = await access.listAccess(canvasId);
      expect(members.map((m) => [m.subject, m.role, m.email])).toEqual([[heir.subject, "owner", "heir@example.com"]]);
      expect(await access.resolveRole(canvasId, heir)).toBe("owner");
    }
    const { members } = await access.listAccess("other-1");
    expect(members.map((m) => m.subject)).toEqual([other.subject]);
    expect(await access.resolveRole("other-1", leaver)).toBeNull();
  });

  it("changes nothing for a person with no boards", async () => {
    const access = stores.access();
    await access.resolveRole("other-2", other);
    expect(await access.handOver("nobody", { subject: heir.subject, email: null })).toEqual({ owned: [], left: [] });
    expect((await access.listAccess("other-2")).members.map((m) => m.subject)).toEqual([other.subject]);
  });
  it("0000159 AC-3: counts the boards a person owns, and lets a person with none leave without an heir", async () => {
    const access = stores.access();
    await access.resolveRole("count-1", leaver);
    await access.resolveRole("count-2", other);
    await access.putInvite("count-2", "leaver@example.com", "viewer", other.subject);
    await access.resolveRole("count-2", leaver);
    expect(await access.ownedBoards(leaver.subject)).toBe(1);
    expect(await access.ownedBoards(heir.subject)).toBe(0);

    // With no heir, the person leaves the boards they joined and keeps the boards they own.
    const result = await access.handOver(leaver.subject, null);
    expect(result).toEqual({ owned: ["count-1"], left: ["count-2"] });
    expect(await access.ownedBoards(leaver.subject)).toBe(1);
    expect((await access.listAccess("count-2")).members.map((m) => m.subject)).toEqual([other.subject]);
  });


  it("revokes every active token that one person created, on any canvas", async () => {
    const access = stores.access();
    const tokens = stores.tokens();
    await access.resolveRole("tok-1", leaver);
    await access.resolveRole("tok-2", other);
    const mine = await tokens.issue({ canvasId: "tok-1", name: "Mine", role: "editor", createdBy: leaver.subject });
    const theirs = await tokens.issue({ canvasId: "tok-2", name: "Theirs", role: "viewer", createdBy: other.subject });
    const revoked = await tokens.revokeCreatedBy(leaver.subject);
    expect(revoked).toEqual([{ tokenId: mine.token.id, canvasIds: ["tok-1"] }]);
    expect(await tokens.verify(mine.secret)).toBeNull();
    expect(await tokens.verify(theirs.secret)).not.toBeNull();
    expect(await tokens.revokeCreatedBy(leaver.subject)).toEqual([]);
  });
}

describe("team handover: memory", () => {
  let access: AccessStore;
  let tokens: AgentTokenStore;
  beforeEach(() => {
    access = createMemoryAccessStore({ log: () => {} });
    tokens = createMemoryAgentTokenStore({ log: () => {} });
  });
  handOverContract({ access: () => access, tokens: () => tokens });
});

describeWithDatabase("team handover: postgres", () => {
  let storage: PostgresStorage;
  let access: AccessStore;
  let tokens: AgentTokenStore;
  beforeEach(async () => {
    await resetDatabase(testDatabaseUrl ?? "");
    storage = createPostgresStorage({ databaseUrl: testDatabaseUrl ?? "", log: () => {} });
    await storage.start();
    access = createPostgresAccessStore({ pool: storage.pool, log: () => {} });
    tokens = createPostgresAgentTokenStore({ pool: storage.pool, log: () => {} });
  });
  afterEach(async () => {
    await storage.stop();
  });
  handOverContract({ access: () => access, tokens: () => tokens });
});
