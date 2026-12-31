// 0000024 REQ-002 and 0000207 row 3: the chat panel on the proximity service (ADR-0035, ADR-0213).
import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { SpaceMessage } from "proximity-client";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ChatPanel } from "../src/ChatPanel";
import { createProximitySpace, ProximityApiError, type ProximityApi } from "../src/proximity";
import { chatError, fakeJoinSpace, type FakeChat } from "./fakeProximity";

afterEach(cleanup);

const AT = "2026-12-11T10:00:00.000Z";
const TICKET = { url: "https://chat.example.test", space: "canvas:abc", ticket: "t", expiresAt: "2026-12-30T12:00:00Z" };
const NOTE = "Chat carries your messages to everyone on this board. This panel shows the messages sent near you: your voice icon while you're in voice, or else your view.";
const DOWN = "Chat is unavailable right now. Everything else on the board still works.";

function message(id: string, overrides: Partial<SpaceMessage> = {}): SpaceMessage {
  return { id, at: AT, from: { kind: "person", id: "sub-ada", name: "ada" }, text: `message ${id}`, position: { x: 0, y: 0 }, ...overrides };
}

async function setup(
  options: { api?: ProximityApi; centre?: () => { x: number; y: number } | null; onSend?: () => void; nameOf?: (id: string) => string | undefined; connect?: boolean } = {},
) {
  const fake = fakeJoinSpace();
  const centre = options.centre ?? (() => ({ x: 0, y: 0 }));
  const space = createProximitySpace({
    api: options.api ?? { ticket: async () => TICKET },
    accessToken: () => "token",
    position: centre,
    joinSpace: fake.joinSpace,
    retryMs: 60_000,
  });
  if (options.connect !== false) await act(async () => void (await space.connect()));
  render(<ChatPanel space={space} position={centre} {...(options.onSend ? { onSend: options.onSend } : {})} {...(options.nameOf ? { nameOf: options.nameOf } : {})} />);
  fireEvent.click(screen.getByRole("button", { name: "Chat" }));
  const panel = screen.getByRole("region", { name: "Chat" });
  return { fake, space, panel, chat: (): FakeChat => fake.chats[0] as FakeChat, close: () => act(() => space.close()) };
}

