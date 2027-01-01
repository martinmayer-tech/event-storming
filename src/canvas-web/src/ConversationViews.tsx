import { MAX_CHAT_TEXT_LENGTH, normaliseChatText } from "@event-storming/board-model";
import "./conversations.css";
import { useEffect, useId, useState, useSyncExternalStore, type KeyboardEvent } from "react";
import { ConversationApiError, type ChatPerson, type ConversationSummary } from "./conversationApi";
import type { ConversationHub, VoiceNotice } from "./conversations";
import { relativeTime } from "./HistoryPanel";
import { AgentBadge } from "./PresenceList";

const EMPTY_OR_LONG = "Message is empty or too long";
const TOO_MANY = "Too many messages. Wait a moment.";
const GONE = "You're no longer in this conversation.";
const NOT_SENT = "Message not sent. Try again.";

function sendError(error: unknown): string {
  if (!(error instanceof ConversationApiError)) return NOT_SENT;
  if (error.status === 429) return TOO_MANY;
  if (error.status === 400) return EMPTY_OR_LONG;
  if (error.status === 404 || error.status === 403) return GONE;
  return NOT_SENT;
}

/** The unread count of a row or a button, read out in words. */
export function UnreadBadge({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <span className="chat-unread">
      {/* The name reads as the label, the number, and the words, such as "Chat 1 unread message". */}
      <span>{count > 99 ? "99+" : count}</span>
      <span className="visually-hidden">{count === 1 ? " unread message" : " unread messages"}</span>
    </span>
  );
}

function voiceLine(notice: VoiceNotice | undefined): string | null {
  return notice ? `${notice.name} started voice here. Open Voice to join.` : null;
}

type ListProps = {
  hub: ConversationHub;
  kind: "direct" | "group";
  onOpen: (conversation: ConversationSummary) => void;
};

