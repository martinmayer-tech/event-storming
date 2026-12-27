import { MAX_CHAT_TEXT_LENGTH, isNearChat, normaliseChatText, type ChatPoint } from "@event-storming/board-model";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { ChatApiError, type ChatApi, type ChatMessage } from "./chatApi";
import { relativeTime } from "./HistoryPanel";
import type { ConnectionStatus } from "./session";
import { AgentBadge } from "./PresenceList";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";

type ChatPanelProps = {
  api: ChatApi;
  /** Subscribes to the chat push of the session. Absent when the session has no stateless channel. */
  onChat?: (listener: (message: ChatMessage) => void) => () => void;
  /** The canvas point at the centre of the view, or null before the scene starts. */
  viewCentre: () => ChatPoint | null;
  /** The clock of the relative times. Tests pass a fixed one. */
  now?: () => number;
  /** Hears each message the server accepts. It receives no text (ADR-0041). */
  onSend?: () => void;
  /** Each change of the canvas link status. An open panel catches up on a return to `connected` (ADR-0070). */
  onStatus?: (listener: (status: ConnectionStatus) => void) => () => void;
};

/** The panel shows at most this many messages, as the server keeps. */
const MAX_SHOWN = 200;
/** The view centre before the scene reports one. */
const ORIGIN: ChatPoint = { x: 0, y: 0 };

const EMPTY_OR_LONG = "Message is empty or too long";
const TOO_MANY = "Too many messages. Wait a moment.";
const UNAVAILABLE = "Chat is unavailable";

/** Adds a message in sequence order. A message with a known `seq` keeps its row. */
function insert(messages: ChatMessage[], message: ChatMessage): ChatMessage[] {
  if (messages.some((known) => known.seq === message.seq)) return messages;
  const next = [...messages, message].sort((a, b) => a.seq - b.seq);
  return next.length > MAX_SHOWN ? next.slice(next.length - MAX_SHOWN) : next;
}

/**
 * True when `message` comes from a later server run than the shown rows (ADR-0076). The server keeps
 * chat in memory, so a restart starts `seq` at 1 again. Within one run, a lower `seq` has an earlier time.
 */
function marksReset(shown: ChatMessage[], message: ChatMessage): boolean {
  const known = shown.find((row) => row.seq === message.seq);
  if (known) return known.at !== message.at || known.actor.id !== message.actor.id;
  const newest = shown.at(-1);
  return newest !== undefined && message.seq < newest.seq && Date.parse(message.at) > Date.parse(newest.at);
}

/** Adds a page to the shown rows. A page from a later server run replaces them (ADR-0076). */
function merge(shown: ChatMessage[], page: ChatMessage[]): ChatMessage[] {
  const base = page.some((message) => marksReset(shown, message)) ? [] : shown;
  return page.reduce(insert, base);
}

/** The length counter under the field, in code points of the trimmed draft, as the server counts (ADR-0053). */
function lengthCounter(draft: string): { text: string; over: boolean } {
  const left = MAX_CHAT_TEXT_LENGTH - Array.from(draft.trim()).length;
  const count = Math.abs(left);
  const unit = count === 1 ? "character" : "characters";
  return left < 0 ? { text: `${count} ${unit} over`, over: true } : { text: `${count} ${unit} left`, over: false };
}

function sendError(error: unknown): string {
  if (error instanceof ChatApiError && error.status === 429) return TOO_MANY;
  if (error instanceof ChatApiError && error.status === 400) return EMPTY_OR_LONG;
  return UNAVAILABLE;
}

/**
 * The Chat button and the panel it opens (0000024 REQ-002, ADR-0035). It sends from the view centre
 * and shows messages sent near it. Text renders as text, never as HTML.
 */