describe("0000024 REQ-002 chat panel (ADR-0213)", () => {
  it("AC-1: an empty space shows the empty log and the note", async () => {
    const { panel } = await setup();
    expect(within(panel).getByText("No messages nearby")).toBeTruthy();
    expect(within(panel).getByText(NOTE)).toBeTruthy();
    expect(within(panel).getByRole("log", { name: "Chat messages" }).getAttribute("aria-live")).toBe("polite");
  });

  it("AC-2: near messages show, far ones do not, agents carry a label, and people show their presence name", async () => {
    const fake = fakeJoinSpace();
    const space = createProximitySpace({ api: { ticket: async () => TICKET }, accessToken: () => "t", position: () => ({ x: 0, y: 0 }), joinSpace: fake.joinSpace });
    await act(async () => void (await space.connect()));
    const chat = fake.chats[0] as FakeChat;
    // The SDK holds the messages that the welcome brought.
    chat.messages = [message("r1", { text: "earlier" })];
    render(<ChatPanel space={space} position={() => ({ x: 0, y: 0 })} nameOf={(id) => (id === "sub-ada" ? "Ada Lovelace" : undefined)} />);
    fireEvent.click(screen.getByRole("button", { name: "Chat" }));
    const panel = screen.getByRole("region", { name: "Chat" });
    expect(within(panel).getByText("earlier")).toBeTruthy();

    act(() => {
      chat.receive(message("r2", { from: { kind: "agent", id: "token-1", name: "Helper" }, text: "near by", position: { x: 300, y: 400 } }));
      chat.receive(message("r3", { text: "far off", position: { x: 5000, y: 0 } }));
      chat.receive(message("r4", { from: { kind: "person", id: "sub-eve", name: "" }, text: "no name" }));
    });
    const rows = within(panel).getAllByRole("listitem");
    expect(rows.map((row) => row.textContent)).toEqual([
      expect.stringContaining("earlier"),
      expect.stringContaining("near by"),
      expect.stringContaining("no name"),
    ]);
    expect(within(rows[0] as HTMLElement).getByText("Ada Lovelace")).toBeTruthy();
    expect(within(rows[0] as HTMLElement).queryByText("Agent")).toBeNull();
    expect(within(rows[1] as HTMLElement).getByText("Helper")).toBeTruthy();
    expect(within(rows[1] as HTMLElement).getByText("Agent")).toBeTruthy();
    // The service hides a name that may be an email, so the row shows Someone.
    expect(within(rows[2] as HTMLElement).getByText("Someone")).toBeTruthy();
    expect(within(panel).queryByText("far off")).toBeNull();

    // A closed panel stops listening.
    fireEvent.click(screen.getByRole("button", { name: "Chat" }));
    act(() => chat.receive(message("r5", { text: "while closed" })));
    fireEvent.click(screen.getByRole("button", { name: "Chat" }));
    expect(within(screen.getByRole("region", { name: "Chat" })).getByText("while closed")).toBeTruthy();
  });

  it("AC-3: Enter sends from the view centre, Shift+Enter adds a line, and a refusal keeps the text", async () => {
    const { panel, chat } = await setup({ centre: () => ({ x: 120, y: -40 }) });
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;

    fireEvent.change(box, { target: { value: "first line" } });
    fireEvent.keyDown(box, { key: "Enter", shiftKey: true });
    expect(chat().sends).toEqual([]);

    chat().sendError = chatError("rate-limited");
    fireEvent.change(box, { target: { value: "too fast" } });
    await act(async () => void fireEvent.keyDown(box, { key: "Enter" }));
    await waitFor(() => expect(within(panel).getByRole("alert").textContent).toBe("Too many messages. Wait a moment."));
    expect(box.value).toBe("too fast");

    await act(async () => void fireEvent.keyDown(box, { key: "Enter" }));
    await waitFor(() => expect(box.value).toBe(""));
    expect(chat().sends.at(-1)).toEqual({ text: "too fast", position: { x: 120, y: -40 } });
    expect(within(panel).getByText("too fast")).toBeTruthy();
    expect(within(panel).queryByRole("alert")).toBeNull();
  });

  it("a far view centre goes to the service clamped, and the sender still sees the message", async () => {
    const { panel, chat } = await setup({ centre: () => ({ x: 5e9, y: -5e9 }) });
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "edge" } });
    await act(async () => void fireEvent.click(within(panel).getByRole("button", { name: "Send" })));
    expect(chat().sends).toEqual([{ text: "edge", position: { x: 1e9, y: -1e9 } }]);
    expect(within(panel).getByText("edge")).toBeTruthy();
  });

  it("maps a refused text and a lost link to their messages", async () => {
    const { panel, chat } = await setup();
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    fireEvent.change(box, { target: { value: "x" } });
    chat().sendError = chatError("invalid-text");
    await act(async () => void fireEvent.click(within(panel).getByRole("button", { name: "Send" })));
    expect(within(panel).getByRole("alert").textContent).toBe("Message is empty or too long");
    chat().sendError = chatError("connection-lost");
    await act(async () => void fireEvent.click(within(panel).getByRole("button", { name: "Send" })));
    expect(within(panel).getByRole("alert").textContent).toBe("Chat is unavailable");
  });

  it("without the service, the panel says chat is unavailable and sends nothing", async () => {
    const { panel, fake, close } = await setup({
      api: {
        ticket: async () => {
          throw new ProximityApiError(503);
        },
      },
    });
    // 0000212: the panel reads as Voice does, and the message box, Send, and the counter are off.
    expect(within(panel).getByRole("status").textContent).toBe(DOWN);
    expect(within(panel).queryByRole("alert")).toBeNull();
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    expect(box.disabled).toBe(true);
    expect(box.getAttribute("aria-describedby")).toContain(within(panel).getByRole("status").id);
    expect(within(panel).queryByText(/characters left/)).toBeNull();
    expect((within(panel).getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);
    expect(fake.chats).toEqual([]);
    close();
  });

  it("0000209: says plainly when the board's voice and chat are full, or the person has too many tabs", async () => {
    for (const [code, text] of [
      ["space-full", "This board's voice and chat are full. Try again later."],
      ["too-many-connections", "You have too many tabs open. Close one, then try again."],
      // 0000220: a service of another major version of the contract (ADR-0219).
      ["contract-mismatch", "Voice and chat need an update before they work again. Tell the person who runs this board's server. Everything else on the board still works."],
    ] as const) {
      const { panel, fake, space, close } = await setup({ connect: false });
      fake.failNext(chatError(code));
      await act(async () => void (await space.connect()));
      expect(within(panel).getByRole("status").textContent).toBe(text);
      expect((within(panel).getByRole("button", { name: "Send" }) as HTMLButtonElement).disabled).toBe(true);
      close();
      cleanup();
    }
  });

  it("says it is connecting before the join, and shows the space once it joins", async () => {
    const { panel, space } = await setup({ connect: false });
    expect(within(panel).getByText("Connecting to chat")).toBeTruthy();
    expect(within(panel).queryByRole("alert")).toBeNull();
    await act(async () => void (await space.connect()));
    expect(within(panel).getByText("No messages nearby")).toBeTruthy();
  });

  it("a person removed from the canvas sees chat as unavailable", async () => {
    const { panel, close } = await setup();
    close();
    expect(within(panel).getByRole("status").textContent).toBe(DOWN);
  });
});

