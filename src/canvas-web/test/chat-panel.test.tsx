// 0000024 REQ-002: the chat panel, the chat client, and the chat push (ADR-0035).
import {
  act,
  cleanup,
  fireEvent,
  render,
  screen,
  waitFor,
  within,
} from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../src/ChatPanel";
import {
  ChatApiError,
  createChatApi,
  type ChatApi,
  type ChatMessage,
  type ChatPage,
} from "../src/chatApi";
import { parseStatelessMessage, type ConnectionStatus } from "../src/session";

afterEach(cleanup);

const AT = "2026-12-11T10:00:00.000Z";
const ADA = { kind: "human" as const, id: "sub-ada", name: "ada" };
const BOT = {
  kind: "agent" as const,
  id: "7d6f1c1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f",
  name: "Helper",
};

function message(
  seq: number,
  overrides: Partial<ChatMessage> = {},
): ChatMessage {
  return {
    seq,
    at: AT,
    actor: ADA,
    text: `message ${seq}`,
    x: 0,
    y: 0,
    ...overrides,
  };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

/** A fake chat route. `page` answers each GET. `post` answers each POST. */
function fakeRoute(
  page: ChatPage,
  post: (body: { text: string; x: number; y: number }) => Response,
) {
  const requests: {
    method: string;
    url: URL;
    auth: string | null;
    body?: unknown;
  }[] = [];
  const doFetch = vi.fn(
    async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = new URL(String(input));
      const method = init?.method ?? "GET";
      const body =
        typeof init?.body === "string"
          ? (JSON.parse(init.body) as { text: string; x: number; y: number })
          : undefined;
      requests.push({
        method,
        url,
        auth: new Headers(init?.headers).get("Authorization"),
        body,
      });
      if (method === "POST" && body) return post(body);
      return jsonResponse(200, page);
    },
  );
  return {
    api: createChatApi(
      "http://sync.test",
      "canvas-a",
      () => "token-a",
      doFetch,
    ),
    requests,
  };
}

