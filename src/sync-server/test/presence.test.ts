import { performance } from "node:perf_hooks";
import { HocuspocusProvider } from "@hocuspocus/provider";
import WebSocket from "ws";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { createSyncServer } from "../src/index";
import {
  REST_PRESENCE_MS,
  createPresenceRegistry,
  personName,
  type PresenceEntry,
} from "../src/presence";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;
type LogEvent = Record<string, unknown>;

const ada: TestUser = { sub: "ada-sub", email: "ada@example.com", emailVerified: true, username: "ada" };
const nameless: TestUser = { sub: "0123456789ab", email: "nameless@example.com", emailVerified: true };

const person = (id: string, name: string) => ({ kind: "human" as const, id, name });
const agent = (id: string, name: string) => ({ kind: "agent" as const, id, name });
const names = (actors: PresenceEntry[]) => actors.map((actor) => actor.name);

describe("req-001-presence-list: display names (U2)", () => {
  it("AC-1: a person reads the preferred_username", () => {
    expect(personName("ada-sub", "ada")).toBe("ada");
  });

  it("AC-1: a person with no preferred_username reads 'Person' and 8 subject characters", () => {
    expect(personName("0123456789ab", undefined)).toBe("Person 01234567");
    expect(personName("0123456789ab", "")).toBe("Person 01234567");
    expect(personName("0123456789ab", "   ")).toBe("Person 01234567");
  });

  it("security finding S-002: a preferred_username shaped as an email never shows", () => {
    expect(personName("0123456789ab", "ada@example.com")).toBe("Person 01234567");
  });

  it("AC-1: the server cuts a preferred_username over 64 characters to 64", () => {
    expect(personName("long-sub", "a".repeat(100))).toBe("a".repeat(64));
  });
});

describe("req-001-presence-list: presence registry (U2)", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("AC-2: two holds of one actor give one entry, and the actor leaves after the last release", () => {
    const changes: PresenceEntry[][] = [];
    const registry = createPresenceRegistry({ onChange: (_canvasId, actors) => changes.push(actors) });

    const first = registry.hold("c", person("ada-sub", "ada"));
    const second = registry.hold("c", person("ada-sub", "ada"));
    expect(names(registry.list("c"))).toEqual(["ada"]);
    expect(changes).toHaveLength(1);

    first();
    first();
    expect(names(registry.list("c"))).toEqual(["ada"]);
    second();
    expect(registry.list("c")).toEqual([]);
    expect(changes).toHaveLength(2);
    registry.stop();
  });

  it("0000211 REQ-002 AC-2: rename gives a present agent its new name and tells the board, and adds no one", () => {
    const changes: PresenceEntry[][] = [];
    const registry = createPresenceRegistry({ onChange: (_canvasId, actors) => changes.push(actors) });
    registry.hold("c", agent("t1", "Old bot"));
    registry.rename("c", agent("t1", "New bot"));
    expect(names(registry.list("c"))).toEqual(["New bot"]);
    expect(changes).toHaveLength(2);
    registry.rename("c", agent("t1", "New bot"));
    registry.rename("c", agent("t2", "Away bot"));
    registry.rename("other", agent("t1", "New bot"));
    expect(changes).toHaveLength(2);
    expect(registry.list("other")).toEqual([]);
  });

  it("AC-2: persons come first, then agents, each sorted by name and then by id", () => {
    const registry = createPresenceRegistry({ onChange: () => {} });
    registry.hold("c", agent("t2", "Summariser"));
    registry.hold("c", person("z-sub", "zoe"));
    registry.hold("c", agent("t1", "Archivist"));
    registry.hold("c", person("b-sub", "ada"));
    registry.hold("c", person("a-sub", "ada"));

    expect(registry.list("c").map(({ kind, id, name }) => ({ kind, id, name }))).toEqual([
      person("a-sub", "ada"),
      person("b-sub", "ada"),
      person("z-sub", "zoe"),
      agent("t1", "Archivist"),
      agent("t2", "Summariser"),
    ]);
    expect(registry.list("other")).toEqual([]);
    registry.stop();
  });

  it("AC-3: a REST caller stays at 59 s and leaves at 61 s, with a push at each change", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-10T10:00:00.000Z"));
    const changes: { canvasId: string; actors: PresenceEntry[] }[] = [];
    const registry = createPresenceRegistry({
      onChange: (canvasId, actors) => changes.push({ canvasId, actors }),
    });

    registry.touch("c", agent("t1", "Summariser"));
    expect(changes).toEqual([
      {
        canvasId: "c",
        actors: [{ kind: "agent", id: "t1", name: "Summariser", lastSeenAt: "2026-12-10T10:00:00.000Z" }],
      },
    ]);

    vi.advanceTimersByTime(59_000);
    expect(names(registry.list("c"))).toEqual(["Summariser"]);
    vi.advanceTimersByTime(2_000);
    expect(registry.list("c")).toEqual([]);
    expect(changes).toHaveLength(2);
    expect(changes[1]).toEqual({ canvasId: "c", actors: [] });
    expect(REST_PRESENCE_MS).toBe(60_000);
    registry.stop();
  });

  it("AC-3: a second call at 30 s keeps the caller present until 91 s", () => {
    vi.useFakeTimers();
    const changes: PresenceEntry[][] = [];
    const registry = createPresenceRegistry({ onChange: (_canvasId, actors) => changes.push(actors) });

    registry.touch("c", agent("t1", "Summariser"));
    vi.advanceTimersByTime(30_000);
    registry.touch("c", agent("t1", "Summariser"));
    vi.advanceTimersByTime(59_000);
    expect(names(registry.list("c"))).toEqual(["Summariser"]);
    expect(changes).toHaveLength(1);
    vi.advanceTimersByTime(2_000);
    expect(registry.list("c")).toEqual([]);
    expect(changes).toHaveLength(2);
    registry.stop();
  });

  it("AC-3: a REST touch outlives a released hold, and a hold outlives an expired touch", () => {
    vi.useFakeTimers();
    const registry = createPresenceRegistry({ onChange: () => {} });

    const release = registry.hold("c", agent("t1", "Summariser"));
    registry.touch("c", agent("t1", "Summariser"));
    release();
    expect(names(registry.list("c"))).toEqual(["Summariser"]);
    vi.advanceTimersByTime(61_000);
    expect(registry.list("c")).toEqual([]);

    const again = registry.hold("c", agent("t1", "Summariser"));
    registry.touch("c", agent("t1", "Summariser"));
    vi.advanceTimersByTime(61_000);
    expect(names(registry.list("c"))).toEqual(["Summariser"]);
    again();
    expect(registry.list("c")).toEqual([]);
    registry.stop();
  });
});

