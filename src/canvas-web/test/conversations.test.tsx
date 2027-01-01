// 0000214: direct and group chat on the page: the hub, the Chat panel views, and the owner's groups (ADR-0216).
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ChatPanel } from "../src/ChatPanel";
import type { ChatPerson, Conversation, ConversationApi, ConversationMessage, ConversationSummary } from "../src/conversationApi";
import { ConversationApiError, createConversationApi } from "../src/conversationApi";
import { createConversationHub, parseConversationPush } from "../src/conversations";
import { GroupsSection } from "../src/GroupsSection";
import type { ProximitySpace } from "../src/proximity";

afterEach(cleanup);

const GROUP = "6f9b8c3e-1d2a-4b5c-8d9e-0a1b2c3d4e5f";
const PAIR = "7a9b8c3e-1d2a-4b5c-8d9e-0a1b2c3d4e5f";
const ana: ChatPerson = { id: "ana-sub", kind: "human", name: "Ana" };
const bo: ChatPerson = { id: "bo-sub", kind: "human", name: "Bo" };
const helper: ChatPerson = { id: "agent:t1", kind: "agent", name: "Helper" };

function message(seq: number, from: ChatPerson, text: string): ConversationMessage {
  return { seq, at: "2026-12-30T12:00:00.000Z", from, text };
}

/** A conversation API in memory, from Ana's side. */
function fakeApi() {
  const threads = new Map<string, ConversationMessage[]>([
    [GROUP, [message(1, bo, "Welcome to the group")]],
    [PAIR, []],
  ]);
  let seq = 10;
  const reads: [string, number][] = [];
  let groups: Conversation[] = [{ id: GROUP, kind: "group", name: "Facilitators", members: [ana, bo] }];
  const list = (): ConversationSummary[] => [
    { id: GROUP, kind: "group", name: "Facilitators", members: [ana, bo], unread: 1, lastSeq: 1, lastAt: null },
    ...(threads.get(PAIR)!.length > 0 || reads.length > 0
      ? [{ id: PAIR, kind: "direct" as const, name: "Bo", members: [ana, bo], unread: 0, lastSeq: seq, lastAt: null }]
      : []),
  ];
  const api: ConversationApi = {
    list: async () => list(),
    people: async () => [bo, helper],
    direct: async () => {
      reads.push([PAIR, 0]);
      return { id: PAIR, kind: "direct", name: "Bo", members: [ana, bo] };
    },
    messages: async (id, after = 0) => ({ messages: (threads.get(id) ?? []).filter((entry) => entry.seq > after), cursor: 0 }),
    send: async (id, text) => {
      if (text === "too fast") throw new ConversationApiError(429, "rate-limited");
      seq += 1;
      const sent = message(seq, ana, text);
      threads.get(id)?.push(sent);
      return sent;
    },
    markRead: async (id, upTo) => {
      reads.push([id, upTo]);
    },
    voice: () => ({ ticket: async () => Promise.reject(new Error("unused")) }),
    groups: async () => groups,
    createGroup: async (name, members) => {
      const made: Conversation = { id: PAIR, kind: "group", name, members: [ana, bo, helper].filter((person) => members.includes(person.id)) };
      groups = [...groups, made];
      return made;
    },
    updateGroup: async (id, patch) => {
      groups = groups.map((entry) => (entry.id === id ? { ...entry, ...(patch.name ? { name: patch.name } : {}) } : entry));
      return groups.find((entry) => entry.id === id)!;
    },
    deleteGroup: async (id) => {
      groups = groups.filter((entry) => entry.id !== id);
    },
  };
  return { api, reads, threads };
}

const downSpace: Pick<ProximitySpace, "status" | "chat" | "subscribe"> = {
  status: () => "unavailable",
  chat: () => null,
  subscribe: () => () => {},
};

describe("0000214 conversation hub (ADR-0216)", () => {
  it("merges a pushed message and its own copy once, and counts unread messages from others", async () => {
    const { api } = fakeApi();
    const hub = createConversationHub(api, () => ana.id);
    await hub.refresh();
    expect(hub.state().unread).toBe(1);
    hub.receive({ type: "conversation-message", conversationId: GROUP, message: message(2, bo, "Second") });
    expect(hub.state().unread).toBe(2);
    await hub.open(GROUP);
    expect(hub.state().unread).toBe(0);
    // The same message from the push and from the route shows once.
    hub.receive({ type: "conversation-message", conversationId: GROUP, message: message(2, bo, "Second") });
    await hub.open(GROUP);
    expect(hub.state().threads.get(GROUP)?.map((entry) => entry.seq)).toEqual([1, 2]);
    // Own messages never count as unread.
    hub.close(GROUP);
    hub.receive({ type: "conversation-message", conversationId: GROUP, message: message(3, ana, "Mine") });
    expect(hub.state().unread).toBe(0);
  });

  it("reads only conversation pushes, and drops a bad one", () => {
    expect(parseConversationPush('{"type":"conversations-changed"}')).toEqual({ type: "conversations-changed" });
    expect(parseConversationPush('{"type":"presence","actors":[]}')).toBeNull();
    expect(parseConversationPush(`{"type":"conversation-message","conversationId":"${GROUP}","message":{"seq":0}}`)).toBeNull();
    expect(parseConversationPush(`{"type":"conversation-voice","conversationId":"${GROUP}","name":"Bo"}`)).toEqual({
      type: "conversation-voice",
      conversationId: GROUP,
      name: "Bo",
    });
  });

  it("the client calls the routes with the token, and keeps only the schema's fields", async () => {
    const calls: { url: string; method: string; body: unknown }[] = [];
    const api = createConversationApi("https://sync.test", "b1", () => "token", async (input, init) => {
      calls.push({ url: String(input), method: init?.method ?? "GET", body: init?.body });
      return new Response(JSON.stringify({ seq: 4, at: "2026-12-30T12:00:00Z", from: { ...bo, extra: 1 }, text: "hi", stray: true }), { status: 201 });
    });
    expect(await api.send(GROUP, "hi")).toEqual({ seq: 4, at: "2026-12-30T12:00:00Z", from: bo, text: "hi" });
    expect(calls[0]).toEqual({ url: `https://sync.test/api/v1/canvases/b1/conversations/${GROUP}/messages`, method: "POST", body: '{"text":"hi"}' });
  });
});

