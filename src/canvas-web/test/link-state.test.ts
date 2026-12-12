import { addSticky } from "@event-storming/board-model";
import { WebSocketStatus } from "@hocuspocus/provider";
import { afterEach, beforeEach, describe, expect, it, vi, type Mock } from "vitest";
import * as Y from "yjs";
import { RenewalError } from "../src/auth";
import {
  HEARTBEAT_INTERVAL_MS,
  connectCanvas,
  type CanvasSession,
  type ProviderConfig,
  type ProviderLike,
  type TokenSource,
} from "../src/session";

type StubProvider = ProviderLike & {
  config: ProviderConfig;
  connect: Mock<() => Promise<void>>;
  disconnect: Mock<() => void>;
  authenticate: Mock<() => Promise<void>>;
  setAwarenessField: Mock<(key: string, value: unknown) => void>;
  destroy: Mock<() => void>;
};

interface Harness {
  session: CanvasSession;
  provider: StubProvider;
  target: EventTarget;
  status(raw: WebSocketStatus): void;
  /** Runs the provider's token call, as it does after each socket opens. */
  sendToken(): Promise<void>;
}

function open(getToken: TokenSource = async () => "token-a"): Harness {
  const target = new EventTarget();
  let provider: StubProvider | undefined;
  const session = connectCanvas("canvas-a", "ws://sync.test", getToken, {
    target,
    isOnline: () => true,
    createProvider(config) {
      const created: StubProvider = {
        config,
        connect: vi.fn(async () => {}),
        disconnect: vi.fn(() => {}),
        authenticate: vi.fn(async () => {}),
        setAwarenessField: vi.fn<(key: string, value: unknown) => void>(),
        destroy: vi.fn(() => {}),
      };
      provider = created;
      return created;
    },
  });
  if (!provider) throw new Error("expected a provider");
  const stub = provider;
  return {
    session,
    provider: stub,
    target,
    status: (raw) => stub.config.onStatus?.({ status: raw }),
    async sendToken() {
      const token = stub.config.token;
      if (typeof token !== "function") throw new Error("expected a token function");
      try {
        await token();
      } catch (error) {
        // The provider turns a failed token call into an authentication failure.
        stub.config.onAuthenticationFailed?.({
          reason: `Failed to get token during sendToken(): ${String(error)}`,
        });
      }
    },
  };
}

function connected(): Harness {
  const harness = open();
  harness.status(WebSocketStatus.Connecting);
  harness.status(WebSocketStatus.Connected);
  harness.provider.config.onAuthenticated?.({ scope: "read-write" });
  return harness;
}

let opened: CanvasSession[] = [];

beforeEach(() => {
  opened = [];
});

afterEach(() => {
  for (const session of opened) session.destroy();
  vi.useRealTimers();
});

function track(harness: Harness): Harness {
  opened.push(harness.session);
  return harness;
}

describe("req-001 link states", () => {
  it("AC-3: provider events map to connected, reconnecting, and offline", () => {
    const { session, status } = track(open());
    const seen: string[] = [];
    session.onStatus((next) => seen.push(next));
    expect(session.status).toBe("reconnecting");

    status(WebSocketStatus.Connecting);
    status(WebSocketStatus.Connected);
    expect(session.status).toBe("connected");

    // A repeated status is no new event.
    status(WebSocketStatus.Disconnected);
    status(WebSocketStatus.Disconnected);
    expect(session.status).toBe("reconnecting");

    // The first retry fails, so later retries count as offline.
    status(WebSocketStatus.Connecting);
    expect(session.status).toBe("reconnecting");
    status(WebSocketStatus.Disconnected);
    expect(session.status).toBe("offline");
    status(WebSocketStatus.Connecting);
    expect(session.status).toBe("offline");

    status(WebSocketStatus.Connected);
    expect(session.status).toBe("connected");
    expect(seen).toEqual(["connected", "reconnecting", "offline", "connected"]);
  });

  it("AC-3: the browser offline event shows offline at once", () => {
    const { session, target } = track(connected());
    target.dispatchEvent(new Event("offline"));
    expect(session.status).toBe("offline");
  });

  it("AC-3: the browser online event starts a reconnect at once", () => {
    const { provider, target } = track(open());
    expect(provider.connect).not.toHaveBeenCalled();
    target.dispatchEvent(new Event("online"));
    expect(provider.connect).toHaveBeenCalledTimes(1);
  });

  it("AC-3: the provider gets a 5 s backoff cap and a 10 s dead-link timeout", () => {
    const { provider } = track(open());
    expect(provider.config.maxDelay).toBe(5000);
    expect(provider.config.messageReconnectTimeout).toBe(10_000);
    expect(provider.config.name).toBe("canvas-a");
    expect(provider.config.url).toBe("ws://sync.test");
  });
});