/** A fake push channel, as `session.onChat` gives it. */
function fakePush() {
  const listeners = new Set<(message: ChatMessage) => void>();
  return {
    onChat: (listener: (message: ChatMessage) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    push: (value: ChatMessage) => {
      for (const listener of listeners) listener(value);
    },
    size: () => listeners.size,
  };
}

function openPanel(): HTMLElement {
  fireEvent.click(screen.getByRole("button", { name: "Chat" }));
  return screen.getByRole("region", { name: "Chat" });
}

describe("0000024 REQ-002 chat push parsing", () => {
  it("keeps a valid chat push and drops bad ones", () => {
    const valid = message(3, { actor: BOT, x: 300, y: 400 });
    expect(
      parseStatelessMessage(JSON.stringify({ type: "chat", message: valid })),
    ).toEqual({ type: "chat", message: valid });
    const bad = [
      { ...valid, text: "" },
      { ...valid, text: "a".repeat(501) },
      { ...valid, text: "nul\u0000" },
      { ...valid, x: 1e11 },
      { ...valid, seq: 0 },
      { ...valid, at: "not a time" },
      { ...valid, actor: { kind: "robot", id: "x", name: "x" } },
      { ...valid, actor: { ...ADA, name: "n".repeat(65) } },
    ];
    for (const value of bad) {
      expect(
        parseStatelessMessage(JSON.stringify({ type: "chat", message: value })),
        JSON.stringify(value),
      ).toBeNull();
    }
    // Extra fields drop out.
    const extra = { ...valid, html: "<b>x</b>" };
    expect(
      parseStatelessMessage(JSON.stringify({ type: "chat", message: extra })),
    ).toEqual({ type: "chat", message: valid });
  });
});

describe("0000024 REQ-002 chat panel (ADR-0035)", () => {
  it("AC-1: an empty canvas shows the empty log and the note", async () => {
    const { api, requests } = fakeRoute({ messages: [], cursor: 0 }, () =>
      jsonResponse(500, {}),
    );
    render(<ChatPanel api={api} viewCentre={() => ({ x: 12.4, y: -7.6 })} />);
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("No messages nearby")).toBeTruthy(),
    );
    expect(
      within(panel).getByText(
        "Everyone on this canvas can read chat. This panel shows messages sent near your view.",
      ),
    ).toBeTruthy();
    const log = within(panel).getByRole("log", { name: "Chat messages" });
    expect(log.getAttribute("aria-live")).toBe("polite");
    expect(requests[0]?.url.pathname).toBe("/api/v1/canvases/canvas-a/chat");
    expect(requests[0]?.url.searchParams.get("x")).toBe("12.4");
    expect(requests[0]?.url.searchParams.get("y")).toBe("-7.6");
    expect(requests[0]?.auth).toBe("Bearer token-a");
  });

  it("AC-2: near pushes show, far and malformed ones do not, and agents carry a label", async () => {
    const { api } = fakeRoute(
      { messages: [message(1, { text: "earlier" })], cursor: 1 },
      () => jsonResponse(500, {}),
    );
    const channel = fakePush();
    render(
      <ChatPanel
        api={api}
        onChat={channel.onChat}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("earlier")).toBeTruthy(),
    );
    expect(channel.size()).toBe(1);

    act(() => {
      channel.push(message(2, { actor: BOT, text: "near by", x: 300, y: 400 }));
      channel.push(message(3, { text: "far off", x: 5000, y: 0 }));
      // A repeat of a shown message keeps one row.
      channel.push(message(2, { actor: BOT, text: "near by", x: 300, y: 400 }));
    });
    const rows = within(panel).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("earlier"),
      expect.stringContaining("near by"),
    ]);
    expect(within(rows[1] as HTMLElement).getByText("Helper")).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText("Agent")).toBeTruthy();
    expect(within(rows[0] as HTMLElement).queryByText("Agent")).toBeNull();
    expect(within(panel).queryByText("far off")).toBeNull();

    fireEvent.click(screen.getByRole("button", { name: "Chat" }));
    expect(channel.size()).toBe(0);
  });

  it("AC-3: Enter sends from the view centre, Shift+Enter adds a line, and a 429 keeps the text", async () => {
    let answer: (body: { text: string; x: number; y: number }) => Response = (
      body,
    ) =>
      jsonResponse(201, message(1, { text: body.text, x: body.x, y: body.y }));
    const { api, requests } = fakeRoute({ messages: [], cursor: 0 }, (body) =>
      answer(body),
    );
    render(<ChatPanel api={api} viewCentre={() => ({ x: 120, y: -40 })} />);
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("No messages nearby")).toBeTruthy(),
    );

    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "first line" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(requests.filter((r) => r.method === "POST")).toHaveLength(0);

    fireEvent.change(box, { target: { value: "  hello there  " } });
    fireEvent.keyDown(box, { key: "Enter" });
    await waitFor(() =>
      expect(within(panel).getByText("hello there")).toBeTruthy(),
    );
    const post = requests.find((r) => r.method === "POST");
    expect(post?.body).toEqual({ text: "hello there", x: 120, y: -40 });
    expect(post?.auth).toBe("Bearer token-a");
    expect(box.value).toBe("");

    answer = () => jsonResponse(429, { error: "rate-limited" });
    fireEvent.change(box, { target: { value: "too fast" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(within(panel).getByRole("alert").textContent).toBe(
        "Too many messages. Wait a moment.",
      ),
    );
    expect(box.value).toBe("too fast");

    answer = () => jsonResponse(400, { error: "invalid-body" });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(within(panel).getByRole("alert").textContent).toBe(
        "Message is empty or too long",
      ),
    );

    answer = () => jsonResponse(503, {});
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    await waitFor(() =>
      expect(within(panel).getByRole("alert").textContent).toBe(
        "Chat is unavailable",
      ),
    );
  });

  it("refuses an empty text without a request, and reads a failed load", async () => {
    const failing = vi.fn(async () =>
      jsonResponse(500, { error: "server-error" }),
    );
    const api = createChatApi(
      "http://sync.test",
      "canvas-a",
      () => "token-a",
      failing,
    );
    render(<ChatPanel api={api} viewCentre={() => ({ x: 0, y: 0 })} />);
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByRole("alert").textContent).toBe(
        "Chat is unavailable",
      ),
    );
    failing.mockClear();
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    expect(within(panel).getByRole("alert").textContent).toBe(
      "Message is empty or too long",
    );
    expect(failing).not.toHaveBeenCalled();
  });

  it("the client checks the shapes it reads", async () => {
    const bad = createChatApi(
      "http://sync.test",
      "c",
      () => "t",
      async () => jsonResponse(200, { messages: [{ seq: "1" }], cursor: 0 }),
    );
    await expect(bad.listChat({})).rejects.toEqual(
      new ChatApiError(0, "bad-shape"),
    );
    const refused = createChatApi(
      "http://sync.test",
      "c",
      () => "t",
      async () => jsonResponse(429, { error: "rate-limited" }),
    );
    await expect(refused.sendChat("hi", { x: 0, y: 0 })).rejects.toEqual(
      new ChatApiError(429, "rate-limited"),
    );
  });
});

