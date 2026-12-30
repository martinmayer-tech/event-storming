// 0000214: direct and group chat on a board, stored, with members only, and side spaces for voice (ADR-0216).
import { HocuspocusProvider } from "@hocuspocus/provider";
import { afterAll, afterEach, beforeAll, describe, expect, it } from "vitest";
import { conversationSpace } from "../src/conversationsApi";
import { MAX_GROUPS } from "../src/conversations";
import { createSyncServer } from "../src/index";
import type { ProximityClient } from "../src/proximity";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true, username: "olive" };
const ana: TestUser = { sub: "ana-sub", email: "ana@example.com", emailVerified: true, username: "ana" };
const bo: TestUser = { sub: "bo-sub", email: "bo@example.com", emailVerified: true, username: "bo" };
const cy: TestUser = { sub: "cy-sub", email: "cy@example.com", emailVerified: true, username: "cy" };
const stranger: TestUser = { sub: "stranger-sub", email: "stranger@example.com", emailVerified: true };
const SECRET = "sentinel-direct-text-0000214";

interface ConversationBody {
  id: string;
  kind: "direct" | "group";
  name: string;
  members: { id: string; kind: string; name: string }[];
  unread?: number;
  lastSeq?: number;
}
interface MessageBody {
  seq: number;
  at: string;
  from: { id: string; kind: string; name: string };
  text: string;
}

/** A proximity client that records tickets and removals, for the side spaces. */
function recordingProximity() {
  const tickets: { space: string; userId: string }[] = [];
  const removals: { space: string; userId: string }[] = [];
  const client: ProximityClient = {
    publicUrl: "https://chat.example.test",
    async ticket(space, userId) {
      tickets.push({ space, userId });
      return { ticket: `ticket-${tickets.length}`, expiresAt: new Date(Date.now() + 60_000).toISOString() };
    },
    remove(space, userId) {
      removals.push({ space, userId });
    },
    call: () => Promise.reject(new Error("not used")),
    close: async () => undefined,
  };
  return { client, tickets, removals };
}

