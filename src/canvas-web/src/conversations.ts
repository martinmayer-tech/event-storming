/**
 * The page's direct and group chat (ADR-0216). It keeps the person's conversations with their unread
 * counts, and the messages of each thread it opened. The stored rows are the source of truth. A push
 * on the board's stateless channel brings each new message, and every copy merges by its number, so
 * no message shows twice.
 */
import {
  cleanMessage,
  isConversationMessage,
  type ChatPerson,
  type ConversationApi,
  type ConversationMessage,
  type ConversationSummary,
} from "./conversationApi";

/** A push of the sync server about conversations. */
export type ConversationPush =
  | { type: "conversation-message"; conversationId: string; message: ConversationMessage }
  | { type: "conversations-changed" }
  | { type: "conversation-voice"; conversationId: string; name: string };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

/** Reads a conversation push, or gives null for any other payload. */
export function parseConversationPush(payload: string): ConversationPush | null {
  if (!payload.startsWith('{"type":"conversation')) return null;
  let body: unknown;
  try {
    body = JSON.parse(payload);
  } catch {
    return null;
  }
  if (typeof body !== "object" || body === null) return null;
  const push = body as Record<string, unknown>;
  if (push.type === "conversations-changed") return { type: "conversations-changed" };
  if (typeof push.conversationId !== "string" || !UUID.test(push.conversationId)) return null;
  if (push.type === "conversation-message" && isConversationMessage(push.message)) {
    return { type: "conversation-message", conversationId: push.conversationId, message: cleanMessage(push.message) };
  }
  if (push.type === "conversation-voice" && typeof push.name === "string" && push.name.length > 0 && push.name.length <= 200) {
    return { type: "conversation-voice", conversationId: push.conversationId, name: push.name };
  }
  return null;
}

/** Someone started voice in a conversation of this person. */
export interface VoiceNotice {
  conversationId: string;
  name: string;
  at: number;
}

export interface ConversationState {
  /** Null until the first list arrives. */
  list: ConversationSummary[] | null;
  /** True when the last list call failed. */
  failed: boolean;
  /** The messages of each thread the page loaded, oldest first. */
  threads: ReadonlyMap<string, readonly ConversationMessage[]>;
  /** The newest voice start in each conversation, for a short while. */
  voice: readonly VoiceNotice[];
  /** The total of unread messages. */
  unread: number;
}

export interface ConversationHub {
  state(): ConversationState;
  subscribe(listener: () => void): () => void;
  /** Reads the list again. */
  refresh(): Promise<void>;
  /** Loads a thread, or the messages it missed, and marks it read while `visible` holds. */
  open(conversationId: string): Promise<void>;
  /** Stops marking a thread read as messages come. */
  close(conversationId: string): void;
  /** Sends a message, and shows it at once. Throws a `ConversationApiError`. */
  send(conversationId: string, text: string): Promise<void>;
  /** The direct pair with one person, which joins the list. */
  direct(personId: string): Promise<string>;
  people(): Promise<ChatPerson[]>;
  /** Hears a push of the board. */
  receive(push: ConversationPush): void;
  stop(): void;
}

/** A voice notice shows for this long. */
export const VOICE_NOTICE_MS = 2 * 60 * 1000;

function merge(known: readonly ConversationMessage[], added: readonly ConversationMessage[]): ConversationMessage[] {
  const bySeq = new Map(known.map((message) => [message.seq, message]));
  for (const message of added) bySeq.set(message.seq, message);
  return [...bySeq.values()].sort((a, b) => a.seq - b.seq);
}

