// 0000207 row 1: the ticket client and the shared space of voice and chat (ADR-0213).
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  clampPoint,
  createProximityApi,
  createProximitySpace,
  PROXIMITY_MOVE_INTERVAL_MS,
  ProximityApiError,
  type ProximityApi,
} from "../src/proximity";
import { chatError, fakeJoinSpace } from "./fakeProximity";

afterEach(() => {
  vi.useRealTimers();
});

const TICKET = { url: "https://chat.example.test/", space: "canvas:abc", ticket: "t-1", expiresAt: "2026-12-30T12:00:00Z" };

function json(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** A ticket API that counts its calls and answers with tickets t-1, t-2, and so on. */
function countingApi(fail: number[] = []): ProximityApi & { calls: number } {
  const api = {
    calls: 0,
    async ticket() {
      api.calls += 1;
      const status = fail.shift();
      if (status !== undefined) throw new ProximityApiError(status);
      return { ...TICKET, url: "https://chat.example.test", ticket: `t-${api.calls}` };
    },
  };
  return api;
}

describe("0000207 proximity ticket client", () => {
  it("posts with the bearer token, and checks the answer", async () => {
    const calls: { url: string; init: RequestInit | undefined }[] = [];
    const api = createProximityApi("http://sync.test", "abc", () => "person-token", async (url, init) => {
      calls.push({ url: String(url), init });
      return json(201, TICKET);
    });
    expect(await api.ticket()).toEqual({ ...TICKET, url: "https://chat.example.test" });
    expect(calls[0]?.url).toBe("http://sync.test/api/v1/canvases/abc/proximity/ticket");
    expect(calls[0]?.init?.method).toBe("POST");
    expect(new Headers(calls[0]?.init?.headers).get("Authorization")).toBe("Bearer person-token");
  });

  it("reports a refusal, a failed call, and a bad answer by status", async () => {
    const answer = (response: Response | Error) =>
      createProximityApi("http://sync.test", "abc", () => "t", async () => {
        if (response instanceof Error) throw response;
        return response;
      }).ticket();
    await expect(answer(json(503, { error: "proximity-unavailable" }))).rejects.toMatchObject({ status: 503 });
    await expect(answer(new TypeError("offline"))).rejects.toMatchObject({ status: 0 });
    await expect(answer(json(201, { ...TICKET, url: "javascript:alert(1)" }))).rejects.toMatchObject({ status: 0 });
    await expect(answer(new Response("not json", { status: 201 }))).rejects.toMatchObject({ status: 0 });
  });

  it("clamps a point to the limit of the service", () => {
    expect(clampPoint({ x: 5e9, y: -5e9 })).toEqual({ x: 1e9, y: -1e9 });
    expect(clampPoint({ x: 12, y: -40 })).toEqual({ x: 12, y: -40 });
  });
});

describe("0000207 shared proximity space", () => {
  it("joins once for voice and chat, with the first ticket and the view centre", async () => {
    const fake = fakeJoinSpace();
    const api = countingApi();
    const space = createProximitySpace({ api, accessToken: () => "person-token", position: () => ({ x: 3e9, y: 7 }), joinSpace: fake.joinSpace });
    const changes: string[] = [];
    space.subscribe(() => changes.push(space.status()));
    const [a, b] = await Promise.all([space.connect(), space.connect()]);
    expect(a).toBe(b);
    expect(fake.chats).toHaveLength(1);
    expect(api.calls).toBe(1);
    const options = fake.chats[0]!.options;
    expect(options).toMatchObject({ url: "https://chat.example.test", space: "canvas:abc", position: { x: 1e9, y: 7 } });
    expect(await options.accessToken()).toBe("person-token");
    // A later join of the SDK asks for a new ticket.
    expect(await options.ticket?.()).toBe("t-2");
    expect(changes).toEqual(["joining", "on"]);
    // The space sends the view centre at once, and then each time it moves.
    expect(fake.chats[0]!.moves).toEqual([{ x: 1e9, y: 7 }]);
    space.move({ x: -2e9, y: 1 });
    expect(fake.chats[0]!.moves.at(-1)).toEqual({ x: -1e9, y: 1 });
    space.close();
  });

  it("follows the view while in the space", async () => {
    vi.useFakeTimers();
    const fake = fakeJoinSpace();
    let centre = { x: 10, y: 10 };
    const space = createProximitySpace({ api: countingApi(), accessToken: () => "t", position: () => centre, joinSpace: fake.joinSpace });
    await space.connect();
    await vi.advanceTimersByTimeAsync(PROXIMITY_MOVE_INTERVAL_MS * 2);
    expect(fake.chats[0]!.moves).toEqual([{ x: 10, y: 10 }]);
    centre = { x: 400, y: -20 };
    await vi.advanceTimersByTimeAsync(PROXIMITY_MOVE_INTERVAL_MS);
    expect(fake.chats[0]!.moves).toEqual([{ x: 10, y: 10 }, { x: 400, y: -20 }]);
    space.close();
    centre = { x: 0, y: 0 };
    await vi.advanceTimersByTimeAsync(PROXIMITY_MOVE_INTERVAL_MS * 2);
    expect(fake.chats[0]!.moves).toHaveLength(2);
  });

  it("says unavailable without the service, and tries again later", async () => {
    vi.useFakeTimers();
    const fake = fakeJoinSpace();
    const api = countingApi([503]);
    const space = createProximitySpace({ api, accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace, retryMs: 1000 });
    expect(await space.connect()).toBeNull();
    expect(space.status()).toBe("unavailable");
    await vi.advanceTimersByTimeAsync(1000);
    expect(space.status()).toBe("on");
    expect(fake.chats).toHaveLength(1);
  });

  it("stops for good after a refusal or a removal", async () => {
    const fake = fakeJoinSpace();
    const refused = createProximitySpace({ api: countingApi([403]), accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace });
    expect(await refused.connect()).toBeNull();
    expect(refused.status()).toBe("closed");

    const space = createProximitySpace({ api: countingApi(), accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace });
    await space.connect();
    const chat = fake.chats.at(-1)!;
    chat.emit("error", chatError("removed") as never);
    expect(space.status()).toBe("closed");
    expect(space.chat()).toBeNull();
    expect(chat.left).toBe(true);
    expect(await space.connect()).toBeNull();
  });

  it("joins again after the SDK closes the space", async () => {
    vi.useFakeTimers();
    const fake = fakeJoinSpace();
    const space = createProximitySpace({ api: countingApi(), accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace, retryMs: 500 });
    await space.connect();
    fake.chats[0]!.emit("status", "closed");
    expect(space.status()).toBe("unavailable");
    expect(space.chat()).toBeNull();
    await vi.advanceTimersByTimeAsync(500);
    expect(space.status()).toBe("on");
    expect(fake.chats).toHaveLength(2);
  });

  it("0000209: a full space and too many connections say so on a first join, and the page tries again", async () => {
    vi.useFakeTimers();
    for (const [code, status] of [
      ["space-full", "full"],
      ["too-many-connections", "too-many"],
      ["contract-mismatch", "mismatch"],
    ] as const) {
      const fake = fakeJoinSpace();
      fake.failNext(chatError(code));
      const space = createProximitySpace({ api: countingApi(), accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace, retryMs: 1000 });
      expect(await space.connect()).toBeNull();
      expect(space.status()).toBe(status);
      // A try that has not come yet keeps the reason.
      void space.connect();
      expect(space.status()).toBe(status);
      await vi.advanceTimersByTimeAsync(1000);
      expect(space.status()).toBe("on");
      space.close();
    }
  });

  it("0000209: on a rejoin, the cap comes from the error event after the SDK closes the space", async () => {
    vi.useFakeTimers();
    const fake = fakeJoinSpace();
    const space = createProximitySpace({ api: countingApi(), accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace, retryMs: 500 });
    await space.connect();
    const chat = fake.chats[0]!;
    chat.emit("status", "closed");
    chat.emit("error", chatError("space-full") as never);
    expect(space.status()).toBe("full");
    await vi.advanceTimersByTimeAsync(500);
    expect(space.status()).toBe("on");
    space.close();
  });

  it("a failed first join of the SDK counts as unavailable", async () => {
    const fake = fakeJoinSpace();
    fake.failNext(chatError("unreachable"));
    const space = createProximitySpace({ api: countingApi(), accessToken: () => "t", position: () => null, joinSpace: fake.joinSpace });
    expect(await space.connect()).toBeNull();
    expect(space.status()).toBe("unavailable");
    space.close();
    expect(space.status()).toBe("closed");
  });
});
