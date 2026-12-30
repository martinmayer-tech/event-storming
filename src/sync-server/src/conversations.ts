/**
 * Direct and group chat on a board (ADR-0216). A conversation is a direct pair or a named group of
 * one board. The store keeps its members and its messages, so a message reaches a person who is
 * offline, and lasts as long as the board. Only members read a conversation.
 */
import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/** A board holds at most this many groups. */
export const MAX_GROUPS = 20;
/** A group holds at most this many members. */
export const MAX_GROUP_MEMBERS = 50;
/** A board holds at most this many conversations, groups and direct pairs together. */
export const MAX_CONVERSATIONS = 1000;
/** A conversation keeps its newest this many messages. A post past it drops the oldest. */
export const MAX_KEPT_MESSAGES = 2000;
/** A page of messages holds at most this many. */
export const MAX_MESSAGE_PAGE = 200;
/** The longest group name, in characters. */
export const MAX_GROUP_NAME_LENGTH = 40;
/** The longest stored name of a member or a sender. */
const MAX_NAME_LENGTH = 64;

export type ConversationKind = "direct" | "group";

/** A member of a conversation. The subject stays on the server, and the routes send an id. */
export interface ConversationMember {
  subject: string;
  /** The last verified name the server knew (ADR-0023). */
  name: string;
  readSeq: number;
}

export interface Conversation {
  id: string;
  canvasId: string;
  kind: ConversationKind;
  /** A group's name, or null for a direct pair. */
  name: string | null;
  createdBy: string;
  createdAt: string;
  members: ConversationMember[];
}

/** A conversation as one member lists it. */
export interface ConversationSummary extends Conversation {
  /** Messages from others above the member's read number. */
  unread: number;
  /** The number of the newest message, or 0. */
  lastSeq: number;
  /** The time of the newest message, or null. */
  lastAt: string | null;
}

export interface Sender {
  subject: string;
  kind: "human" | "agent";
  name: string;
}

export interface StoredMessage {
  seq: number;
  conversationId: string;
  sender: Sender;
  text: string;
  at: string;
}

/** A person or agent to add, with the name to show until they come by themselves. */
export interface NewMember {
  subject: string;
  name: string;
}

export type GroupResult =
  | { ok: true; conversation: Conversation; removed: string[] }
  | { ok: false; reason: "not-found" | "name-taken" | "full" };

export interface ConversationStore {
  /** The conversations of a board that hold `subject`, with unread counts, newest activity first. */
  listFor(canvasId: string, subject: string): Promise<ConversationSummary[]>;
  /** One conversation of a board, or null. */
  get(canvasId: string, id: string): Promise<Conversation | null>;
  /** Every group of a board, for its owner. */
  groups(canvasId: string): Promise<Conversation[]>;
  /** The direct pair of two subjects on a board. It makes the pair on first use. Null when the board is full. */
  direct(canvasId: string, me: NewMember, other: NewMember): Promise<Conversation | null>;
  createGroup(canvasId: string, name: string, members: NewMember[], createdBy: string): Promise<GroupResult>;
  /** Renames a group or sets its members. `removed` lists the subjects that left. */
  updateGroup(canvasId: string, id: string, patch: { name?: string; members?: NewMember[] }): Promise<GroupResult>;
  /** Deletes a group with its messages. Returns the subjects that were members, or null. */
  deleteGroup(canvasId: string, id: string): Promise<string[] | null>;
  /** Stores a message. The caller checked the membership. */
  post(conversationId: string, sender: Sender, text: string): Promise<StoredMessage>;
  /** Messages above `after`, oldest first, at most `limit`. */
  messages(conversationId: string, after: number, limit: number): Promise<StoredMessage[]>;
  /** Raises the member's read number to `seq`, never lowers it. Keeps the name fresh. */
  markRead(conversationId: string, subject: string, seq: number): Promise<void>;
  /** Keeps a member's name fresh on every conversation of the board. */
  rename(canvasId: string, subject: string, name: string): Promise<void>;
  /**
   * Takes `subject` out of every group of the board, after a loss of board access. Returns the ids
   * of every conversation of the board that held them, direct pairs included.
   */
  leaveBoard(canvasId: string, subject: string): Promise<string[]>;
}