/** The person's direct or group conversations, newest first, with unread counts. */
export function ConversationList({ hub, kind, onOpen }: ListProps) {
  const state = useSyncExternalStore(hub.subscribe, hub.state);
  const listId = useId();
  const [people, setPeople] = useState<ChatPerson[] | null>(null);
  const [pick, setPick] = useState("");
  const [error, setError] = useState<string | null>(null);
  const entries = (state.list ?? []).filter((entry) => entry.kind === kind);

  useEffect(() => {
    if (kind !== "direct") return;
    let live = true;
    hub.people().then(
      (found) => live && setPeople(found),
      () => live && setPeople([]),
    );
    return () => {
      live = false;
    };
  }, [hub, kind]);

  async function start(): Promise<void> {
    if (pick === "") return;
    setError(null);
    try {
      const id = await hub.direct(pick);
      const found = hub.state().list?.find((entry) => entry.id === id);
      const person = people?.find((entry) => entry.id === pick);
      onOpen(found ?? { id, kind: "direct", name: person?.name ?? "Someone", members: [], unread: 0, lastSeq: 0, lastAt: null });
    } catch {
      setError("The conversation could not start. Try again.");
    }
  }

  return (
    <div className="conversation-list">
      {kind === "direct" && (
        <div className="conversation-start">
          <label htmlFor={`${listId}-person`}>Message someone on this board</label>
          <select id={`${listId}-person`} value={pick} onChange={(event) => setPick(event.target.value)} disabled={!people || people.length === 0}>
            <option value="">{people === null ? "Loading people" : people.length === 0 ? "Nobody else has access" : "Choose a person"}</option>
            {(people ?? []).map((person) => (
              <option key={person.id} value={person.id}>
                {person.kind === "agent" ? `${person.name} (agent)` : person.name}
              </option>
            ))}
          </select>
          <button type="button" disabled={pick === ""} onClick={() => void start()}>
            Open
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      )}
      {state.failed && state.list === null && <p role="status">Your conversations could not load. They'll appear when the board reconnects.</p>}
      {state.list !== null && entries.length === 0 && (
        <p>{kind === "direct" ? "No direct messages yet" : "You're in no group on this board. The board owner makes groups in Share."}</p>
      )}
      {entries.length > 0 && (
        <ul aria-label={kind === "direct" ? "Direct messages" : "Groups"} className="conversation-rows">
          {entries.map((entry) => {
            const notice = state.voice.find((item) => item.conversationId === entry.id);
            return (
              <li key={entry.id}>
                <button type="button" className="conversation-row" onClick={() => onOpen(entry)}>
                  <span className="conversation-name">{entry.name}</span>
                  <UnreadBadge count={entry.unread} />
                  {notice && <span className="conversation-voice">{`${notice.name} started voice`}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

type ThreadProps = {
  hub: ConversationHub;
  conversation: ConversationSummary;
  /** This person's id, so their own messages read as theirs. */
  me: string | null;
  onBack: () => void;
  now?: () => number;
  /** The board's current name of a person, so a rename shows in old messages (ADR-0234). */
  nameOf?: (userId: string) => string | undefined;
};

/** One direct or group conversation: its messages, and a form to send one. */
export function ConversationThread({ hub, conversation, me, onBack, now = Date.now, nameOf }: ThreadProps) {
  const state = useSyncExternalStore(hub.subscribe, hub.state);
  const formId = useId();
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const messages = state.threads.get(conversation.id) ?? [];
  const notice = voiceLine(state.voice.find((item) => item.conversationId === conversation.id));
  const current = state.list?.find((entry) => entry.id === conversation.id) ?? conversation;

  useEffect(() => {
    setLoadFailed(false);
    hub.open(conversation.id).catch(() => setLoadFailed(true));
    return () => hub.close(conversation.id);
  }, [hub, conversation.id]);

  function send(): void {
    if (sending) return;
    const text = normaliseChatText(draft);
    if (text === null) {
      setError(EMPTY_OR_LONG);
      return;
    }
    setSending(true);
    hub.send(conversation.id, text).then(
      () => {
        setSending(false);
        setDraft("");
        setError(null);
      },
      (reason: unknown) => {
        setSending(false);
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

  const left = MAX_CHAT_TEXT_LENGTH - Array.from(draft.trim()).length;
  const clock = now();
  const others = current.members.filter((member) => member.id !== me).map((member) => member.name);
  return (
    <div className="conversation-thread">
      <button type="button" className="conversation-back" onClick={onBack}>
        Back to {current.kind === "group" ? "groups" : "people"}
      </button>
      <h3>{current.name}</h3>
      <p className="chat-note">
        {current.kind === "group"
          ? others.length > 0 ? `Only the members of this group read it: you and ${others.join(", ")}.` : "Only the members of this group read it, and nobody else is in it yet."
          : `Only you and ${current.name} read this conversation.`}
      </p>
      {notice && <p role="status">{notice}</p>}
      <div role="log" aria-live="polite" aria-label={`Messages with ${current.name}`} className="chat-list">
        <ul>
          {messages.map((message) => (
            <li key={message.seq} className="chat-row">
              <span className="chat-actor">{message.from.id === me ? "You" : ((message.from.kind === "human" ? nameOf?.(message.from.id) : undefined) ?? message.from.name)}</span>
              {message.from.kind === "agent" && <AgentBadge />}
              <time className="chat-time" dateTime={message.at} title={message.at}>
                {relativeTime(message.at, clock)}
              </time>
              <p className="chat-text">{message.text}</p>
            </li>
          ))}
        </ul>
      </div>
      {loadFailed && <p role="status">The messages could not load. Try again in a moment.</p>}
      {!loadFailed && messages.length === 0 && <p>No messages yet</p>}
      {error !== null && <p role="alert">{error}</p>}
      <form
        className="chat-form"
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
      >
        <label htmlFor={`${formId}-message`}>Message to {current.name}</label>
        <textarea
          id={`${formId}-message`}
          value={draft}
          rows={2}
          aria-describedby={`${formId}-counter`}
          aria-invalid={left < 0}
          onChange={(event) => setDraft(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <p id={`${formId}-counter`} className={left < 0 ? "chat-counter chat-counter-over" : "chat-counter"}>
          {left < 0 ? `${-left} ${left === -1 ? "character" : "characters"} over` : `${left} ${left === 1 ? "character" : "characters"} left`}
        </p>
        <button type="submit" disabled={sending}>
          Send
        </button>
      </form>
    </div>
  );
}