describe("0000029 req-002-chat-step: the send event", () => {
  it("AC-1 and AC-2: an accepted message calls onSend with no argument, and a refused one does not", async () => {
    let status = 201;
    const { api } = fakeRoute({ messages: [], cursor: 0 }, (body) =>
      status === 201
        ? jsonResponse(201, message(1, { text: body.text }))
        : jsonResponse(status, { error: "rate-limited" }),
    );
    const onSend = vi.fn();
    render(
      <ChatPanel
        api={api}
        viewCentre={() => ({ x: 0, y: 0 })}
        onSend={onSend}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("No messages nearby")).toBeTruthy(),
    );
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;

    status = 429;
    fireEvent.change(box, { target: { value: "too fast" } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    await waitFor(() => expect(within(panel).getByRole("alert")).toBeTruthy());
    expect(onSend).not.toHaveBeenCalled();

    status = 201;
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    await waitFor(() => expect(onSend).toHaveBeenCalledTimes(1));
    expect(onSend).toHaveBeenCalledWith();
  });
});

describe("0000039 REQ-001 chat length counter (ADR-0053)", () => {
  function setUp() {
    const { api, requests } = fakeRoute({ messages: [], cursor: 0 }, () =>
      jsonResponse(500, {}),
    );
    render(<ChatPanel api={api} viewCentre={() => ({ x: 0, y: 0 })} />);
    const panel = openPanel();
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    const describedBy = () =>
      (box.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent ?? "");
    return { panel, box, describedBy, requests };
  }

  it("AC-1: counts code points of the trimmed draft", () => {
    const { panel, box, describedBy } = setUp();
    expect(within(panel).getByText("500 characters left")).toBeTruthy();
    // 496 letters, two emoji of two code units each, and outer spaces: 498 code points after the trim.
    fireEvent.change(box, { target: { value: `  ${"a".repeat(496)}😀🎉  ` } });
    expect(within(panel).getByText("2 characters left")).toBeTruthy();
    expect(box.getAttribute("aria-invalid")).toBe("false");
    expect(box.hasAttribute("maxlength")).toBe(false);
    expect(describedBy()).toContain("2 characters left");
  });

  it("AC-2: a draft over the limit reads invalid", () => {
    const { panel, box } = setUp();
    fireEvent.change(box, { target: { value: "b".repeat(501) } });
    expect(within(panel).getByText("1 character over")).toBeTruthy();
    expect(box.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(box, { target: { value: "b".repeat(499) } });
    expect(within(panel).getByText("1 character left")).toBeTruthy();
    expect(box.getAttribute("aria-invalid")).toBe("false");
  });

  it("AC-3: the error links to the field, and Send makes no request", () => {
    const { panel, box, describedBy, requests } = setUp();
    fireEvent.change(box, { target: { value: "c".repeat(510) } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    expect(within(panel).getByRole("alert").textContent).toBe(
      "Message is empty or too long",
    );
    expect(describedBy()).toEqual([
      "Everyone on this canvas can read chat. This panel shows messages sent near your view.",
      "10 characters over",
      "Message is empty or too long",
    ]);
    expect(requests.filter((r) => r.method === "POST")).toHaveLength(0);
  });
});

/** A fake link status channel, as `session.onStatus` gives it. */
function fakeStatus() {
  const listeners = new Set<(status: ConnectionStatus) => void>();
  return {
    onStatus: (listener: (status: ConnectionStatus) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    set: (status: ConnectionStatus) => {
      for (const listener of [...listeners]) listener(status);
    },
  };
}

describe("0000054 REQ-001 chat catch-up after a reconnect (ADR-0070)", () => {
  it("AC-1: an open panel lists after its highest seq near the view centre, and adds the missed messages", async () => {
    const pages: ChatPage[] = [
      { messages: [message(1, { text: "before the gap" })], cursor: 1 },
      {
        messages: [
          message(2, { text: "in the gap" }),
          message(3, { text: "also in the gap" }),
        ],
        cursor: 3,
      },
    ];
    const listChat = vi.fn(
      async () => pages.shift() ?? { messages: [], cursor: 0 },
    );
    const api: ChatApi = { listChat, sendChat: vi.fn() };
    const status = fakeStatus();
    render(
      <ChatPanel
        api={api}
        onStatus={status.onStatus}
        viewCentre={() => ({ x: 5, y: 6 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("before the gap")).toBeTruthy(),
    );

    act(() => status.set("reconnecting"));
    expect(listChat).toHaveBeenCalledTimes(1);
    act(() => status.set("connected"));
    await waitFor(() =>
      expect(within(panel).getByText("also in the gap")).toBeTruthy(),
    );
    // ADR-0096: the catch-up lists with no after cursor, so the reset check can see a restart.
    expect(listChat).toHaveBeenLastCalledWith({ near: { x: 5, y: 6 } });
    expect(
      within(panel)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringContaining("before the gap"),
      expect.stringContaining("in the gap"),
      expect.stringContaining("also in the gap"),
    ]);
  });

  it("AC-2: a closed panel sends no list request on a reconnect", () => {
    const listChat = vi.fn(async () => ({ messages: [], cursor: 0 }));
    const status = fakeStatus();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onStatus={status.onStatus}
        viewCentre={() => null}
      />,
    );
    act(() => status.set("connected"));
    expect(listChat).not.toHaveBeenCalled();
  });
});

describe("0000060 REQ-001 chat reset after a server restart (ADR-0076)", () => {
  const LATER = "2026-12-11T11:00:00.000Z";
  const shownBefore = [
    message(1, { text: "old one" }),
    message(2, { text: "old two" }),
    message(3, { text: "old three" }),
  ];

  it("AC-1: a reset push replaces the old rows and lists chat again", async () => {
    const pages: ChatPage[] = [
      { messages: shownBefore, cursor: 3 },
      {
        messages: [
          message(1, { at: LATER, text: "new one" }),
          message(2, { at: LATER, text: "new two" }),
        ],
        cursor: 2,
      },
    ];
    const listChat = vi.fn(
      async () => pages.shift() ?? { messages: [], cursor: 0 },
    );
    const channel = fakePush();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onChat={channel.onChat}
        viewCentre={() => ({ x: 7, y: 8 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("old three")).toBeTruthy(),
    );

    act(() => channel.push(message(2, { at: LATER, text: "new two" })));
    await waitFor(() =>
      expect(within(panel).getByText("new one")).toBeTruthy(),
    );
    expect(listChat).toHaveBeenLastCalledWith({ near: { x: 7, y: 8 } });
    expect(
      within(panel)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringContaining("new one"),
      expect.stringContaining("new two"),
    ]);
  });

  it("AC-1: a push with a lower seq and a later time marks a reset", async () => {
    const shown = [
      message(4, { text: "old four" }),
      message(5, { text: "old three" }),
    ];
    const pages: ChatPage[] = [
      { messages: shown, cursor: 5 },
      { messages: [], cursor: 0 },
    ];
    const listChat = vi.fn(
      async () => pages.shift() ?? { messages: [], cursor: 0 },
    );
    const channel = fakePush();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onChat={channel.onChat}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("old three")).toBeTruthy(),
    );

    // A canvas whose old rows ran past the new numbers: seq 1 is free, but the time is later.
    act(() =>
      channel.push(
        message(1, { at: LATER, actor: BOT, text: "after restart" }),
      ),
    );
    await waitFor(() => expect(listChat).toHaveBeenCalledTimes(2));
    await waitFor(() =>
      expect(
        within(panel)
          .getAllByRole("listitem")
          .map((row) => row.textContent),
      ).toEqual([expect.stringContaining("after restart")]),
    );
  });

  it("AC-2: a reset catch-up page replaces the rows, in order", async () => {
    const pages: ChatPage[] = [
      { messages: shownBefore, cursor: 3 },
      {
        messages: [
          message(1, { at: LATER, text: "new one" }),
          message(2, { at: LATER, text: "new two" }),
        ],
        cursor: 2,
      },
    ];
    const listChat = vi.fn(
      async () => pages.shift() ?? { messages: [], cursor: 0 },
    );
    const status = fakeStatus();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onStatus={status.onStatus}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("old three")).toBeTruthy(),
    );

    act(() => status.set("connected"));
    await waitFor(() =>
      expect(within(panel).getByText("new two")).toBeTruthy(),
    );
    expect(
      within(panel)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringContaining("new one"),
      expect.stringContaining("new two"),
    ]);
  });

  it("a repeat of a shown message, and an older message from the same run, keep their rows", async () => {
    const pages: ChatPage[] = [
      { messages: [message(1), message(3, { at: LATER })], cursor: 3 },
    ];
    const listChat = vi.fn(
      async () => pages.shift() ?? { messages: [], cursor: 0 },
    );
    const channel = fakePush();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onChat={channel.onChat}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("message 3")).toBeTruthy(),
    );

    act(() => {
      channel.push(message(3, { at: LATER }));
      channel.push(message(2));
    });
    expect(
      within(panel)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringContaining("message 1"),
      expect.stringContaining("message 2"),
      expect.stringContaining("message 3"),
    ]);
    expect(listChat).toHaveBeenCalledTimes(1);
  });
});