/** Trims a group name and checks its length. Null for a bad name. */
export function normaliseGroupName(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const name = value.replace(/\s+/g, " ").trim();
  // Control characters would read badly in every list.
  if (name.length === 0 || /\p{Cc}/u.test(name) || Array.from(name).length > MAX_GROUP_NAME_LENGTH) return null;
  return name;
}

function shortName(name: string): string {
  const trimmed = Array.from(name.trim()).slice(0, MAX_NAME_LENGTH).join("");
  return trimmed === "" ? "Someone" : trimmed;
}

function pairKey(a: string, b: string): string {
  return JSON.stringify([a, b].sort());
}

function uniqueMembers(members: readonly NewMember[]): NewMember[] {
  const seen = new Map<string, NewMember>();
  for (const member of members) if (!seen.has(member.subject)) seen.set(member.subject, { subject: member.subject, name: shortName(member.name) });
  return [...seen.values()];
}

function copy(conversation: Conversation): Conversation {
  return { ...conversation, members: conversation.members.map((member) => ({ ...member })) };
}

/** Keeps conversations in memory. Tests and `SYNC_STORAGE=memory` use it. */
export function createMemoryConversationStore(now: () => number = Date.now): ConversationStore {
  const conversations = new Map<string, Conversation & { pair: string | null }>();
  const messages = new Map<string, StoredMessage[]>();
  let last = 0;

  const ofBoard = (canvasId: string) => [...conversations.values()].filter((entry) => entry.canvasId === canvasId);
  const nameTaken = (canvasId: string, name: string, except?: string) =>
    ofBoard(canvasId).some((entry) => entry.id !== except && entry.name?.toLowerCase() === name.toLowerCase());

  function summary(entry: Conversation, subject: string): ConversationSummary {
    const list = messages.get(entry.id) ?? [];
    const read = entry.members.find((member) => member.subject === subject)?.readSeq ?? 0;
    const newest = list[list.length - 1];
    return {
      ...copy(entry),
      unread: list.filter((message) => message.seq > read && message.sender.subject !== subject).length,
      lastSeq: newest?.seq ?? 0,
      lastAt: newest?.at ?? null,
    };
  }

  function make(canvasId: string, kind: ConversationKind, name: string | null, members: NewMember[], createdBy: string, pair: string | null) {
    const entry = {
      id: randomUUID(),
      canvasId,
      kind,
      name,
      createdBy,
      createdAt: new Date(now()).toISOString(),
      members: members.map((member) => ({ subject: member.subject, name: shortName(member.name), readSeq: 0 })),
      pair,
    };
    conversations.set(entry.id, entry);
    return entry;
  }

  const strip = (entry: Conversation & { pair: string | null }): Conversation => {
    const { id, canvasId, kind, name, createdBy, createdAt, members } = entry;
    return copy({ id, canvasId, kind, name, createdBy, createdAt, members });
  };

  return {
    async listFor(canvasId, subject) {
      return ofBoard(canvasId)
        .filter((entry) => entry.members.some((member) => member.subject === subject))
        .map((entry) => summary(strip(entry), subject))
        .sort((a, b) => b.lastSeq - a.lastSeq || a.createdAt.localeCompare(b.createdAt));
    },
    async get(canvasId, id) {
      const entry = conversations.get(id);
      return entry && entry.canvasId === canvasId ? strip(entry) : null;
    },
    async groups(canvasId) {
      return ofBoard(canvasId)
        .filter((entry) => entry.kind === "group")
        .map(strip)
        .sort((a, b) => (a.name ?? "").localeCompare(b.name ?? ""));
    },
    async direct(canvasId, me, other) {
      const key = pairKey(me.subject, other.subject);
      const found = ofBoard(canvasId).find((entry) => entry.pair === key);
      if (found) return strip(found);
      if (ofBoard(canvasId).length >= MAX_CONVERSATIONS) return null;
      return strip(make(canvasId, "direct", null, uniqueMembers([me, other]), me.subject, key));
    },
    async createGroup(canvasId, name, members, createdBy) {
      const board = ofBoard(canvasId);
      if (board.filter((entry) => entry.kind === "group").length >= MAX_GROUPS || board.length >= MAX_CONVERSATIONS) {
        return { ok: false, reason: "full" };
      }
      if (nameTaken(canvasId, name)) return { ok: false, reason: "name-taken" };
      return { ok: true, conversation: strip(make(canvasId, "group", name, uniqueMembers(members), createdBy, null)), removed: [] };
    },
    async updateGroup(canvasId, id, patch) {
      const entry = conversations.get(id);
      if (!entry || entry.canvasId !== canvasId || entry.kind !== "group") return { ok: false, reason: "not-found" };
      if (patch.name !== undefined && nameTaken(canvasId, patch.name, id)) return { ok: false, reason: "name-taken" };
      if (patch.name !== undefined) entry.name = patch.name;
      let removed: string[] = [];
      if (patch.members !== undefined) {
        const next = uniqueMembers(patch.members);
        const keep = new Set(next.map((member) => member.subject));
        removed = entry.members.filter((member) => !keep.has(member.subject)).map((member) => member.subject);
        const old = new Map(entry.members.map((member) => [member.subject, member]));
        entry.members = next.map((member) => old.get(member.subject) ?? { subject: member.subject, name: member.name, readSeq: 0 });
      }
      return { ok: true, conversation: strip(entry), removed };
    },
    async deleteGroup(canvasId, id) {
      const entry = conversations.get(id);
      if (!entry || entry.canvasId !== canvasId || entry.kind !== "group") return null;
      conversations.delete(id);
      messages.delete(id);
      return entry.members.map((member) => member.subject);
    },
    async post(conversationId, sender, text) {
      last += 1;
      const message: StoredMessage = {
        seq: last,
        conversationId,
        sender: { ...sender, name: shortName(sender.name) },
        text,
        at: new Date(now()).toISOString(),
      };
      const list = [...(messages.get(conversationId) ?? []), message];
      messages.set(conversationId, list.slice(-MAX_KEPT_MESSAGES));
      return { ...message, sender: { ...message.sender } };
    },
    async messages(conversationId, after, limit) {
      return (messages.get(conversationId) ?? [])
        .filter((message) => message.seq > after)
        .slice(0, limit)
        .map((message) => ({ ...message, sender: { ...message.sender } }));
    },
    async markRead(conversationId, subject, seq) {
      const member = conversations.get(conversationId)?.members.find((entry) => entry.subject === subject);
      if (member) member.readSeq = Math.max(member.readSeq, seq);
    },
    async rename(canvasId, subject, name) {
      for (const entry of ofBoard(canvasId)) {
        const member = entry.members.find((candidate) => candidate.subject === subject);
        if (member) member.name = shortName(name);
      }
    },
    async leaveBoard(canvasId, subject) {
      const held: string[] = [];
      for (const entry of ofBoard(canvasId)) {
        if (!entry.members.some((member) => member.subject === subject)) continue;
        held.push(entry.id);
        if (entry.kind === "group") entry.members = entry.members.filter((member) => member.subject !== subject);
      }
      return held;
    },
  };
}

