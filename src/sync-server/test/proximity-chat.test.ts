// 0000207 row 3: the numbers of the agent chat cursor over the ids of the proximity service (ADR-0213).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { ProximityFault } from "../src/proximity";
import {
  CHAT_NUMBERS_TTL_MS,
  CHAT_RATE_LIMIT,
  CHAT_RATE_WINDOW_MS,
  ChatFault,
  createProximityChat,
  MAX_CHAT_MESSAGES,
} from "../src/proximityChat";

interface Message {
  id: string;
  at: string;
  from: { kind: "person" | "agent"; id: string; name: string };
  text: string;
  position: { x: number; y: number };
}

const AGENT = { kind: "agent" as const, id: "token-1", name: "Helper" };

/** A fake `call` over one list of messages for each space. */
function fakeService() {
  const spaces = new Map<string, Message[]>();
  let next = 0;
  let status: number | null = null;
  let fail = false;
  const call = async (method: string, path: string, body?: unknown): Promise<Response> => {
    if (fail) throw new ProximityFault("proximity-unavailable");
    if (status !== null) return new Response("{}", { status });
    const space = decodeURIComponent(path.split("/")[0] ?? "");
    if (method === "GET") return Response.json({ messages: spaces.get(space) ?? [] });
    const sent = body as { agent: { id: string; name: string }; text: string; position: { x: number; y: number } };
    const message = say(space, { kind: "agent", ...sent.agent }, sent.text, sent.position);
    return Response.json(message, { status: 201 });
  };
  function say(space: string, from: Message["from"], text: string, position = { x: 0, y: 0 }): Message {
    next += 1;
    const message = { id: `id-${String(next).padStart(4, "0")}`, at: new Date(next * 1000).toISOString(), from, text, position };
    spaces.set(space, [...(spaces.get(space) ?? []), message]);
    return message;
  }
  return {
    call,
    say,
    drop: (space: string, count: number) => spaces.set(space, (spaces.get(space) ?? []).slice(count)),
    clear: () => spaces.clear(),
    setStatus: (value: number | null) => (status = value),
    setFail: (value: boolean) => (fail = value),
  };
}