describe("req-001 unsynced change count", () => {
  it("AC-3: counts local Yjs transactions since the server last acknowledged a sync", () => {
    const { session, provider, status } = track(connected());
    const counts: number[] = [];
    session.onUnsyncedChanges((count) => counts.push(count));
    status(WebSocketStatus.Disconnected);

    addSticky(session.doc, { text: "Order placed", x: 0, y: 0 });
    addSticky(session.doc, { text: "Payment taken", x: 0, y: 0 });
    expect(session.unsyncedChanges).toBe(2);

    // An update from the server is no local change.
    const remote = new Y.Doc();
    addSticky(remote, { text: "Remote", x: 0, y: 0 });
    Y.applyUpdate(session.doc, Y.encodeStateAsUpdate(remote), provider);
    expect(session.unsyncedChanges).toBe(2);

    status(WebSocketStatus.Connected);
    provider.config.onUnsyncedChanges?.({ number: 1 });
    expect(session.unsyncedChanges).toBe(2);
    provider.config.onUnsyncedChanges?.({ number: 0 });
    expect(session.unsyncedChanges).toBe(0);
    expect(counts).toEqual([1, 2, 0]);
  });
});

describe("req-001 heartbeat", () => {
  it("AC-3: updates an awareness heartbeat field every 4 s while connected", () => {
    vi.useFakeTimers();
    const { provider, status } = track(connected());
    expect(HEARTBEAT_INTERVAL_MS).toBe(4000);
    expect(HEARTBEAT_INTERVAL_MS).toBeLessThan(10_000 / 2);
    provider.setAwarenessField.mockClear();

    vi.advanceTimersByTime(4000);
    expect(provider.setAwarenessField).toHaveBeenCalledTimes(1);
    expect(provider.setAwarenessField.mock.calls[0]?.[0]).toBe("heartbeat");
    vi.advanceTimersByTime(8000);
    expect(provider.setAwarenessField).toHaveBeenCalledTimes(3);
    const beats = provider.setAwarenessField.mock.calls.map((call) => call[1]);
    expect(new Set(beats).size).toBe(3);

    // No heartbeat while the link is down.
    status(WebSocketStatus.Disconnected);
    vi.advanceTimersByTime(12_000);
    expect(provider.setAwarenessField).toHaveBeenCalledTimes(3);
  });
});

describe("req-001 token refusal and renewal", () => {
  it("AC-2: passes a fresh token to the provider on each connect", async () => {
    const getToken = vi.fn<TokenSource>(async () => "token-fresh");
    const { provider } = track(open(getToken));
    const token = provider.config.token;
    if (typeof token !== "function") throw new Error("expected a token function");
    expect(await token()).toBe("token-fresh");
    expect(getToken).toHaveBeenCalledWith({ forceRenewal: false });
  });

  it("AC-2: an invalid-token refusal keeps access and renews before it authenticates again", async () => {
    const getToken = vi.fn<TokenSource>(async () => "token-fresh");
    const { session, provider } = track(open(getToken));
    provider.config.onAuthenticated?.({ scope: "read-write" });

    provider.config.onAuthenticationFailed?.({ reason: "invalid-token" });

    expect(session.access).toEqual({ state: "granted", readOnly: false });
    expect(provider.disconnect).not.toHaveBeenCalled();
    expect(provider.authenticate).toHaveBeenCalledTimes(1);
    const token = provider.config.token;
    if (typeof token !== "function") throw new Error("expected a token function");
    await token();
    expect(getToken).toHaveBeenLastCalledWith({ forceRenewal: true });
  });

  it("AC-2: a refused renewal asks for a reload", async () => {
    const harness = track(
      open(async () => {
        throw new RenewalError(false, true);
      }),
    );
    harness.provider.config.onAuthenticated?.({ scope: "read-write" });
    await harness.sendToken();
    expect(harness.session.access).toEqual({ state: "denied", reason: "invalid-token" });
    expect(harness.provider.disconnect).toHaveBeenCalled();
  });

  it("AC-2: a renewal that fails while offline keeps the canvas and tries again on the next connect", async () => {
    let fail = true;
    const getToken = vi.fn<TokenSource>(async () => {
      if (fail) throw new RenewalError(true);
      return "token-fresh";
    });
    const harness = track(open(getToken));
    harness.status(WebSocketStatus.Connecting);
    harness.status(WebSocketStatus.Connected);
    harness.provider.config.onAuthenticated?.({ scope: "read-write" });

    await harness.sendToken();
    expect(harness.session.access).toEqual({ state: "granted", readOnly: false });
    expect(harness.session.status).toBe("offline");
    expect(harness.provider.disconnect).not.toHaveBeenCalled();

    fail = false;
    harness.target.dispatchEvent(new Event("online"));
    expect(harness.provider.authenticate).toHaveBeenCalled();
    await harness.sendToken();
    harness.provider.config.onAuthenticated?.({ scope: "read-write" });
    expect(harness.session.status).toBe("connected");
  });

  it("keeps a forbidden refusal until the page reloads", () => {
    const { session, provider, target } = track(open());
    provider.config.onAuthenticationFailed?.({ reason: "forbidden" });
    expect(session.access).toEqual({ state: "denied", reason: "forbidden" });
    expect(provider.disconnect).toHaveBeenCalledTimes(1);
    target.dispatchEvent(new Event("online"));
    expect(provider.connect).not.toHaveBeenCalled();
  });

  it("stops listening to the browser once destroyed", () => {
    const harness = open();
    harness.session.destroy();
    expect(harness.provider.destroy).toHaveBeenCalled();
    harness.target.dispatchEvent(new Event("online"));
    expect(harness.provider.connect).not.toHaveBeenCalled();
  });
});