interface ConversationRow {
  conversation_id: string;
  canvas_id: string;
  kind: ConversationKind;
  name: string | null;
  created_by: string;
  created_at: Date;
}

interface MemberRow {
  conversation_id: string;
  subject: string;
  name: string;
  read_seq: string;
}

interface MessageRow {
  seq: string;
  conversation_id: string;
  sender_subject: string;
  sender_kind: "human" | "agent";
  sender_name: string;
  body: string;
  sent_at: Date;
}

function messageOf(row: MessageRow): StoredMessage {
  return {
    seq: Number(row.seq),
    conversationId: row.conversation_id,
    sender: { subject: row.sender_subject, kind: row.sender_kind, name: row.sender_name },
    text: row.body,
    at: row.sent_at.toISOString(),
  };
}

/** Postgres answers 23505 when a unique index refuses a row. */
function isUniqueViolation(error: unknown): boolean {
  return typeof error === "object" && error !== null && (error as { code?: unknown }).code === "23505";
}

/** Keeps conversations in PostgreSQL, in the tables of migration 013. */
export function createPostgresConversationStore(options: { pool: pg.Pool; log: Logger }): ConversationStore {
  const { pool, log } = options;

  async function query<T extends pg.QueryResultRow>(client: pg.Pool | pg.PoolClient, text: string, values: unknown[]): Promise<pg.QueryResult<T>> {
    try {
      return await client.query<T>(text, values);
    } catch (error) {
      // A refused name is an answer, not a fault, so it needs no log line.
      if (!isUniqueViolation(error)) log({ event: "storage-error", store: "conversations", code: errorCode(error) });
      throw error;
    }
  }

  async function inTransaction<T>(run: (client: pg.PoolClient) => Promise<T>): Promise<T> {
    const client = await pool.connect();
    try {
      await client.query("begin");
      const result = await run(client);
      await client.query("commit");
      return result;
    } catch (error) {
      await client.query("rollback").catch(() => undefined);
      throw error;
    } finally {
      client.release();
    }
  }

  async function load(client: pg.Pool | pg.PoolClient, rows: ConversationRow[]): Promise<Conversation[]> {
    if (rows.length === 0) return [];
    const members = await query<MemberRow>(
      client,
      "select conversation_id, subject, name, read_seq from canvas_conversation_members where conversation_id = any($1) order by name, subject",
      [rows.map((row) => row.conversation_id)],
    );
    const byConversation = new Map<string, ConversationMember[]>();
    for (const row of members.rows) {
      const list = byConversation.get(row.conversation_id) ?? [];
      list.push({ subject: row.subject, name: row.name, readSeq: Number(row.read_seq) });
      byConversation.set(row.conversation_id, list);
    }
    return rows.map((row) => ({
      id: row.conversation_id,
      canvasId: row.canvas_id,
      kind: row.kind,
      name: row.name,
      createdBy: row.created_by,
      createdAt: row.created_at.toISOString(),
      members: byConversation.get(row.conversation_id) ?? [],
    }));
  }

  async function getWith(client: pg.Pool | pg.PoolClient, canvasId: string, id: string): Promise<Conversation | null> {
    const rows = await query<ConversationRow>(
      client,
      "select conversation_id, canvas_id, kind, name, created_by, created_at from canvas_conversations where canvas_id = $1 and conversation_id = $2",
      [canvasId, id],
    );
    return (await load(client, rows.rows))[0] ?? null;
  }

  async function addMembers(client: pg.PoolClient, id: string, members: NewMember[]): Promise<void> {
    if (members.length === 0) return;
    await query(
      client,
      `insert into canvas_conversation_members (conversation_id, subject, name)
       select $1, subject, name from unnest($2::text[], $3::text[]) as added (subject, name)
       on conflict (conversation_id, subject) do nothing`,
      [id, members.map((member) => member.subject), members.map((member) => shortName(member.name))],
    );
  }

  /** Locks the board's conversations, so two creates can't both pass a cap. */
  async function lockBoard(client: pg.PoolClient, canvasId: string): Promise<void> {
    await query(client, "select pg_advisory_xact_lock(hashtext('conversations:' || $1))", [canvasId]);
  }

  return {
    async listFor(canvasId, subject) {
      const rows = await query<ConversationRow>(
        pool,
        `select c.conversation_id, c.canvas_id, c.kind, c.name, c.created_by, c.created_at
         from canvas_conversations c join canvas_conversation_members m using (conversation_id)
         where c.canvas_id = $1 and m.subject = $2`,
        [canvasId, subject],
      );
      const conversations = await load(pool, rows.rows);
      if (conversations.length === 0) return [];
      const counts = await query<{ conversation_id: string; unread: string; last_seq: string | null; last_at: Date | null }>(
        pool,
        `select m.conversation_id,
                (select count(*) from canvas_conversation_messages x
                  where x.conversation_id = m.conversation_id and x.seq > m.read_seq and x.sender_subject <> m.subject) as unread,
                (select max(seq) from canvas_conversation_messages x where x.conversation_id = m.conversation_id) as last_seq,
                (select max(sent_at) from canvas_conversation_messages x where x.conversation_id = m.conversation_id) as last_at
         from canvas_conversation_members m
         where m.conversation_id = any($1) and m.subject = $2`,
        [conversations.map((entry) => entry.id), subject],
      );
      const byId = new Map(counts.rows.map((row) => [row.conversation_id, row]));
      return conversations
        .map((entry) => {
          const row = byId.get(entry.id);
          return {
            ...entry,
            unread: Number(row?.unread ?? 0),
            lastSeq: Number(row?.last_seq ?? 0),
            lastAt: row?.last_at ? row.last_at.toISOString() : null,
          };
        })
        .sort((a, b) => b.lastSeq - a.lastSeq || a.createdAt.localeCompare(b.createdAt));
    },
    get: (canvasId, id) => getWith(pool, canvasId, id),
    async groups(canvasId) {
      const rows = await query<ConversationRow>(
        pool,
        "select conversation_id, canvas_id, kind, name, created_by, created_at from canvas_conversations where canvas_id = $1 and kind = 'group' order by lower(name)",
        [canvasId],
      );
      return load(pool, rows.rows);
    },
    async direct(canvasId, me, other) {
      const key = pairKey(me.subject, other.subject);
      const find = async (client: pg.Pool | pg.PoolClient) => {
        const rows = await query<ConversationRow>(
          client,
          "select conversation_id, canvas_id, kind, name, created_by, created_at from canvas_conversations where canvas_id = $1 and pair_key = $2",
          [canvasId, key],
        );
        return (await load(client, rows.rows))[0] ?? null;
      };
      const found = await find(pool);
      if (found) return found;
      return inTransaction(async (client) => {
        await lockBoard(client, canvasId);
        const raced = await find(client);
        if (raced) return raced;
        const count = await query<{ count: string }>(client, "select count(*) from canvas_conversations where canvas_id = $1", [canvasId]);
        if (Number(count.rows[0]?.count ?? 0) >= MAX_CONVERSATIONS) return null;
        const id = randomUUID();
        await query(
          client,
          "insert into canvas_conversations (conversation_id, canvas_id, kind, pair_key, created_by) values ($1, $2, 'direct', $3, $4)",
          [id, canvasId, key, me.subject],
        );
        await addMembers(client, id, uniqueMembers([me, other]));
        return getWith(client, canvasId, id);
      });
    },
    async createGroup(canvasId, name, members, createdBy) {
      try {
        return await inTransaction(async (client): Promise<GroupResult> => {
          await lockBoard(client, canvasId);
          const counts = await query<{ groups: string; total: string }>(
            client,
            "select count(*) filter (where kind = 'group') as groups, count(*) as total from canvas_conversations where canvas_id = $1",
            [canvasId],
          );
          const row = counts.rows[0];
          if (Number(row?.groups ?? 0) >= MAX_GROUPS || Number(row?.total ?? 0) >= MAX_CONVERSATIONS) return { ok: false, reason: "full" };
          const id = randomUUID();
          await query(
            client,
            "insert into canvas_conversations (conversation_id, canvas_id, kind, name, created_by) values ($1, $2, 'group', $3, $4)",
            [id, canvasId, name, createdBy],
          );
          await addMembers(client, id, uniqueMembers(members));
          const conversation = await getWith(client, canvasId, id);
          if (!conversation) throw new Error("group vanished");
          return { ok: true, conversation, removed: [] };
        });
      } catch (error) {
        if (isUniqueViolation(error)) return { ok: false, reason: "name-taken" };
        throw error;
      }
    },
    async updateGroup(canvasId, id, patch) {
      try {
        return await inTransaction(async (client): Promise<GroupResult> => {
          const found = await query<{ kind: string }>(
            client,
            "select kind from canvas_conversations where canvas_id = $1 and conversation_id = $2 for update",
            [canvasId, id],
          );
          if (found.rows[0]?.kind !== "group") return { ok: false, reason: "not-found" };
          if (patch.name !== undefined) {
            await query(client, "update canvas_conversations set name = $2 where conversation_id = $1", [id, patch.name]);
          }
          let removed: string[] = [];
          if (patch.members !== undefined) {
            const next = uniqueMembers(patch.members);
            const gone = await query<{ subject: string }>(
              client,
              "delete from canvas_conversation_members where conversation_id = $1 and not (subject = any($2)) returning subject",
              [id, next.map((member) => member.subject)],
            );
            removed = gone.rows.map((row) => row.subject);
            await addMembers(client, id, next);
          }
          const conversation = await getWith(client, canvasId, id);
          if (!conversation) throw new Error("group vanished");
          return { ok: true, conversation, removed };
        });
      } catch (error) {
        if (isUniqueViolation(error)) return { ok: false, reason: "name-taken" };
        throw error;
      }
    },
    async deleteGroup(canvasId, id) {
      return inTransaction(async (client) => {
        const members = await query<{ subject: string }>(
          client,
          `select m.subject from canvas_conversation_members m join canvas_conversations c using (conversation_id)
           where c.canvas_id = $1 and c.conversation_id = $2 and c.kind = 'group'`,
          [canvasId, id],
        );
        const deleted = await query(
          client,
          "delete from canvas_conversations where canvas_id = $1 and conversation_id = $2 and kind = 'group'",
          [canvasId, id],
        );
        return deleted.rowCount === 0 ? null : members.rows.map((row) => row.subject);
      });
    },
    async post(conversationId, sender, text) {
      const inserted = await query<MessageRow>(
        pool,
        `insert into canvas_conversation_messages (conversation_id, sender_subject, sender_kind, sender_name, body)
         values ($1, $2, $3, $4, $5)
         returning seq, conversation_id, sender_subject, sender_kind, sender_name, body, sent_at`,
        [conversationId, sender.subject, sender.kind, shortName(sender.name), text],
      );
      const row = inserted.rows[0];
      if (!row) throw new Error("message not stored");
      // The oldest messages past the cap go. A failed trim keeps the message, and the next post tries again.
      await query(
        pool,
        `delete from canvas_conversation_messages where conversation_id = $1 and seq <= (
           select seq from canvas_conversation_messages where conversation_id = $1 order by seq desc offset $2 limit 1)`,
        [conversationId, MAX_KEPT_MESSAGES],
      ).catch(() => undefined);
      return messageOf(row);
    },
    async messages(conversationId, after, limit) {
      const rows = await query<MessageRow>(
        pool,
        `select seq, conversation_id, sender_subject, sender_kind, sender_name, body, sent_at
         from canvas_conversation_messages where conversation_id = $1 and seq > $2 order by seq limit $3`,
        [conversationId, after, limit],
      );
      return rows.rows.map(messageOf);
    },
    async markRead(conversationId, subject, seq) {
      await query(
        pool,
        "update canvas_conversation_members set read_seq = greatest(read_seq, $3) where conversation_id = $1 and subject = $2",
        [conversationId, subject, seq],
      );
    },
    async rename(canvasId, subject, name) {
      await query(
        pool,
        `update canvas_conversation_members m set name = $3 from canvas_conversations c
         where c.conversation_id = m.conversation_id and c.canvas_id = $1 and m.subject = $2 and m.name <> $3`,
        [canvasId, subject, shortName(name)],
      );
    },
    async leaveBoard(canvasId, subject) {
      return inTransaction(async (client) => {
        const held = await query<{ conversation_id: string }>(
          client,
          `select m.conversation_id from canvas_conversation_members m join canvas_conversations c using (conversation_id)
           where c.canvas_id = $1 and m.subject = $2`,
          [canvasId, subject],
        );
        await query(
          client,
          `delete from canvas_conversation_members m using canvas_conversations c
           where c.conversation_id = m.conversation_id and c.canvas_id = $1 and c.kind = 'group' and m.subject = $2`,
          [canvasId, subject],
        );
        return held.rows.map((row) => row.conversation_id);
      });
    },
  };
}