describe("0000076 REQ-001 AC-2: chat catch-up after the token expires (ADR-0092)", () => {
  it("the catch-up awaits the renewed token, and the panel shows the missed message", async () => {
    // The server refuses the expired token, as the sync server does after a long outage.
    let valid = "token-1";
    const doFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const after = new URL(String(input)).searchParams.get("after");
        if (
          new Headers(init?.headers).get("Authorization") !== `Bearer ${valid}`
        ) {
          return jsonResponse(401, { error: "invalid-token" });
        }
        return after === null
          ? jsonResponse(200, {
              messages: [message(1, { text: "before the outage" })],
              cursor: 1,
            })
          : jsonResponse(200, {
              messages: [message(2, { text: "sent during the outage" })],
              cursor: 2,
            });
      },
    );
    let current = "token-1";
    // As getAccessToken does: the source renews an expired token before it answers.
    const source = async () => {
      if (current !== valid) current = valid;
      return current;
    };
    const api = createChatApi("http://sync.test", "canvas-a", source, doFetch);
    const status = fakeStatus();
    render(
      <ChatPanel
        api={api}
        onStatus={status.onStatus}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("before the outage")).toBeTruthy(),
    );

    act(() => status.set("reconnecting"));
    valid = "token-2";
    act(() => status.set("connected"));
    await waitFor(() =>
      expect(within(panel).getByText("sent during the outage")).toBeTruthy(),
    );
    expect(
      new Headers(doFetch.mock.calls.at(-1)?.[1]?.headers).get("Authorization"),
    ).toBe("Bearer token-2");
  });
});