describe("0000029 req-002-chat-step: the send event", () => {
  it("AC-1 and AC-2: an accepted message calls onSend with no argument, and a refused one does not", async () => {
    const onSend = vi.fn();
    const { panel, chat } = await setup({ onSend });
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    chat().sendError = chatError("rate-limited");
    fireEvent.change(box, { target: { value: "too fast" } });
    await act(async () => void fireEvent.click(within(panel).getByRole("button", { name: "Send" })));
    expect(within(panel).getByRole("alert")).toBeTruthy();
    expect(onSend).not.toHaveBeenCalled();

    await act(async () => void fireEvent.click(within(panel).getByRole("button", { name: "Send" })));
    expect(onSend).toHaveBeenCalledTimes(1);
    expect(onSend).toHaveBeenCalledWith();
  });
});

describe("0000039 REQ-001 chat length counter (ADR-0053)", () => {
  async function setUp() {
    const { panel, chat } = await setup();
    const box = within(panel).getByLabelText("Message") as HTMLTextAreaElement;
    const describedBy = () =>
      (box.getAttribute("aria-describedby") ?? "")
        .split(" ")
        .map((id) => document.getElementById(id)?.textContent ?? "");
    return { panel, box, describedBy, chat };
  }

  it("AC-1: counts code points of the trimmed draft", async () => {
    const { panel, box, describedBy } = await setUp();
    expect(within(panel).getByText("500 characters left")).toBeTruthy();
    // 496 letters, two emoji of two code units each, and outer spaces: 498 code points after the trim.
    fireEvent.change(box, { target: { value: `  ${"a".repeat(496)}😀🎉  ` } });
    expect(within(panel).getByText("2 characters left")).toBeTruthy();
    expect(box.getAttribute("aria-invalid")).toBe("false");
    expect(box.hasAttribute("maxlength")).toBe(false);
    expect(describedBy()).toContain("2 characters left");
  });

  it("AC-2: a draft over the limit reads invalid", async () => {
    const { panel, box } = await setUp();
    fireEvent.change(box, { target: { value: "b".repeat(501) } });
    expect(within(panel).getByText("1 character over")).toBeTruthy();
    expect(box.getAttribute("aria-invalid")).toBe("true");
    fireEvent.change(box, { target: { value: "b".repeat(499) } });
    expect(within(panel).getByText("1 character left")).toBeTruthy();
    expect(box.getAttribute("aria-invalid")).toBe("false");
  });

  it("AC-3: the error links to the field, and Send sends nothing", async () => {
    const { panel, box, describedBy, chat } = await setUp();
    fireEvent.change(box, { target: { value: "c".repeat(510) } });
    fireEvent.click(within(panel).getByRole("button", { name: "Send" }));
    expect(within(panel).getByRole("alert").textContent).toBe("Message is empty or too long");
    expect(describedBy()).toEqual([NOTE, "10 characters over", "Message is empty or too long"]);
    expect(chat().sends).toEqual([]);
  });
});