describe("0000214 Chat panel with people and groups (ADR-0216)", () => {
  function renderPanel() {
    const fake = fakeApi();
    const hub = createConversationHub(fake.api, () => ana.id);
    render(<ChatPanel space={downSpace} position={() => null} hub={hub} me={() => ana.id} now={() => Date.parse("2026-12-30T12:01:00Z")} />);
    return { ...fake, hub };
  }

  it("shows the unread total on the button, and a group's thread while nearby chat is down", async () => {
    const { reads } = renderPanel();
    const toggle = await screen.findByRole("button", { name: /^Chat\s*1\s*unread message$/ });
    fireEvent.click(toggle);
    const panel = screen.getByRole("region", { name: "Chat" });
    fireEvent.click(within(panel).getByRole("button", { name: /^Groups\s*1\s*unread message$/ }));
    fireEvent.click(await within(panel).findByRole("button", { name: /Facilitators/ }));
    const log = await within(panel).findByRole("log", { name: "Messages with Facilitators" });
    await within(log).findByText("Welcome to the group");
    expect(within(panel).getByText("Only the members of this group read it: you and Bo.")).toBeTruthy();
    await waitFor(() => expect(reads).toContainEqual([GROUP, 1]));
    fireEvent.change(within(panel).getByLabelText("Message to Facilitators"), { target: { value: "Hello all" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    await within(log).findByText("Hello all");
    expect(within(log).getAllByText("You")).toHaveLength(1);
    fireEvent.change(within(panel).getByLabelText("Message to Facilitators"), { target: { value: "too fast" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    expect((await within(panel).findByRole("alert")).textContent).toBe("Too many messages. Wait a moment.");
  });

  it("starts a direct conversation with a person picked from the board", async () => {
    renderPanel();
    fireEvent.click(await screen.findByRole("button", { name: /^Chat/ }));
    const panel = screen.getByRole("region", { name: "Chat" });
    fireEvent.click(within(panel).getByRole("button", { name: "People" }));
    const select = within(panel).getByLabelText("Message someone on this board");
    await within(panel).findByRole("option", { name: "Helper (agent)" });
    fireEvent.change(select, { target: { value: bo.id } });
    fireEvent.click(within(panel).getByRole("button", { name: "Open" }));
    await within(panel).findByRole("log", { name: "Messages with Bo" });
    expect(within(panel).getByText("Only you and Bo read this conversation.")).toBeTruthy();
  });

  it("a voice start shows in the list and the thread", async () => {
    const { hub } = renderPanel();
    fireEvent.click(await screen.findByRole("button", { name: /^Chat/ }));
    const panel = screen.getByRole("region", { name: "Chat" });
    fireEvent.click(within(panel).getByRole("button", { name: /^Groups/ }));
    await within(panel).findByRole("button", { name: /Facilitators/ });
    act(() => hub.receive({ type: "conversation-voice", conversationId: GROUP, name: "Bo" }));
    expect(within(panel).getByText("Bo started voice")).toBeTruthy();
  });
});

describe("0000214 the owner's groups in Share (ADR-0216)", () => {
  it("makes a group from the people with access, and deletes one", async () => {
    const { api } = fakeApi();
    render(<GroupsSection api={api} me={ana.id} myName="Ana" />);
    await screen.findByText("Facilitators");
    fireEvent.click(screen.getByRole("button", { name: "New group" }));
    fireEvent.change(screen.getByLabelText("Group name"), { target: { value: "Scribes" } });
    fireEvent.click(screen.getByLabelText("Ana (you)"));
    fireEvent.click(screen.getByLabelText("Helper (agent)"));
    fireEvent.click(screen.getByRole("button", { name: "Make group" }));
    await screen.findByText("Group Scribes made");
    expect(screen.getByText("Ana, Helper")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete group Scribes" }));
    expect(screen.getByText("Delete Scribes and all its messages? You can't undo this.")).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete for good" }));
    await screen.findByText("Group Scribes deleted, with its messages");
  });
});

describe("0000229 REQ-004 AC-1: a conversation follows a rename (ADR-0234)", () => {
  it("shows the board's current name of the sender, not the name stored with the message", async () => {
    const fake = fakeApi();
    const hub = createConversationHub(fake.api, () => ana.id);
    const nameOf = (id: string) => (id === bo.id ? "bo-renamed" : undefined);
    render(<ChatPanel space={downSpace} position={() => null} hub={hub} me={() => ana.id} nameOf={nameOf} />);
    fireEvent.click(await screen.findByRole("button", { name: /^Chat/ }));
    const panel = screen.getByRole("region", { name: "Chat" });
    fireEvent.click(within(panel).getByRole("button", { name: /^Groups/ }));
    fireEvent.click(await within(panel).findByRole("button", { name: /Facilitators/ }));
    const log = await within(panel).findByRole("log", { name: "Messages with Facilitators" });
    await within(log).findByText("Welcome to the group");
    expect(within(log).getByText("bo-renamed")).toBeTruthy();
    expect(within(log).queryByText("Bo")).toBeNull();
  });
});