describe("0000050 REQ-001 stopped session status (ADR-0066)", () => {
  it("AC-1: destroy tells each status listener stopped, and a late provider event leaves it", () => {
    const harness = connected();
    const heard: string[] = [];
    harness.session.onStatus((status) => heard.push(status));
    harness.session.destroy();
    expect(heard).toEqual(["stopped"]);
    expect(harness.session.status).toBe("stopped");

    harness.status(WebSocketStatus.Disconnected);
    expect(harness.session.status).toBe("stopped");
    expect(heard).toEqual(["stopped"]);
  });
});

describe("req-004 final refusal of an update", () => {
  // Quirk Q3: the provider rewrites a document close code to 1000, so only the reason counts.
  function refuseUpdate(provider: StubProvider): void {
    provider.config.onClose?.({ event: { code: 1000, reason: "invalid-update" } });
  }

  it("AC-2: an invalid-update close stops the provider and asks for a reload", () => {
    const { session, provider } = track(connected());
    refuseUpdate(provider);
    expect(session.access).toEqual({ state: "denied", reason: "invalid-update" });
    expect(provider.disconnect).toHaveBeenCalledTimes(1);
  });

  it("AC-2: the session never reconnects after an invalid-update close", () => {
    vi.useFakeTimers();
    const { provider, target } = track(connected());
    refuseUpdate(provider);
    target.dispatchEvent(new Event("online"));
    vi.advanceTimersByTime(HEARTBEAT_INTERVAL_MS * 3);
    expect(provider.connect).not.toHaveBeenCalled();
    expect(provider.authenticate).not.toHaveBeenCalled();
    expect(provider.setAwarenessField).not.toHaveBeenCalled();
  });

  it("AC-2: an ordinary close keeps access and lets the provider reconnect", () => {
    const { session, provider } = track(connected());
    provider.config.onClose?.({ event: { code: 1000, reason: "" } });
    expect(session.access).toEqual({ state: "granted", readOnly: false });
    expect(provider.disconnect).not.toHaveBeenCalled();
  });
});

describe("0000057 REQ-001 renewal retry (ADR-0073)", () => {
  /** A connected session whose renewals fail until the test lets them pass. */
  function failingRenewal() {
    const state = { fail: true };
    const getToken = vi.fn<TokenSource>(async () => {
      if (state.fail) throw new RenewalError(false);
      return "token-fresh";
    });
    const harness = track(open(getToken));
    harness.status(WebSocketStatus.Connecting);
    harness.status(WebSocketStatus.Connected);
    harness.provider.config.onAuthenticated?.({ scope: "read-write" });
    return { harness, state, getToken };
  }

  it("AC-1: an online failure that has not ended keeps the canvas and reads Offline", async () => {
    vi.useFakeTimers();
    const { harness } = failingRenewal();
    await harness.sendToken();
    expect(harness.session.access).toEqual({ state: "granted", readOnly: false });
    expect(harness.session.status).toBe("offline");
    expect(harness.provider.disconnect).not.toHaveBeenCalled();
  });

  it("AC-2: retries after 1 s, then 2 s, and a success reads Connected", async () => {
    vi.useFakeTimers();
    const { harness, state } = failingRenewal();
    await harness.sendToken();
    harness.provider.authenticate.mockClear();

    vi.advanceTimersByTime(999);
    expect(harness.provider.authenticate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(harness.provider.authenticate).toHaveBeenCalledTimes(1);

    await harness.sendToken();
    vi.advanceTimersByTime(1999);
    expect(harness.provider.authenticate).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(1);
    expect(harness.provider.authenticate).toHaveBeenCalledTimes(2);

    state.fail = false;
    await harness.sendToken();
    harness.provider.config.onAuthenticated?.({ scope: "read-write" });
    expect(harness.session.status).toBe("connected");
    vi.advanceTimersByTime(60_000);
    expect(harness.provider.authenticate).toHaveBeenCalledTimes(2);
  });

  it("AC-2: the wait stops growing at 30 s", async () => {
    vi.useFakeTimers();
    const { harness } = failingRenewal();
    await harness.sendToken();
    for (const wait of [1000, 2000, 4000, 8000, 16_000]) {
      vi.advanceTimersByTime(wait);
      await harness.sendToken();
    }
    harness.provider.authenticate.mockClear();
    vi.advanceTimersByTime(29_999);
    expect(harness.provider.authenticate).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(harness.provider.authenticate).toHaveBeenCalledTimes(1);
  });

  it("AC-3: a destroyed session stops retrying", async () => {
    vi.useFakeTimers();
    const { harness } = failingRenewal();
    await harness.sendToken();
    harness.provider.authenticate.mockClear();
    harness.session.destroy();
    vi.advanceTimersByTime(60_000);
    expect(harness.provider.authenticate).not.toHaveBeenCalled();
  });
});
