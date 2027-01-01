import { MAX_CHAT_TEXT_LENGTH, isNearChat, normaliseChatText, type ChatPoint } from "@event-storming/board-model";
import type { Chat, SpaceMessage } from "proximity-client";
import { useEffect, useId, useRef, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { relativeTime } from "./HistoryPanel";
import { AgentBadge } from "./PresenceList";
import { clampPoint, CONTRACT_MISMATCH, isProximityDown, SPACE_FULL, TOO_MANY_TABS, type ProximitySpace } from "./proximity";
import type { ConversationSummary } from "./conversationApi";
import type { ConversationHub } from "./conversations";
import { ConversationList, ConversationThread, UnreadBadge } from "./ConversationViews";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";

type ChatPanelProps = {
  /** The shared space of the proximity service, which carries chat with voice (ADR-0213). */
  space: Pick<ProximitySpace, "status" | "chat" | "subscribe">;
  /** This person's position: their voice icon in nearby voice, or else the view centre (ADR-0218). Null before the scene starts. */
  position: () => ChatPoint | null;
  /** The name of a person by their user id, as the presence list shows it. */
  nameOf?: (userId: string) => string | undefined;
  /** The clock of the relative times. Tests pass a fixed one. */
  now?: () => number;
  /** Hears each message the service accepts. It receives no text (ADR-0041). */
  onSend?: () => void;
  /** Direct and group chat (ADR-0216). Without it the panel shows nearby chat only. */
  hub?: ConversationHub;
  /** This person's id, for their own direct and group messages. */
  me?: () => string | null;
};

type View = "nearby" | "direct" | "group";
const VIEWS: readonly { view: View; label: string }[] = [
  { view: "nearby", label: "Nearby" },
  { view: "direct", label: "People" },
  { view: "group", label: "Groups" },
];
const noHub = {
  subscribe: () => () => {},
  state: () => null,
};

/** The panel shows at most this many messages, as the service keeps. */
const MAX_SHOWN = 200;
/** The view centre before the scene reports one. */
const ORIGIN: ChatPoint = { x: 0, y: 0 };

const EMPTY_OR_LONG = "Message is empty or too long";
const TOO_MANY = "Too many messages. Wait a moment.";
const UNAVAILABLE = "Chat is unavailable";
/** The status while the proximity service is missing, in the words of the Voice panel (0000212). */
const DOWN = "Chat is unavailable right now. Everything else on the board still works.";
const CONNECTING = "Connecting to chat";

/** The messages of the space near the view centre, oldest first. */
function nearMessages(chat: Chat | null, centre: ChatPoint): SpaceMessage[] {
  if (!chat) return [];
  const near = chat.messages.filter((message) => isNearChat(message.position, centre));
  return near.length > MAX_SHOWN ? near.slice(near.length - MAX_SHOWN) : near;
}

/** The length counter under the field, in code points of the trimmed draft, as the service counts (ADR-0053). */
function lengthCounter(draft: string): { text: string; over: boolean } {
  const left = MAX_CHAT_TEXT_LENGTH - Array.from(draft.trim()).length;
  const count = Math.abs(left);
  const unit = count === 1 ? "character" : "characters";
  return left < 0 ? { text: `${count} ${unit} over`, over: true } : { text: `${count} ${unit} left`, over: false };
}

/** Turns a `ChatError` of the SDK into the text of the panel. */
function sendError(error: unknown): string {
  const code = typeof error === "object" && error !== null ? (error as { code?: unknown }).code : undefined;
  if (code === "rate-limited") return TOO_MANY;
  if (code === "invalid-text") return EMPTY_OR_LONG;
  return UNAVAILABLE;
}

/**
 * The Chat button and the panel it opens (0000024 REQ-002, ADR-0213). It sends from the person's
 * position through the proximity service, and shows messages sent near it. In nearby voice that
 * position is their voice icon (ADR-0218). Text renders as text, never as HTML.
 */
export function ChatPanel({ space, position, nameOf = () => undefined, now = Date.now, onSend, hub, me = () => null }: ChatPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const noteId = useId();
  const counterId = useId();
  const errorId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const [messages, setMessages] = useState<SpaceMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const centre = useRef(position);
  centre.current = position;
  const generation = useRef(0);
  const status = useSyncExternalStore(space.subscribe, space.status);
  const chat = useSyncExternalStore(space.subscribe, space.chat);
  const [view, setView] = useState<View>("nearby");
  const [thread, setThread] = useState<ConversationSummary | null>(null);
  const hubState = useSyncExternalStore((hub ?? noHub).subscribe, (hub ?? noHub).state);
  const unreadOf = (kind: "direct" | "group") =>
    (hubState?.list ?? []).filter((entry) => entry.kind === kind).reduce((total, entry) => total + entry.unread, 0);

  // The list loads once the panel opens, and again on each push about it.
  useEffect(() => {
    if (hub) void hub.refresh();
  }, [hub]);

  useEffect(() => {
    if (!open) return;
    const current = ++generation.current;
    setError(null);
    // The SDK keeps the messages of the space, and a rejoin adds those it missed, so the panel reads its list.
    const refresh = () => {
      if (generation.current === current) setMessages(nearMessages(chat, centre.current() ?? ORIGIN));
    };
    refresh();
    const stop = chat?.on("message", refresh);
    return () => {
      generation.current += 1;
      stop?.();
    };
  }, [open, chat]);

  function send(): void {
    if (sending || !chat) return;
    const text = normaliseChatText(draft);
    if (text === null) {
      setError(EMPTY_OR_LONG);
      return;
    }
    const current = generation.current;
    setSending(true);
    chat.send(text, clampPoint(centre.current() ?? ORIGIN)).then(
      (message) => {
        setSending(false);
        onSend?.();
        if (generation.current !== current) return;
        setDraft("");
        setError(null);
        // The sender always sees their own message, even if the view moved since.
        setMessages((known) => (known.some(({ id }) => id === message.id) ? known : [...known, message]));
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
  const down = isProximityDown(status);
  const downText = status === "full" ? SPACE_FULL : status === "too-many" ? TOO_MANY_TABS : status === "mismatch" ? CONTRACT_MISMATCH : DOWN;
  // A send that failed shows an alert. A service that is down shows a status, as Voice does (0000212).
  const shownError = error;
  const statusId = `${panelId}-status`;
  const described = [noteId, down ? statusId : counterId, shownError === null ? null : errorId].filter(Boolean).join(" ");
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
        {hubState && <UnreadBadge count={hubState.unread} />}
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
        <section id={panelId} className="chat-panel" aria-labelledby={headingId} onKeyDown={focus.handleKeyDown}>
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            Chat
          </h2>
          {hub && (
            <div className="chat-views" role="group" aria-label="Chat with">
              {VIEWS.map((entry) => (
                <button
                  key={entry.view}
                  type="button"
                  aria-pressed={view === entry.view}
                  onClick={() => {
                    setView(entry.view);
                    setThread(null);
                  }}
                >
                  {entry.label}
                  {entry.view !== "nearby" && <UnreadBadge count={unreadOf(entry.view)} />}
                </button>
              ))}
            </div>
          )}
          {hub && view !== "nearby" && thread && (
            <ConversationThread hub={hub} conversation={thread} me={me()} onBack={() => setThread(null)} now={now} nameOf={nameOf} />
          )}
          {hub && view !== "nearby" && !thread && <ConversationList hub={hub} kind={view} onOpen={setThread} />}
          {view === "nearby" && (
          <>
          <p id={noteId} className="chat-note">
            Chat carries your messages to everyone on this board. This panel shows the messages sent near you: your voice icon while you're in voice, or else your view.
          </p>
          <div role="log" aria-live="polite" aria-label="Chat messages" className="chat-list">
            <ul>
            {messages.map((message) => (
              <li key={message.id} className="chat-row">
                <span className="chat-actor">
                  {(message.from.kind === "person" ? nameOf(message.from.id) : undefined) ?? (message.from.name || "Someone")}
                </span>
                {message.from.kind === "agent" && <AgentBadge />}
                <time className="chat-time" dateTime={message.at} title={message.at}>
                  {relativeTime(message.at, clock)}
                </time>
                <p className="chat-text">{message.text}</p>
              </li>
            ))}
            </ul>
          </div>
          {chat && messages.length === 0 && <p>No messages nearby</p>}
          {!chat && !down && <p>{CONNECTING}</p>}
          {down && (
            <p id={statusId} role="status">
              {downText}
            </p>
          )}
          {shownError !== null && (
            <p id={errorId} role="alert">
              {shownError}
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
              aria-describedby={described}
              aria-invalid={counter.over}
              disabled={down}
              onChange={(event) => setDraft(event.target.value)}
              onKeyDown={handleKeyDown}
            />
            {!down && (
              <p id={counterId} className={counter.over ? "chat-counter chat-counter-over" : "chat-counter"}>
                {counter.text}
              </p>
            )}
            <button type="submit" disabled={sending || !chat || down}>
              Send
            </button>
          </form>
          </>
          )}
        </section>
        </SidePanel>
      )}
    </div>
  );
}
