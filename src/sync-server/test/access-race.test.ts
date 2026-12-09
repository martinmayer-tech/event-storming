import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterEach, describe, expect, it } from "vitest";
import { createMemoryAccessStore, createSyncServer, type AccessStore } from "../src/index";
import { createTestKeys, TEST_ORIGIN, type TestUser } from "./tokens";

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };
const editor: TestUser = { sub: "editor-sub", email: "editor@example.com", emailVerified: true };

async function waitFor(condition: () => boolean, timeoutMs: number): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return condition();
}

describe("req-004-sharing: removal during the token check", () => {
  const cleanup: Array<() => unknown> = [];

  afterEach(async () => {
    for (const step of cleanup.splice(0).reverse()) await step();
  });

  it("AC-2: a removal while the role lookup runs still closes the connection", async () => {
    const keys = await createTestKeys();
    const base = createMemoryAccessStore({ log: () => {} });
    let delayMs = 0;
    let lookupStarted = false;
    const store: AccessStore = {
      ...base,
      async resolveRole(canvasId, user) {
        lookupStarted = true;
        const role = await base.resolveRole(canvasId, user);
        if (delayMs) await new Promise((resolve) => setTimeout(resolve, delayMs));
        return role;
      },
    };
    const logs: Array<Record<string, unknown>> = [];
    const server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      accessStore: store,
      logger: (event) => {
        logs.push(event);
      },
    });
    cleanup.push(() => server.stop());

    const canvasId = "race-removal";
    const asUser = (user: TestUser) => ({
      subject: user.sub,
      email: user.email,
      emailVerified: true,
    });
    await base.resolveRole(canvasId, asUser(owner));
    await base.putInvite(canvasId, "editor@example.com", "editor", owner.sub);
    await base.resolveRole(canvasId, asUser(editor));

    delayMs = 300;
    let closed = false;
    const member = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(editor),
    });
    cleanup.push(() => member.destroy());
    member.on("close", () => {
      closed = true;
    });

    expect(await waitFor(() => lookupStarted, 2000)).toBe(true);
    await base.removeMember(canvasId, editor.sub);
    server.closeConnections(canvasId, editor.sub);

    expect(await waitFor(() => closed, 1500)).toBe(true);
    expect(logs).toContainEqual(
      expect.objectContaining({ event: "connection-closed", canvasId, reason: "access-changed" }),
    );
  });
});