export function ChatPanel({ api, onChat, viewCentre, now = Date.now, onSend, onStatus }: ChatPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const noteId = useId();
  const counterId = useId();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const [loaded, setLoaded] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const centre = useRef(viewCentre);
  centre.current = viewCentre;
  const shown = useRef(messages);
  shown.current = messages;
  const generation = useRef(0);

  /** Shows a message from a later server run alone, then lists chat again near the view centre (ADR-0076). */
  function showReset(message: ChatMessage, current: number): void {
    setMessages([message]);
    api.listChat({ near: centre.current() ?? ORIGIN }).then(
      (page) => {
        if (generation.current !== current) return;
        setMessages((known) => merge(known, page.messages));
      },
      // A failed reload keeps the new row. The next reconnect lists again.
      () => undefined,
    );
  }
  const reset = useRef(showReset);
  reset.current = showReset;

  useEffect(() => {
    if (!open) return;
    const current = ++generation.current;
    setLoaded(false);
    setMessages([]);
    setError(null);
    api.listChat({ near: centre.current() ?? ORIGIN }).then(
      (page) => {
        if (generation.current !== current) return;
        setMessages((shown) => merge(shown, page.messages));
        setLoaded(true);
      },
      () => {
        if (generation.current !== current) return;
        setError(UNAVAILABLE);
      },
    );
    const unsubscribe = onChat?.((message) => {
      if (!isNearChat(message, centre.current() ?? ORIGIN)) return;
      if (marksReset(shown.current, message)) reset.current(message, current);
      else setMessages((known) => insert(known, message));
    });
    // The server never replays a push the link missed, so a return to connected lists chat again (ADR-0070).
    // The list takes no after cursor: a restart starts seq at 1, and only low seq values reveal it (ADR-0096).
    const stopCatchUp = onStatus?.((status) => {
      if (status !== "connected") return;
      api.listChat({ near: centre.current() ?? ORIGIN }).then(
        (page) => {
          if (generation.current !== current) return;
          setMessages((known) => merge(known, page.messages));
          setLoaded(true);
        },
        // A failed catch-up keeps the shown rows. The next reconnect tries again.
        () => undefined,
      );
    });
    return () => {
      generation.current += 1;
      unsubscribe?.();
      stopCatchUp?.();
    };
  }, [open, api, onChat, onStatus]);

  function send(): void {
    if (sending) return;
    const text = normaliseChatText(draft);
    if (text === null) {
      setError(EMPTY_OR_LONG);
      return;
    }
    const current = generation.current;
    setSending(true);
    api.sendChat(text, centre.current() ?? ORIGIN).then(
      (message) => {
        setSending(false);
        onSend?.();
        if (generation.current !== current) return;
        setDraft("");
        setError(null);
        // The sender always sees their own message.
        if (marksReset(shown.current, message)) showReset(message, current);
        else setMessages((known) => insert(known, message));
      },
      (reason: unknown) => {
        setSending(false);
        if (generation.current !== current) return;
        setError(sendError(reason));
      },
    );
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>): void {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      send();
    }
  }

  const clock = now();
  const counter = lengthCounter(draft);
  return (
    <div className="chat">
      <button
        ref={focus.toggle}
        type="button"
        className="chat-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((shown) => !shown)}
      >
        Chat
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
        <section id={panelId} className="chat-panel" aria-labelledby={headingId} onKeyDown={focus.handleKeyDown}>
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            Chat
          </h2>
          <p id={noteId} className="chat-note">
            Everyone on this canvas can read chat. This panel shows messages sent near your view.
          </p>
          <div role="log" aria-live="polite" aria-label="Chat messages" className="chat-list">
            <ul>
            {messages.map((message) => (
              <li key={message.seq} className="chat-row">
                <span className="chat-actor">{message.actor.name}</span>
                {message.actor.kind === "agent" && <AgentBadge />}
                <time className="chat-time" dateTime={message.at} title={message.at}>
                  {relativeTime(message.at, clock)}
                </time>
                <p className="chat-text">{message.text}</p>
              </li>
            ))}
            </ul>
          </div>
          {loaded && messages.length === 0 && <p>No messages nearby</p>}
          {error !== null && (
            <p id={errorId} role="alert">
              {error}
            </p>
          )}
          <form
            className="chat-form"
            onSubmit={(event) => {
              event.preventDefault();
              send();
            }}
          >
            <label htmlFor={`${panelId}-message`}>Message</label>
            <textarea
              id={`${panelId}-message`}
              value={draft}
              rows={2}
              aria-describedby={error === null ? `${noteId} ${counterId}` : `${noteId} ${counterId} ${errorId}`}
              aria-invalid={counter.over}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            <p id={counterId} className={counter.over ? "chat-counter chat-counter-over" : "chat-counter"}>
              {counter.text}
            </p>
            <button type="submit" disabled={sending}>
              Send
            </button>
          </form>
        </section>
        </SidePanel>
      )}
    </div>
  );
}