describe("0000207 row 3: proximity chat numbers (ADR-0213)", () => {
  it("0000209: sends an agent named like an email as Agent, because the service hides that only for people", async () => {
    const service = fakeService();
    const chat = createProximityChat({ client: service });
    const sent = await chat.send("a", { kind: "agent", id: "token-2", name: "bot@example.com" }, { text: "hi", x: 0, y: 0 });
    expect(sent.actor.name).toBe("Agent");
    expect((await chat.list("a", 0)).messages[0]?.actor).toEqual({ kind: "agent", id: "token-2", name: "Agent" });
    expect((await chat.send("a", AGENT, { text: "again", x: 0, y: 0 })).actor.name).toBe("Helper");
  });

  it("numbers ids in the order of the service, and keeps each number", async () => {
    const service = fakeService();
    const chat = createProximityChat({ client: service });
    service.say("canvas:a", { kind: "person", id: "sub-1", name: "Ada" }, "first");
    const sent = await chat.send("a", AGENT, { text: "second", x: 1, y: 2 });
    // The post numbers the space first, so the person's earlier message takes number 1 and the post number 2.
    expect(sent).toMatchObject({ seq: 2, actor: AGENT, text: "second", x: 1, y: 2 });
    const page = await chat.list("a", 0);
    expect(page.messages.map(({ seq, text }) => [seq, text])).toEqual([
      [1, "first"],
      [2, "second"],
    ]);
    expect(page.messages[0]?.actor).toEqual({ kind: "human", id: "sub-1", name: "Ada" });
    expect(page.cursor).toBe(2);
    expect((await chat.list("a", 2)).messages).toEqual([]);
    service.say("canvas:a", { kind: "person", id: "sub-1", name: "" }, "third");
    const later = await chat.list("a", 2);
    // A person without a name shown by the service, such as one whose name is an email, reads as Someone.
    expect(later.messages.map(({ seq, actor }) => [seq, actor.name])).toEqual([[3, "Someone"]]);
  });

  it("lists an agent's post after the earlier messages of people, and still posts when that read fails", async () => {
    const service = fakeService();
    let failReads = false;
    const client = {
      call: async (method: string, path: string, body?: unknown) => {
        if (failReads && method === "GET") return new Response("{}", { status: 503 });
        return service.call(method, path, body);
      },
    };
    const chat = createProximityChat({ client });
    service.say("canvas:a", { kind: "person", id: "sub-1", name: "Ada" }, "from the page");
    await chat.send("a", AGENT, { text: "from the agent", x: 0, y: 0 });
    expect((await chat.list("a", 0)).messages.map(({ text }) => text)).toEqual(["from the page", "from the agent"]);
    failReads = true;
    const sent = await chat.send("a", AGENT, { text: "while reads fail", x: 0, y: 0 });
    expect(sent).toMatchObject({ seq: 3, text: "while reads fail" });
  });

  it("shares one counter between canvases, so a cursor never goes back", async () => {
    const service = fakeService();
    const chat = createProximityChat({ client: service });
    await chat.send("a", AGENT, { text: "on a", x: 0, y: 0 });
    await chat.send("b", AGENT, { text: "on b", x: 0, y: 0 });
    expect((await chat.list("a", 0)).cursor).toBe(2);
    expect((await chat.list("b", 1)).messages.map(({ seq }) => seq)).toEqual([2]);
    // An empty canvas gives the counter as its cursor.
    expect(await chat.list("c", 0)).toEqual({ messages: [], cursor: 2 });
  });

  it("drops the numbers of messages the service dropped, and of canvases with none left", async () => {
    const service = fakeService();
    const chat = createProximityChat({ client: service });
    for (let i = 0; i < 3; i += 1) service.say("canvas:a", { kind: "person", id: "p", name: "P" }, `m${i}`);
    await chat.list("a", 0);
    service.drop("canvas:a", 2);
    expect((await chat.list("a", 0)).messages.map(({ seq }) => seq)).toEqual([3]);
    service.clear();
    expect(await chat.list("a", 0)).toEqual({ messages: [], cursor: 3 });
    expect(chat.size()).toBe(0);
  });

  it("forgets a canvas that nobody touched for a day", async () => {
    const service = fakeService();
    let now = 0;
    const chat = createProximityChat({ client: service, now: () => now });
    await chat.send("old", AGENT, { text: "x", x: 0, y: 0 });
    now = CHAT_NUMBERS_TTL_MS;
    await chat.send("new", AGENT, { text: "y", x: 0, y: 0 });
    expect(chat.size()).toBe(1);
  });

  it("filters near a point, and treats a cursor above every number as 0", async () => {
    const service = fakeService();
    const chat = createProximityChat({ client: service });
    await chat.send("a", AGENT, { text: "near", x: 100, y: 0 });
    await chat.send("a", AGENT, { text: "far", x: 1500, y: 0 });
    expect((await chat.list("a", 0, { x: 0, y: 0 })).messages.map(({ text }) => text)).toEqual(["near"]);
    expect((await chat.list("a", 50)).messages).toHaveLength(2);
  });

  it("turns refusals and outages into faults, and checks the body first", async () => {
    const service = fakeService();
    const chat = createProximityChat({ client: service });
    await expect(chat.send("a", AGENT, { text: " ", x: 0, y: 0 })).rejects.toEqual(new ChatFault("invalid-body"));
    await expect(chat.send("a", AGENT, { text: "x", x: Number.NaN, y: 0 })).rejects.toEqual(new ChatFault("invalid-body"));
    for (const [status, code] of [
      [429, "rate-limited"],
      [400, "invalid-body"],
      [500, "proximity-unavailable"],
      [404, "proximity-unavailable"],
    ] as const) {
      service.setStatus(status);
      await expect(chat.send("a", AGENT, { text: "x", x: 0, y: 0 })).rejects.toHaveProperty("code", code);
    }
    service.setStatus(503);
    await expect(chat.list("a", 0)).rejects.toHaveProperty("code", "proximity-unavailable");
    service.setStatus(null);
    service.setFail(true);
    await expect(chat.list("a", 0)).rejects.toHaveProperty("code", "proximity-unavailable");
  });

  it("refuses an answer of a bad shape", async () => {
    const chat = createProximityChat({ client: { call: async () => Response.json({ messages: [{ id: 1 }] }) } });
    await expect(chat.list("a", 0)).rejects.toHaveProperty("code", "proximity-unavailable");
  });

  it("keeps the message limits of the service: 200 messages, 24 hours, 500 characters, and 10 in 10 s", () => {
    // The pinned service has these defaults, and the app list of the stack overrides none of them.
    const apps = JSON.parse(readFileSync(path.resolve(import.meta.dirname, "../../../deploy/proximity/apps.json"), "utf8")) as {
      apps: Record<string, Record<string, unknown>>;
    };
    expect(apps.apps["event-storming"]).not.toHaveProperty("messages");
    expect([MAX_CHAT_MESSAGES, CHAT_NUMBERS_TTL_MS, CHAT_RATE_LIMIT, CHAT_RATE_WINDOW_MS]).toEqual([200, 86_400_000, 10, 10_000]);
  });
});
