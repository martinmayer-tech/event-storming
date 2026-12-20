// 0000025 REQ-002: voice signalling over Hocuspocus stateless messages (ADR-0036).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { MAX_VOICE_PEOPLE, VOICE_RATE_LIMIT } from "../src/voice";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";
import { WAIT_LIMIT_MS } from "./limits";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const viewer: TestUser = { sub: "viewer-sub", email: "viewer@example.com", emailVerified: true, username: "victor" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true, username: "sam" };
const SENTINEL = "sentinel-voice-signal-0000025";

interface VoicePushBody {
  type: string;
  self?: string;
  peers?: { peerId: string; name: string; x: number; y: number }[];
  from?: string;
  signal?: unknown;
  error?: string;
}

async function waitFor(condition: () => boolean, timeoutMs = WAIT_LIMIT_MS): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (condition()) return true;
    await new Promise((resolve) => setTimeout(resolve, 10));
  }
  return condition();
}

describe("0000025 REQ-002 voice signalling (ADR-0036)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let counter = 0;
  const providers: HocuspocusProvider[] = [];
  const logs: Record<string, unknown>[] = [];

  const fresh = (prefix: string) => `${prefix}-${(counter += 1)}`;

  interface Client {
    provider: HocuspocusProvider;
    pushes: VoicePushBody[];
    send: (message: unknown) => void;
    last: (type: string) => VoicePushBody | undefined;
  }

  async function connect(canvasId: string, token: string | (() => Promise<string>)): Promise<Client> {
    const pushes: VoicePushBody[] = [];
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token,
      onStateless: ({ payload }) => {
        const body = JSON.parse(payload) as VoicePushBody;
        if (body.type.startsWith("voice-")) pushes.push(body);
      },
    });
    providers.push(provider);
    expect(await waitFor(() => provider.isSynced)).toBe(true);
    return {
      provider,
      pushes,
      send: (message) => provider.sendStateless(typeof message === "string" ? message : JSON.stringify(message)),
      last: (type) => pushes.filter((push) => push.type === type).at(-1),
    };
  }

  async function claim(canvasId: string, user: TestUser = owner): Promise<void> {
    await server.accessStore.resolveRole(canvasId, { subject: user.sub, emailVerified: false });
  }

  const voiceLogs = () => logs.filter((event) => event.event === "voice-dropped");

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
    });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: a join pushes the roster to people in voice on that canvas only", async () => {
    const canvasId = fresh("voice-join");
    const otherCanvas = fresh("voice-other");
    await claim(canvasId);
    await claim(otherCanvas, stranger);
    await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);

    const olive = await connect(canvasId, () => keys.sign(owner));
    const victor = await connect(canvasId, () => keys.sign(viewer));
    const sam = await connect(otherCanvas, () => keys.sign(stranger));

    olive.send({ type: "voice-join", x: 0, y: 0 });
    expect(await waitFor(() => olive.last("voice-roster") !== undefined)).toBe(true);
    expect(olive.last("voice-roster")?.peers).toEqual([]);

    victor.send({ type: "voice-join", x: 10, y: 20 });
    expect(await waitFor(() => (olive.last("voice-roster")?.peers ?? []).length === 1)).toBe(true);
    expect(await waitFor(() => victor.last("voice-roster") !== undefined)).toBe(true);
    const oliveId = olive.last("voice-roster")?.self;
    const victorId = victor.last("voice-roster")?.self;
    expect(oliveId).toMatch(/^[0-9a-f-]{36}$/);
    expect(victorId).toMatch(/^[0-9a-f-]{36}$/);
    expect(olive.last("voice-roster")?.peers).toEqual([{ peerId: victorId, name: "victor", x: 10, y: 20 }]);
    expect(victor.last("voice-roster")?.peers).toEqual([{ peerId: oliveId, name: "olive", x: 0, y: 0 }]);

    await new Promise((resolve) => setTimeout(resolve, 100));
    expect(sam.pushes).toEqual([]);
  });

  it("AC-2: relays a signal to the named peer, and pushes a move and a close", async () => {
    const canvasId = fresh("voice-relay");
    await claim(canvasId);
    await server.accessStore.putInvite(canvasId, viewer.email ?? "", "viewer", owner.sub);
    const olive = await connect(canvasId, () => keys.sign(owner));
    const victor = await connect(canvasId, () => keys.sign(viewer));
    olive.send({ type: "voice-join", x: 0, y: 0 });
    victor.send({ type: "voice-join", x: 5, y: 5 });
    expect(await waitFor(() => (olive.last("voice-roster")?.peers ?? []).length === 1)).toBe(true);
    expect(await waitFor(() => (victor.last("voice-roster")?.peers ?? []).length === 1)).toBe(true);
    const oliveId = olive.last("voice-roster")?.self;
    const victorId = victor.last("voice-roster")?.self;

    const signal = { description: { type: "offer", sdp: "v=0" } };
    olive.send({ type: "voice-signal", to: victorId, signal });
    expect(await waitFor(() => victor.last("voice-signal") !== undefined)).toBe(true);
    expect(victor.last("voice-signal")).toEqual({ type: "voice-signal", from: oliveId, signal });
    expect(olive.last("voice-signal")).toBeUndefined();

    victor.send({ type: "voice-move", x: 300, y: 400 });
    expect(await waitFor(() => olive.last("voice-roster")?.peers?.[0]?.x === 300)).toBe(true);
    expect(olive.last("voice-roster")?.peers).toEqual([{ peerId: victorId, name: "victor", x: 300, y: 400 }]);

    victor.provider.destroy();
    expect(await waitFor(() => (olive.last("voice-roster")?.peers ?? [1]).length === 0)).toBe(true);
  });

  it("AC-3: refuses agents, unknown peers, large signals, a full canvas, and a flood, with no body in a log", async () => {
    const canvasId = fresh("voice-limits");
    await claim(canvasId);
    const issued = await fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/${canvasId}/agent-tokens`, {
      method: "POST",
      headers: { Authorization: `Bearer ${await keys.sign(owner)}`, "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Helper", role: "editor" }),
    });
    const agentToken = ((await issued.json()) as { token: string }).token;

    const agent = await connect(canvasId, agentToken);
    agent.send({ type: "voice-join", x: 0, y: 0 });
    expect(await waitFor(() => agent.last("voice-error") !== undefined)).toBe(true);
    expect(agent.last("voice-error")).toEqual({ type: "voice-error", error: "voice-refused" });
    expect(agent.last("voice-roster")).toBeUndefined();

    const olive = await connect(canvasId, () => keys.sign(owner));
    olive.send({ type: "voice-signal", to: "peer-x", signal: { sdp: SENTINEL } });
    expect(await waitFor(() => voiceLogs().some((e) => e.reason === "not-in-voice"))).toBe(true);
    olive.send({ type: "voice-join", x: 0, y: 0 });
    expect(await waitFor(() => olive.last("voice-roster") !== undefined)).toBe(true);
    olive.send({ type: "voice-signal", to: "peer-x", signal: { sdp: SENTINEL } });
    olive.send({ type: "voice-signal", to: "peer-x", signal: { sdp: `${SENTINEL}${"x".repeat(17 * 1024)}` } });
    olive.send(`not json ${SENTINEL}`);
    expect(await waitFor(() => ["unknown-peer", "too-large", "bad-message"].every((r) => voiceLogs().some((e) => e.reason === r)))).toBe(
      true,
    );
    for (const event of voiceLogs()) {
      expect(Object.keys(event).sort()).toEqual(["canvasId", "event", "reason"]);
      expect(event.canvasId).toBe(canvasId);
    }

    // Fill the canvas to 50 people in voice, then try one more.
    const crowd: Client[] = [olive];
    for (let i = 1; i < MAX_VOICE_PEOPLE; i += 1) {
      const client = await connect(canvasId, () => keys.sign(owner));
      client.send({ type: "voice-join", x: i, y: 0 });
      crowd.push(client);
    }
    expect(await waitFor(() => (olive.last("voice-roster")?.peers ?? []).length === MAX_VOICE_PEOPLE - 1, 15000)).toBe(true);
    const late = await connect(canvasId, () => keys.sign(owner));
    late.send({ type: "voice-join", x: 0, y: 0 });
    expect(await waitFor(() => late.last("voice-error") !== undefined)).toBe(true);
    expect(late.last("voice-error")).toEqual({ type: "voice-error", error: "voice-full" });

    // A flood past 100 messages in 10 s is dropped and logged once.
    const flooder = crowd[1] as Client;
    for (let i = 0; i <= VOICE_RATE_LIMIT; i += 1) flooder.send({ type: "voice-move", x: i, y: 1 });
    expect(await waitFor(() => voiceLogs().some((e) => e.reason === "rate-limited"))).toBe(true);
    expect(JSON.stringify(logs)).not.toContain(SENTINEL);
  }, 30000);
});