interface PresencePush {
  type: "presence";
  actors: PresenceEntry[];
}

/** A browser connection that records each presence push with its arrival time. */
interface Browser {
  provider: HocuspocusProvider;
  pushes: { push: PresencePush; at: number }[];
  next: (match: (actors: PresenceEntry[]) => boolean, from?: number, timeoutMs?: number) => Promise<{ at: number; index: number }>;
}

function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

describe("req-001-presence-list: presence push through createSyncServer (U2)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  const logs: LogEvent[] = [];
  const browsers: Browser[] = [];
  const sockets: WebSocket[] = [];
  let counter = 0;

  function fresh(prefix: string): string {
    counter += 1;
    return `presence-${prefix}-${counter}`;
  }

  function open(canvasId: string, user: TestUser): Browser {
    const pushes: Browser["pushes"] = [];
    const waiters = new Set<() => void>();
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(user),
      onStateless: ({ payload }) => {
        const message = JSON.parse(payload) as { type?: string };
        if (message.type !== "presence") return;
        pushes.push({ push: message as PresencePush, at: performance.now() });
        for (const wake of [...waiters]) wake();
      },
    });
    function next(
      match: (actors: PresenceEntry[]) => boolean,
      from = 0,
      timeoutMs = 3000,
    ): Promise<{ at: number; index: number }> {
      return new Promise((resolve, reject) => {
        const check = () => {
          for (let index = from; index < pushes.length; index += 1) {
            const entry = pushes[index];
            if (entry && match(entry.push.actors)) {
              waiters.delete(check);
              clearTimeout(timer);
              resolve({ at: entry.at, index });
              return;
            }
          }
        };
        const timer = setTimeout(() => {
          waiters.delete(check);
          reject(new Error("no matching presence push"));
        }, timeoutMs);
        waiters.add(check);
        check();
      });
    }
    const browser = { provider, pushes, next };
    browsers.push(browser);
    return browser;
  }

  async function call(method: string, path: string, token: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${token}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  }

  async function issue(canvasId: string, name: string): Promise<{ id: string; token: string }> {
    const response = await call("POST", `/api/v1/canvases/${canvasId}/agent-tokens`, await keys.sign(ada), {
      name,
      role: "editor",
    });
    expect(response.status).toBe(201);
    return (await response.json()) as { id: string; token: string };
  }

  function openStream(canvasId: string, token: string): { socket: WebSocket; opened: Promise<void> } {
    const socket = new WebSocket(`ws://127.0.0.1:${server.port}/api/v1/canvases/${canvasId}/events`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    sockets.push(socket);
    const opened = new Promise<void>((resolve, reject) => {
      socket.once("open", () => resolve());
      socket.once("error", reject);
    });
    return { socket, opened };
  }

  const only = (...expected: string[]) => (actors: PresenceEntry[]) =>
    JSON.stringify(names(actors)) === JSON.stringify(expected);

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => {
        logs.push(event);
      },
    });
  });

  afterEach(() => {
    while (browsers.length > 0) browsers.pop()?.provider.destroy();
    while (sockets.length > 0) sockets.pop()?.terminate();
  });

  afterAll(async () => {
    await server?.stop();
  });

  it("AC-1: a lone person sees only their own name, and no push or log holds the email", async () => {
    const canvasId = fresh("lone");
    const browser = open(canvasId, ada);

    await browser.next(only("ada"));
    const first = browser.pushes[0]?.push;
    expect(first).toEqual({
      type: "presence",
      actors: [{ kind: "human", id: ada.sub, name: "ada", lastSeenAt: expect.any(String) }],
    });
    expect(Number.isNaN(Date.parse(first?.actors[0]?.lastSeenAt ?? ""))).toBe(false);
    expect(JSON.stringify(browser.pushes)).not.toContain("example.com");
    expect(JSON.stringify(logs)).not.toContain("ada@example.com");
  });

  it("AC-1: a person with no preferred_username shows as 'Person 01234567'", async () => {
    const canvasId = fresh("nameless");
    const browser = open(canvasId, nameless);

    await browser.next(only("Person 01234567"));
    expect(JSON.stringify(browser.pushes)).not.toContain("nameless@example.com");
    expect(JSON.stringify(logs)).not.toContain("nameless@example.com");
  });

  it("AC-2: an agent stream joins after the person with an agent entry, and leaves within 500 ms", async () => {
    const canvasId = fresh("agent");
    const browser = open(canvasId, ada);
    await browser.next(only("ada"));
    const { id, token } = await issue(canvasId, "Summariser");

    const stream = openStream(canvasId, token);
    await stream.opened;
    const joined = await browser.next(only("ada", "Summariser"));
    const actors = browser.pushes[joined.index]?.push.actors ?? [];
    expect(actors.map(({ kind, id: actorId, name }) => ({ kind, id: actorId, name }))).toEqual([
      { kind: "human", id: ada.sub, name: "ada" },
      { kind: "agent", id, name: "Summariser" },
    ]);

    const closedAt = performance.now();
    stream.socket.close();
    const left = await browser.next(only("ada"), joined.index + 1);
    expect(left.at - closedAt).toBeLessThan(500);
  });

  it("AC-2: two Yjs connections of one person give one entry", async () => {
    const canvasId = fresh("twice");
    const first = open(canvasId, ada);
    await first.next(only("ada"));
    const second = open(canvasId, ada);

    await second.next(only("ada"));
    await new Promise((resolve) => setTimeout(resolve, 100));
    for (const { push } of [...first.pushes, ...second.pushes]) expect(names(push.actors)).toEqual(["ada"]);
  });

  it("AC-2: an agent join reaches the browser with p95 below 500 ms over 50 joins", async () => {
    const canvasId = fresh("p95");
    const browser = open(canvasId, ada);
    await browser.next(only("ada"));
    const { token } = await issue(canvasId, "Summariser");

    const samples: number[] = [];
    for (let round = 0; round < 50; round += 1) {
      const from = browser.pushes.length;
      const started = performance.now();
      const stream = openStream(canvasId, token);
      const joined = await browser.next(only("ada", "Summariser"), from);
      samples.push(joined.at - started);
      await stream.opened;
      stream.socket.close();
      await browser.next(only("ada"), joined.index + 1);
    }
    expect(percentile(samples, 95)).toBeLessThan(500);
  });

  it("AC-3: a REST call makes an agent present", async () => {
    const canvasId = fresh("rest");
    const browser = open(canvasId, ada);
    await browser.next(only("ada"));
    const { token } = await issue(canvasId, "Summariser");

    const response = await call("GET", `/api/v1/canvases/${canvasId}/stickies`, token);
    expect(response.status).toBe(200);
    await browser.next(only("ada", "Summariser"));
  });

  it("AC-3: an awareness state that claims the name 'Mallory' changes no entry", async () => {
    const canvasId = fresh("mallory");
    const browser = open(canvasId, ada);
    await browser.next(only("ada"));
    const forger = open(canvasId, ada);
    await forger.next(only("ada"));

    forger.provider.setAwarenessField("user", { name: "Mallory" });
    forger.provider.setAwarenessField("name", "Mallory");
    await new Promise((resolve) => setTimeout(resolve, 200));
    expect(JSON.stringify(browser.pushes)).not.toContain("Mallory");
    expect(names(browser.pushes.at(-1)?.push.actors ?? [])).toEqual(["ada"]);
  });
});