describe("0000214 direct and group chat (ADR-0216)", () => {
  let server: SyncServer;
  let bare: SyncServer;
  let keys: TestKeys;
  let counter = 0;
  const proximity = recordingProximity();
  const providers: HocuspocusProvider[] = [];

  const fresh = (prefix: string) => `${prefix}-${(counter += 1)}`;
  const base = (canvasId: string) => `/api/v1/canvases/${canvasId}`;

  async function call(
    method: string,
    path: string,
    options: { user?: TestUser; token?: string; body?: unknown; to?: SyncServer } = {},
  ): Promise<Response> {
    const headers = new Headers();
    headers.set("Authorization", `Bearer ${options.token ?? (await keys.sign(options.user ?? owner))}`);
    let body: string | undefined;
    if (options.body !== undefined) {
      body = JSON.stringify(options.body);
      headers.set("Content-Type", "application/json");
    }
    return fetch(`http://127.0.0.1:${(options.to ?? server).port}${path}`, { method, headers, body });
  }

  async function json<T>(response: Response, status: number): Promise<T> {
    const text = await response.text();
    expect({ status: response.status, text }).toMatchObject({ status });
    return (text === "" ? undefined : JSON.parse(text)) as T;
  }

  async function board(...people: TestUser[]): Promise<string> {
    const canvasId = fresh("talk");
    await server.accessStore.resolveRole(canvasId, { subject: owner.sub, emailVerified: false });
    for (const person of people) {
      await json(await call("PUT", `${base(canvasId)}/invites/${person.email}`, { body: { role: "editor" } }), 200);
      await server.accessStore.resolveRole(canvasId, { subject: person.sub, email: person.email ?? "", emailVerified: true });
    }
    return canvasId;
  }

  async function direct(canvasId: string, from: TestUser, to: string): Promise<ConversationBody> {
    return json<ConversationBody>(await call("POST", `${base(canvasId)}/conversations/direct`, { user: from, body: { with: to } }), 200);
  }

  async function group(canvasId: string, name: string, members: string[]): Promise<ConversationBody> {
    return json<ConversationBody>(await call("POST", `${base(canvasId)}/groups`, { body: { name, members } }), 201);
  }

  async function post(canvasId: string, id: string, user: TestUser, text: string): Promise<MessageBody> {
    return json<MessageBody>(await call("POST", `${base(canvasId)}/conversations/${id}/messages`, { user, body: { text } }), 201);
  }

  async function list(canvasId: string, user: TestUser): Promise<ConversationBody[]> {
    return (await json<{ conversations: ConversationBody[] }>(await call("GET", `${base(canvasId)}/conversations`, { user }), 200)).conversations;
  }

  async function messages(canvasId: string, id: string, user: TestUser, query = ""): Promise<{ messages: MessageBody[]; cursor: number }> {
    return json(await call("GET", `${base(canvasId)}/conversations/${id}/messages${query}`, { user }), 200);
  }

  async function agent(canvasId: string, name: string): Promise<{ id: string; token: string }> {
    return json(await call("POST", `${base(canvasId)}/agent-tokens`, { body: { name, role: "editor" } }), 201);
  }

  async function open(canvasId: string, user: TestUser): Promise<{ pushes: unknown[] }> {
    const pushes: unknown[] = [];
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(user),
      onStateless: ({ payload }) => pushes.push(JSON.parse(payload)),
    });
    providers.push(provider);
    const deadline = Date.now() + 5000;
    while (!provider.isSynced && Date.now() < deadline) await new Promise((resolve) => setTimeout(resolve, 20));
    return { pushes };
  }

  async function until(check: () => boolean): Promise<void> {
    const deadline = Date.now() + 5000;
    while (!check()) {
      if (Date.now() > deadline) throw new Error("timed out");
      await new Promise((resolve) => setTimeout(resolve, 20));
    }
  }

  beforeAll(async () => {
    keys = await createTestKeys();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => undefined,
      proximity: proximity.client,
    });
    bare = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], logger: () => undefined });
  });

  afterEach(() => {
    while (providers.length > 0) providers.pop()?.destroy();
  });

  afterAll(async () => {
    await server?.stop();
    await bare?.stop();
  });

  it("a direct message reaches the other person later, with an unread count, and nobody else reads it", async () => {
    const canvasId = await board(ana, bo, cy);
    const pair = await direct(canvasId, ana, bo.sub);
    expect(pair).toMatchObject({ kind: "direct", members: expect.arrayContaining([expect.objectContaining({ id: bo.sub })]) });
    // The same pair from the other side is the same conversation.
    expect((await direct(canvasId, bo, ana.sub)).id).toBe(pair.id);
    const sent = await post(canvasId, pair.id, ana, ` ${SECRET} `);
    expect(sent).toMatchObject({ text: SECRET, from: { id: ana.sub, kind: "human", name: "ana" } });

    expect(await list(canvasId, bo)).toEqual([expect.objectContaining({ id: pair.id, unread: 1, lastSeq: sent.seq, name: "ana" })]);
    expect(await list(canvasId, ana)).toEqual([expect.objectContaining({ id: pair.id, unread: 0, name: "bo" })]);
    expect(await list(canvasId, cy)).toEqual([]);
    expect((await messages(canvasId, pair.id, bo)).messages.map((message) => message.text)).toEqual([SECRET]);

    // A third person, the owner, and a stranger all get 404, so the id tells them nothing.
    for (const user of [cy, owner]) {
      expect((await call("GET", `${base(canvasId)}/conversations/${pair.id}/messages`, { user })).status).toBe(404);
      expect((await call("POST", `${base(canvasId)}/conversations/${pair.id}/messages`, { user, body: { text: "x" } })).status).toBe(404);
    }
    expect((await call("GET", `${base(canvasId)}/conversations/${pair.id}/messages`, { user: stranger })).status).toBe(403);

    await json(await call("PUT", `${base(canvasId)}/conversations/${pair.id}/read`, { user: bo, body: { seq: sent.seq } }), 204);
    expect((await list(canvasId, bo))[0]?.unread).toBe(0);
  });

  it("reads pages after a cursor and refuses bad bodies and queries", async () => {
    const canvasId = await board(ana, bo);
    const pair = await direct(canvasId, ana, bo.sub);
    const first = await post(canvasId, pair.id, ana, "one");
    await post(canvasId, pair.id, bo, "two");
    expect((await messages(canvasId, pair.id, ana, `?after=${first.seq}`)).messages.map((message) => message.text)).toEqual(["two"]);
    expect((await messages(canvasId, pair.id, ana, "?limit=1")).messages.map((message) => message.text)).toEqual(["one"]);
    expect((await call("GET", `${base(canvasId)}/conversations/${pair.id}/messages?limit=0`, { user: ana })).status).toBe(400);
    expect((await call("GET", `${base(canvasId)}/conversations/${pair.id}/messages?x=1`, { user: ana })).status).toBe(400);
    expect((await call("POST", `${base(canvasId)}/conversations/${pair.id}/messages`, { user: ana, body: { text: "" } })).status).toBe(400);
    expect((await call("POST", `${base(canvasId)}/conversations/${pair.id}/messages`, { user: ana, body: { text: "x".repeat(501) } })).status).toBe(400);
    expect((await call("POST", `${base(canvasId)}/conversations/direct`, { user: ana, body: { with: ana.sub } })).status).toBe(400);
    expect((await call("POST", `${base(canvasId)}/conversations/direct`, { user: ana, body: { with: stranger.sub } })).status).toBe(400);
  });

  it("only the owner manages groups, members come from the board, and the push reaches members only", async () => {
    const canvasId = await board(ana, bo, cy);
    const anaPage = await open(canvasId, ana);
    const cyPage = await open(canvasId, cy);
    expect((await call("POST", `${base(canvasId)}/groups`, { user: ana, body: { name: "Mine", members: [ana.sub] } })).status).toBe(403);
    expect((await call("POST", `${base(canvasId)}/groups`, { body: { name: "Bad", members: [stranger.sub] } })).status).toBe(400);
    expect((await call("POST", `${base(canvasId)}/groups`, { body: { name: " ", members: [] } })).status).toBe(400);
    const facilitators = await group(canvasId, "Facilitators", [ana.sub, bo.sub]);
    expect(facilitators).toMatchObject({ kind: "group", name: "Facilitators" });
    expect((await call("POST", `${base(canvasId)}/groups`, { body: { name: "facilitators", members: [] } })).status).toBe(409);

    // The owner is no member, so the owner may manage the group but can't read it.
    expect((await call("GET", `${base(canvasId)}/conversations/${facilitators.id}/messages`)).status).toBe(404);
    const listed = await json<{ groups: ConversationBody[] }>(await call("GET", `${base(canvasId)}/groups`), 200);
    expect(listed.groups.map((entry) => entry.name)).toEqual(["Facilitators"]);
    expect((await call("GET", `${base(canvasId)}/groups`, { user: ana })).status).toBe(403);

    const sent = await post(canvasId, facilitators.id, bo, SECRET);
    await until(() => anaPage.pushes.some((push) => (push as { type?: string }).type === "conversation-message"));
    expect(anaPage.pushes).toContainEqual({ type: "conversation-message", conversationId: facilitators.id, message: sent });
    expect(JSON.stringify(cyPage.pushes)).not.toContain(SECRET);
  });

  it("a member who leaves a group leaves its voice and loses its messages, and a deleted group takes its messages", async () => {
    const canvasId = await board(ana, bo);
    const team = await group(canvasId, "Team", [ana.sub, bo.sub]);
    await post(canvasId, team.id, ana, "hello");
    proximity.removals.length = 0;
    const changed = await json<ConversationBody>(await call("PATCH", `${base(canvasId)}/groups/${team.id}`, { body: { name: "Core", members: [ana.sub] } }), 200);
    expect(changed).toMatchObject({ name: "Core", members: [expect.objectContaining({ id: ana.sub })] });
    expect(proximity.removals).toEqual([{ space: conversationSpace(team.id), userId: bo.sub }]);
    expect((await call("GET", `${base(canvasId)}/conversations/${team.id}/messages`, { user: bo })).status).toBe(404);
    await json(await call("DELETE", `${base(canvasId)}/groups/${team.id}`), 204);
    expect(await list(canvasId, ana)).toEqual([]);
    expect((await call("DELETE", `${base(canvasId)}/groups/${team.id}`)).status).toBe(404);
  });

  it("a board holds at most MAX_GROUPS groups", async () => {
    const canvasId = await board();
    for (let index = 0; index < MAX_GROUPS; index += 1) await group(canvasId, `Group ${index}`, []);
    expect((await call("POST", `${base(canvasId)}/groups`, { body: { name: "One more", members: [] } })).status).toBe(409);
  });

  it("a voice ticket goes to members only, names a side space, and tells the other members", async () => {
    const canvasId = await board(ana, bo, cy);
    const team = await group(canvasId, "Team", [ana.sub, bo.sub]);
    const boPage = await open(canvasId, bo);
    const ticket = await json<{ url: string; space: string; ticket: string }>(
      await call("POST", `${base(canvasId)}/conversations/${team.id}/ticket`, { user: ana }),
      201,
    );
    expect(ticket).toMatchObject({ url: "https://chat.example.test", space: conversationSpace(team.id) });
    expect(ticket.space.length).toBeLessThanOrEqual(128);
    expect(ticket.space).not.toContain(canvasId);
    expect(proximity.tickets.at(-1)).toEqual({ space: conversationSpace(team.id), userId: ana.sub });
    await until(() => boPage.pushes.some((push) => (push as { type?: string }).type === "conversation-voice"));
    expect(boPage.pushes).toContainEqual({ type: "conversation-voice", conversationId: team.id, name: "ana" });
    const before = proximity.tickets.length;
    expect((await call("POST", `${base(canvasId)}/conversations/${team.id}/ticket`, { user: cy })).status).toBe(404);
    expect(proximity.tickets.length).toBe(before);
    // Without the proximity service the route answers 503, and text chat still works.
    const quiet = fresh("quiet");
    await bare.accessStore.resolveRole(quiet, { subject: owner.sub, emailVerified: false });
    const solo = await json<ConversationBody>(await call("POST", `${base(quiet)}/groups`, { body: { name: "Solo", members: [owner.sub] }, to: bare }), 201);
    expect((await call("POST", `${base(quiet)}/conversations/${solo.id}/ticket`, { to: bare })).status).toBe(503);
    expect((await call("POST", `${base(quiet)}/conversations/${solo.id}/messages`, { to: bare, body: { text: "still here" } })).status).toBe(201);
  });

  it("a person removed from the board leaves every group and side space there, and gets no more tickets", async () => {
    const canvasId = await board(ana, bo);
    const team = await group(canvasId, "Team", [ana.sub, bo.sub]);
    const pair = await direct(canvasId, ana, bo.sub);
    proximity.removals.length = 0;
    await json(await call("DELETE", `${base(canvasId)}/members/${bo.sub}`), 204);
    await until(() => proximity.removals.length >= 2);
    expect(proximity.removals).toEqual(
      expect.arrayContaining([
        { space: conversationSpace(team.id), userId: bo.sub },
        { space: conversationSpace(pair.id), userId: bo.sub },
      ]),
    );
    const groups = await json<{ groups: ConversationBody[] }>(await call("GET", `${base(canvasId)}/groups`), 200);
    expect(groups.groups[0]?.members.map((member) => member.id)).toEqual([ana.sub]);
    expect((await call("POST", `${base(canvasId)}/conversations/${pair.id}/ticket`, { user: bo })).status).toBe(403);
    // The other person keeps the direct history.
    expect((await list(canvasId, ana)).map((entry) => entry.id)).toContain(pair.id);
  });

  it("an agent reads and posts only where it is a member, and gets no ticket and no group rights", async () => {
    const canvasId = await board(ana);
    const helper = await agent(canvasId, "Helper");
    const other = await agent(canvasId, "Other");
    const people = await json<{ people: { id: string; kind: string; name: string }[] }>(
      await call("GET", `${base(canvasId)}/conversations/people`, { user: ana }),
      200,
    );
    expect(people.people).toEqual(expect.arrayContaining([{ id: `agent:${helper.id}`, kind: "agent", name: "Helper" }]));
    expect(JSON.stringify(people)).not.toContain("@example.com");
    const team = await group(canvasId, "Bots", [ana.sub, `agent:${helper.id}`]);
    const sent = await json<MessageBody>(
      await call("POST", `${base(canvasId)}/conversations/${team.id}/messages`, { token: helper.token, body: { text: "from the agent" } }),
      201,
    );
    expect(sent.from).toEqual({ id: `agent:${helper.id}`, kind: "agent", name: "Helper" });
    expect((await call("GET", `${base(canvasId)}/conversations/${team.id}/messages`, { token: other.token })).status).toBe(404);
    expect((await call("POST", `${base(canvasId)}/conversations/${team.id}/messages`, { token: other.token, body: { text: "x" } })).status).toBe(404);
    expect((await call("POST", `${base(canvasId)}/conversations/${team.id}/ticket`, { token: helper.token })).status).toBe(403);
    expect((await call("GET", `${base(canvasId)}/groups`, { token: helper.token })).status).toBe(403);
    const pair = await json<ConversationBody>(
      await call("POST", `${base(canvasId)}/conversations/direct`, { token: helper.token, body: { with: ana.sub } }),
      200,
    );
    expect(pair.name).toBe("ana");
    // A revoked token leaves its groups.
    await json(await call("DELETE", `${base(canvasId)}/agent-tokens/${helper.id}`), 204);
    let members: string[] = [`agent:${helper.id}`];
    const deadline = Date.now() + 5000;
    while (members.includes(`agent:${helper.id}`) && Date.now() < deadline) {
      const groups = await json<{ groups: ConversationBody[] }>(await call("GET", `${base(canvasId)}/groups`), 200);
      members = groups.groups[0]?.members.map((member) => member.id) ?? [];
    }
    expect(members).toEqual([ana.sub]);
  });

  it("answers 404 for a known path with another method, and limits posts", async () => {
    const canvasId = await board(ana, bo);
    expect((await call("DELETE", `${base(canvasId)}/conversations`)).status).toBe(404);
    const pair = await direct(canvasId, ana, bo.sub);
    let limited = false;
    for (let index = 0; index < 12 && !limited; index += 1) {
      const response = await call("POST", `${base(canvasId)}/conversations/${pair.id}/messages`, { user: ana, body: { text: `n${index}` } });
      limited = response.status === 429;
    }
    expect(limited).toBe(true);
  });
});