/** Builds the hub. It calls nothing until `refresh` or `open`. */
export function createConversationHub(api: ConversationApi, me: () => string | null, now: () => number = Date.now): ConversationHub {
  const listeners = new Set<() => void>();
  let list: ConversationSummary[] | null = null;
  let failed = false;
  const threads = new Map<string, readonly ConversationMessage[]>();
  const shown = new Set<string>();
  let voice: VoiceNotice[] = [];
  let snapshot: ConversationState = { list, failed, threads: new Map(), voice, unread: 0 };
  let refreshing: Promise<void> | null = null;
  let again = false;
  let stopped = false;

  function publish(): void {
    const at = now();
    voice = voice.filter((notice) => at - notice.at < VOICE_NOTICE_MS);
    snapshot = {
      list: list && [...list],
      failed,
      threads: new Map(threads),
      voice,
      unread: (list ?? []).reduce((total, entry) => total + entry.unread, 0),
    };
    for (const listener of [...listeners]) listener();
  }

  async function markRead(conversationId: string): Promise<void> {
    const thread = threads.get(conversationId);
    const last = thread?.[thread.length - 1];
    const entry = list?.find((candidate) => candidate.id === conversationId);
    if (entry && entry.unread > 0) {
      list = (list ?? []).map((candidate) => (candidate.id === conversationId ? { ...candidate, unread: 0 } : candidate));
      publish();
    }
    if (last) await api.markRead(conversationId, last.seq).catch(() => undefined);
  }

  async function refreshOnce(): Promise<void> {
    try {
      const fresh = await api.list();
      if (stopped) return;
      // An open thread stays read, whatever the list says.
      list = fresh.map((entry) => (shown.has(entry.id) ? { ...entry, unread: 0 } : entry));
      failed = false;
    } catch {
      failed = true;
    }
    publish();
  }

  function refresh(): Promise<void> {
    if (refreshing) {
      again = true;
      return refreshing;
    }
    refreshing = (async () => {
      do {
        again = false;
        await refreshOnce();
      } while (again && !stopped);
    })().finally(() => {
      refreshing = null;
    });
    return refreshing;
  }

  async function load(conversationId: string): Promise<void> {
    const known = threads.get(conversationId) ?? [];
    const after = known[known.length - 1]?.seq ?? 0;
    const page = await api.messages(conversationId, after);
    threads.set(conversationId, merge(threads.get(conversationId) ?? [], page.messages));
    publish();
  }

  return {
    state: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    refresh,
    async open(conversationId) {
      shown.add(conversationId);
      await load(conversationId);
      if (shown.has(conversationId)) await markRead(conversationId);
    },
    close(conversationId) {
      shown.delete(conversationId);
    },
    async send(conversationId, text) {
      const message = await api.send(conversationId, text);
      threads.set(conversationId, merge(threads.get(conversationId) ?? [], [message]));
      if (list) {
        list = list.map((entry) => (entry.id === conversationId ? { ...entry, lastSeq: Math.max(entry.lastSeq, message.seq), lastAt: message.at } : entry));
        list.sort((a, b) => b.lastSeq - a.lastSeq);
      }
      publish();
    },
    async direct(personId) {
      const conversation = await api.direct(personId);
      if (!list?.some((entry) => entry.id === conversation.id)) await refresh();
      return conversation.id;
    },
    people: () => api.people(),
    receive(push) {
      if (stopped) return;
      if (push.type === "conversations-changed") {
        void refresh();
        return;
      }
      if (push.type === "conversation-voice") {
        voice = [...voice.filter((notice) => notice.conversationId !== push.conversationId), { ...push, at: now() }];
        publish();
        return;
      }
      const { conversationId, message } = push;
      if (threads.has(conversationId)) threads.set(conversationId, merge(threads.get(conversationId) ?? [], [message]));
      const entry = list?.find((candidate) => candidate.id === conversationId);
      if (!entry) {
        // A new conversation, such as a first direct message, joins the list.
        void refresh();
        publish();
        return;
      }
      const mine = message.from.id === me();
      const counts = !mine && !shown.has(conversationId) && message.seq > entry.lastSeq;
      list = (list ?? []).map((candidate) =>
        candidate.id === conversationId
          ? { ...candidate, unread: candidate.unread + (counts ? 1 : 0), lastSeq: Math.max(candidate.lastSeq, message.seq), lastAt: message.at }
          : candidate,
      );
      list.sort((a, b) => b.lastSeq - a.lastSeq);
      publish();
      if (shown.has(conversationId) && !mine) void markRead(conversationId);
    },
    stop() {
      stopped = true;
      listeners.clear();
    },
  };
}
