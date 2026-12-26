import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createPostgresStorage, type PostgresStorage } from "../src/storage";
import {
  createMemorySupportRequestStore,
  createPostgresSupportRequestStore,
  type NewSupportRequest,
  type SupportRequestStore,
} from "../src/supportRequests";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";

const removal: NewSupportRequest = {
  kind: "remove-owner",
  requester: "olive-sub",
  target: "otto-sub",
  role: null,
  inheritor: "adam-sub",
  reasons: "Otto left the company last month.",
};
const roleChange: NewSupportRequest = {
  kind: "change-owner-role",
  requester: "olive-sub",
  target: "oona-sub",
  role: "member",
  inheritor: null,
  reasons: "Oona only reads boards now.",
};

/** The rules that both support request stores keep (0000160). */
function storeContract(store: () => SupportRequestStore): void {
  it("stores a pending request and reads it back", async () => {
    const created = await store().create(removal);
    if (created === "request-pending") throw new Error("expected a request");
    expect(created).toMatchObject({ ...removal, status: "pending", decidedAt: null, note: null });
    expect(created.createdAt).toBeInstanceOf(Date);
    expect(await store().get(created.id)).toEqual(created);
    expect(await store().get("00000000-0000-4000-8000-000000000000")).toBeNull();
  });

  it("keeps one pending request per person", async () => {
    expect(await store().create(removal)).not.toBe("request-pending");
    expect(await store().create({ ...removal, requester: "other-sub" })).toBe("request-pending");
    expect(await store().create(roleChange)).not.toBe("request-pending");
    expect((await store().list("pending")).map((r) => r.target)).toEqual(["otto-sub", "oona-sub"]);
  });

  it("lets only the requester withdraw a pending request", async () => {
    const created = await store().create(roleChange);
    if (created === "request-pending") throw new Error("expected a request");
    expect(await store().withdraw(created.id, "otto-sub")).toBe("not-allowed");
    expect(await store().withdraw(created.id, "olive-sub")).toBe("withdrawn");
    expect(await store().get(created.id)).toBeNull();
    expect(await store().withdraw(created.id, "olive-sub")).toBe("not-found");
    // A withdrawn request leaves room for a new one.
    expect(await store().create(roleChange)).not.toBe("request-pending");
  });

  it("decides a pending request once, and frees the person for a new request", async () => {
    const created = await store().create(removal);
    if (created === "request-pending") throw new Error("expected a request");
    const decided = await store().decide(created.id, "declined", "Talk to Otto first.");
    if (typeof decided === "string") throw new Error("expected a request");
    expect(decided).toMatchObject({ status: "declined", note: "Talk to Otto first." });
    expect(decided.decidedAt).toBeInstanceOf(Date);
    expect(await store().decide(created.id, "approved", null)).toBe("decided");
    expect(await store().decide("00000000-0000-4000-8000-000000000000", "approved", null)).toBe("not-found");
    expect(await store().withdraw(created.id, "olive-sub")).toBe("decided");
    expect(await store().list("pending")).toEqual([]);
    expect((await store().list()).map((r) => r.status)).toEqual(["declined"]);
    expect(await store().create(removal)).not.toBe("request-pending");
  });
}

describe("0000160 support requests: memory", () => {
  let store: SupportRequestStore;
  beforeEach(() => {
    store = createMemorySupportRequestStore();
  });
  storeContract(() => store);
});

describeWithDatabase("0000160 support requests: postgres", () => {
  let storage: PostgresStorage;
  let store: SupportRequestStore;
  beforeEach(async () => {
    await resetDatabase(testDatabaseUrl ?? "");
    storage = createPostgresStorage({ databaseUrl: testDatabaseUrl ?? "", log: () => {} });
    await storage.start();
    store = createPostgresSupportRequestStore({ pool: storage.pool, log: () => {} });
  });
  afterEach(async () => {
    await storage.stop();
  });
  storeContract(() => store);

  it("refuses reasons outside the limits in the table too", async () => {
    await expect(store.create({ ...removal, reasons: "short" })).rejects.toThrow();
  });
});