describe("0000080 REQ-001 chat catch-up after a server restart (ADR-0096)", () => {
  const LATER = "2026-12-11T11:00:00.000Z";

  /** A chat route with server semantics: `after` above the last seq reads from the start. */
  function route(state: { messages: ChatMessage[] }) {
    return vi.fn(
      async ({
        after,
      }: {
        after?: number;
        near?: { x: number; y: number };
      }) => {
        const last = state.messages.at(-1)?.seq ?? 0;
        const from = after === undefined || after > last ? 0 : after;
        return {
          messages: state.messages.filter((row) => row.seq > from),
          cursor: last,
        };
      },
    );
  }

  it("AC-1: after a restart whose run passes the shown seq, the panel shows only the new run", async () => {
    const state = {
      messages: [
        message(1, { text: "old one" }),
        message(2, { text: "old two" }),
      ],
    };
    const listChat = route(state);
    const status = fakeStatus();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onStatus={status.onStatus}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() =>
      expect(within(panel).getByText("old two")).toBeTruthy(),
    );

    act(() => status.set("reconnecting"));
    state.messages = [
      message(1, { at: LATER, text: "new one" }),
      message(2, { at: LATER, text: "new two" }),
      message(3, { at: LATER, text: "new three" }),
    ];
    act(() => status.set("connected"));
    await waitFor(() =>
      expect(within(panel).getByText("new one")).toBeTruthy(),
    );
    expect(
      within(panel)
        .getAllByRole("listitem")
        .map((row) => row.textContent),
    ).toEqual([
      expect.stringContaining("new one"),
      expect.stringContaining("new two"),
      expect.stringContaining("new three"),
    ]);
  });

  it("AC-2: within one run, the catch-up adds the missed messages with one request and no after", async () => {
    const state = { messages: [message(1, { text: "first" })] };
    const listChat = route(state);
    const status = fakeStatus();
    render(
      <ChatPanel
        api={{ listChat, sendChat: vi.fn() }}
        onStatus={status.onStatus}
        viewCentre={() => ({ x: 0, y: 0 })}
      />,
    );
    const panel = openPanel();
    await waitFor(() => expect(within(panel).getByText("first")).toBeTruthy());

    state.messages = [
      ...state.messages,
      message(2, { text: "second" }),
      message(3, { text: "third" }),
    ];
    act(() => status.set("connected"));
    await waitFor(() => expect(within(panel).getByText("third")).toBeTruthy());
    expect(listChat).toHaveBeenCalledTimes(2);
    expect(listChat).toHaveBeenLastCalledWith({ near: { x: 0, y: 0 } });
    expect(within(panel).getAllByRole("listitem")).toHaveLength(3);
  });
});
