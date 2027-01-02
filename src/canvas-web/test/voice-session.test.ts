// @vitest-environment node
// 0000219: two pages see each other's voice icons through the sync server (ADR-0218).
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer, type SyncServer } from "@event-storming/sync-server";
import { createTestKeys, type TestKeys } from "@event-storming/sync-server/testing";
import { connectCanvas, parseStatelessMessage, type CanvasSession } from "../src/session";

const ana = { sub: "voice-ana", email: "voice-ana@example.com", emailVerified: true, username: "ana.k" };
const ben = { sub: "voice-ben", email: "voice-ben@example.com", emailVerified: true, username: "ben" };

async function waitFor(condition: () => boolean, timeoutMs = 4000): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 20));
  }
  return condition();
}

describe("0000219 voice icons over a real sync server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const sessions: CanvasSession[] = [];

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [], logger: () => {} });
  });
  afterEach(() => {
    while (sessions.length > 0) sessions.pop()?.destroy();
  });
  afterAll(async () => {
    await server?.stop();
  });

  it("sends the voice spot in whole units, and the other page reads it with the verified full name", async () => {
    const mine = connectCanvas("voice-session", server.url, () => keys.sign(ana, { claims: { given_name: "Ana", family_name: "Kovač" } }));
    sessions.push(mine);
    expect(await waitFor(() => mine.access.state === "granted")).toBe(true);
    await server.accessStore.putInvite("voice-session", ben.email, "editor", ana.sub);
    const theirs = connectCanvas("voice-session", server.url, () => keys.sign(ben));
    sessions.push(theirs);
    expect(await waitFor(() => theirs.access.state === "granted")).toBe(true);
    expect(await waitFor(() => mine.self?.fullName === "Ana Kovač")).toBe(true);

    mine.setVoice?.({ x: 120.4, y: 80.6, heading: 361 });
    const seen = () => [...(theirs.peers?.().values() ?? [])].find((peer) => peer.user.id === ana.sub);
    expect(await waitFor(() => seen()?.voice !== null && seen()?.voice !== undefined)).toBe(true);
    expect(seen()?.voice).toEqual({ x: 120, y: 81, heading: 1 });
    expect(seen()?.user).toEqual({ id: ana.sub, name: "ana.k", fullName: "Ana Kovač" });

    // Leaving nearby voice clears the spot, so the icon goes.
    mine.setVoice?.(null);
    expect(await waitFor(() => seen()?.voice === null)).toBe(true);
  });

  it("reads a full name in the self message only when it passes the name rule", () => {
    expect(parseStatelessMessage(JSON.stringify({ type: "self", id: "s", name: "ana", role: "editor", fullName: "Ana" }))).toEqual({
      type: "self",
      self: { id: "s", name: "ana", role: "editor", fullName: "Ana" },
    });
    expect(parseStatelessMessage(JSON.stringify({ type: "self", id: "s", name: "ana", role: "editor", fullName: "a@b.c" }))).toEqual({
      type: "self",
      self: { id: "s", name: "ana", role: "editor" },
    });
  });
});
