import type { Mailer } from "./mailer";
import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import { Server, type Connection } from "@hocuspocus/server";
import {
  CanvasLimitError,
  createMemoryAccessStore,
  createPostgresAccessStore,
  type AccessStore,
  type Role,
} from "./access";
import {
  createMemoryAgentTokenStore,
  createPostgresAgentTokenStore,
  type AgentTokenStore,
} from "./agentTokens";
import { agentName, agentSubject, createApiHandler, createCallerResolver, type CallerResolver } from "./api";
import { applyDueEmailChanges, createTeamHandler, type TeamDirectory } from "./team";
import {
  createMemoryEmailChangeStore,
  createPostgresEmailChangeStore,
  EMAIL_CHANGE_CHECK_MS,
  type EmailChangeStore,
} from "./emailChanges";
import { InvalidTokenError, type TokenVerifier } from "./auth";
import { createAwarenessFilter } from "./awarenessFilter";
import { createCanvasApiHandler } from "./canvasApi";
import { createCanvasListHandler } from "./canvasList";
import {
  createMemorySupportRequestStore,
  createPostgresSupportRequestStore,
  type SupportRequestStore,
} from "./supportRequests";
import { createMessagePace, PACE_SYNC_REQUEST_MESSAGES } from "./messagePace";
import { createCallLimiter, createRateLimiter } from "./rateLimit";
import { IMAGE_RATE_LIMIT, IMAGE_RATE_WINDOW_MS } from "./boardImage";
import {
  createMemoryTutorialProgressStore,
  createPostgresTutorialProgressStore,
  PROGRESS_RATE_LIMIT,
  PROGRESS_RATE_WINDOW_MS,
} from "./tutorialProgress";
import { createProximityChat } from "./proximityChat";
import { createMemoryConversationStore, createPostgresConversationStore, type ConversationStore } from "./conversations";
import {
  CONVERSATION_RATE_LIMIT,
  CONVERSATION_RATE_WINDOW_MS,
  conversationSpace,
  createConversationApiHandler,
  type ConversationPush,
  type Participant,
} from "./conversationsApi";
import { spaceOf, type ProximityClient } from "./proximity";
import { createEventStreams, scheduleExpiry } from "./events";
import {
  createHistoryRecorder,
  createMemoryHistoryStore,
  createPostgresHistoryStore,
  type HistoryEntry,
  type HistoryStore,
} from "./history";
import { createPresenceRegistry, personFullName, personName, presenceActorOf, type PresenceEntry } from "./presence";
import { createMemoryDocumentStore, createPostgresStorage } from "./storage";
import { EPOCH_PARAMETER, epochMatches, epochMessage, FIRST_EPOCH, readRestoreEpoch, RESTORED_REASON } from "./restoreEpoch";
import {
  createMemorySnapshotStore,
  createPostgresSnapshotStore,
  createSnapshotRecorder,
  type SnapshotMeta,
  type SnapshotStore,
} from "./snapshots";
import { createMemoryBoardFileStore, createPostgresBoardFileStore, type BoardFileStore } from "./boardFiles";
import type { LinkPreview } from "./linkFetch";
import { createUpdateCheck } from "./updateCheck";
import { createVersionHandler, readServerVersion } from "./version";
import { DEFAULT_CANVAS_NAME, peopleOf, renamePerson, setPersonName } from "@event-storming/board-model";
import { createFollowLimiter, mayNarrate, parseFollowView, peopleName, selfMessage } from "./workshopRelay";

export {
  createMemoryAccessStore,
  createPostgresAccessStore,
  type AccessStore,
  type AccessUser,
  type CanvasAccess,
  type Invite,
  type InviteRole,
  type Member,
  type PutInviteResult,
  type HandOverResult,
  type Heir,
  type OpenableCanvas,
  type RemoveMemberResult,
  type Role,
} from "./access";
export {
  AGENT_TOKEN_PATTERN,
  AgentTokenError,
  createMemoryAgentTokenStore,
  createPostgresAgentTokenStore,
  type AgentToken,
  type AgentTokenRole,
  type AgentTokenStore,
} from "./agentTokens";
export {
  agentSubject,
  type AgentCaller,
  type Caller,
  type CallerResolver,
  type HumanCaller,
} from "./api";
export {
  CANVAS_API_ROUTES,
  type RestActor,
  type RestContext,
} from "./canvasApi";
export {
  createHistoryRecorder,
  createMemoryHistoryStore,
  createPostgresHistoryStore,
  type HistoryEntry,
  type HistoryPage,
  type HistoryStore,
} from "./history";
export {
  createMemorySnapshotStore,
  createPostgresSnapshotStore,
  type SnapshotMeta,
  type SnapshotStore,
} from "./snapshots";
export {
  createMemorySupportRequestStore,
  createPostgresSupportRequestStore,
  type SupportRequest,
  type SupportRequestKind,
  type SupportRequestStatus,
  type SupportRequestStore,
} from "./supportRequests";
export {
  carryOutRemoval,
  DEFAULT_SUPPORT_EMAIL,
  mayGrant,
  mayInherit,
  mayManage,
  PersonExistsError,
  TEAM_REALM_ROLES,
  TeamDirectoryError,
  type NewPerson,
  type Person,
  type PersonPatch,
  type SetupAction,
  type TeamDirectory,
  type TeamRole,
} from "./team";
export {
  createMemoryEmailChangeStore,
  createPostgresEmailChangeStore,
  EMAIL_CHANGE_DELAY_MS,
  type EmailChange,
  type EmailChangeStore,
} from "./emailChanges";
export { createKeycloakDirectory, MAX_TEAM_SIZE, type KeycloakDirectoryOptions } from "./keycloakDirectory";
export {
  createTokenVerifier,
  InvalidTokenError,
  type TokenVerifier,
  type TokenVerifierOptions,
  type VerifiedToken,
} from "./auth";

export type LogEvent = Record<string, unknown>;
export type Logger = (event: LogEvent) => void;

export interface SyncServerOptions {
  port: number;
  host?: string;
  logger?: Logger;
  /** PostgreSQL connection string. Without it the server keeps canvases in memory. */
  databaseUrl?: string;
  /** The restore epoch, for tests. Defaults to the database's, or the first epoch in memory mode (ADR-0214). */
  restoreEpoch?: string;
  /** Checks the access token on every connection. */
  auth: { verifier: TokenVerifier };
  /**
   * Exact browser origins the server accepts, such as `http://localhost:5173`. A request with
   * no Origin header passes this check and still needs a token (ADR-0015).
   */
  allowedOrigins: string[];
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store. */
  accessStore?: AccessStore;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store. */
  agentTokenStore?: AgentTokenStore;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store. */
  historyStore?: HistoryStore;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store (ADR-0210). */
  snapshotStore?: SnapshotStore;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store (ADR-0216). */
  conversationStore?: ConversationStore;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store (ADR-0252). */
  fileStore?: BoardFileStore;
  /** Fetches link previews through the guard of ADR-0253. Tests swap it. */
  fetchLinkPreview?: (url: string) => Promise<{ preview: LinkPreview; image?: Uint8Array }>;
  /** The server clock, for limits and stores. Defaults to `Date.now`. */
  now?: () => number;
  /** The proximity service for voice and chat (ADR-0213). Without it the ticket route answers 503. */
  proximity?: ProximityClient;
  /** The people of the team in Keycloak (ADR-0169). Without it the team API answers 503. */
  teamDirectory?: TeamDirectory;
  /** Sends the server's own email, such as support requests (ADR-0175). Without it no such mail goes out. */
  mailer?: Mailer;
  /** Where support requests about Owners go (0000160). Defaults to `event-storming@martinmayer.tech`. */
  supportEmail?: string;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store. */
  supportRequestStore?: SupportRequestStore;
  /** Defaults to the PostgreSQL store when databaseUrl is set, else to a memory store (0000161). */
  emailChangeStore?: EmailChangeStore;
  /** How often the server applies the email changes that are due. Defaults to five minutes. Zero turns the timer off. */
  emailChangeCheckMs?: number;
}

/**
 * Why closeConnections runs (ADR-0084). `access-lost` follows a revocation or a removal.
 * `role-changed` follows a new role, which leaves stream access as it was. `renamed` follows a token
 * rename (ADR-0215), so the sockets come back under the new name. Streams stay open for both.
 */
export type CloseCause = "access-lost" | "role-changed" | "renamed";

/** Hears every closeConnections call, such as a token revocation or a member removal. */
export type ConnectionsClosedListener = (canvasId: string, subject: string, cause: CloseCause) => void;

export interface SyncServer {
  port: number;
  url: string;
  /** The membership store the server checks on every connection. */
  accessStore: AccessStore;
  /** The agent token store the server checks on every agent call (ADR-0019). */
  agentTokens: AgentTokenStore;
  /** Turns a bearer token into a human or agent caller for one canvas. */
  resolveCaller: CallerResolver;
  /**
   * Closes every open connection of `subject` on `canvasId` at once, so the client reconnects
   * and meets its new role or a refusal. Returns the number of connections closed.
   */
  closeConnections: (canvasId: string, subject: string, cause?: CloseCause) => number;
  /**
   * Calls `listener` on every closeConnections call, so other connection kinds such as event
   * streams close on the same signal. Returns a function that removes the listener.
   */
  onConnectionsClosed: (listener: ConnectionsClosedListener) => () => void;
  /** Applies the Owner email changes due at `now`, which defaults to the server clock (0000161). Returns how many applied. */
  applyDueEmailChanges: (now?: Date) => Promise<number>;
  stop: () => Promise<void>;
}

/** The context `onAuthenticate` hands to every later hook of a connection. */
export interface ConnectionContext {
  /** A person signed in through OIDC, or an agent token. */
  kind: "human" | "agent";
  /** The OIDC subject, or `agent:{tokenId}` for an agent token. */
  subject: string;
  /** Set for an agent token only. */
  tokenId?: string;
  /** The display name, from verified data only (ADR-0023). Never an email. */
  name: string;
  /** The verified full name that the avatar tooltip shows, when it passes the name rule (ADR-0239). People only. */
  fullName?: string;
  role: Role;
  expiresAt: number;
  /** The access version read before the role lookup. */
  accessVersion: number;
}

const MAX_CANVAS_ID_LENGTH = 64;
const CANVAS_ID_PATTERN = new RegExp(`^[a-z0-9-]{1,${MAX_CANVAS_ID_LENGTH}}$`);
/** A provider sends all its offline changes as one message on reconnect, so the cap leaves room for them (ADR-0087). */
const MAX_MESSAGE_BYTES = 16 * 1024 * 1024;
/** The Yjs sync message that asks for the whole canvas. */
const SYNC_STEP_1 = 0;
/** WebSocket close code for a connection the server ends on purpose. */
const CLOSE_CODE = 4401;
/** How long the server refuses a removed person's tokens: longer than any access token lives. */
const BLOCK_MS = 60 * 60 * 1000;

export function isValidCanvasId(id: string): boolean {
  return CANVAS_ID_PATTERN.test(id);
}

/** The server refuses a longer Origin header without comparing it. */
export const MAX_ORIGIN_LENGTH = 2048;

/**
 * True when the request carries no Origin header, or one that equals a listed origin exactly.
 * Never matches a pattern or a prefix.
 */
export function isAllowedOrigin(origin: string | null | undefined, allowed: readonly string[]): boolean {
  if (origin === null || origin === undefined) return true;
  if (origin.length === 0 || origin.length > MAX_ORIGIN_LENGTH) return false;
  return allowed.includes(origin.trim());
}

/** Splits a comma-separated origin list, trims each entry, and drops empty ones. */
export function parseAllowedOrigins(value: string | undefined): string[] {
  return (value ?? "")
    .split(",")
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

/** Answers one HTTP request and returns true, or returns false to pass it on. */
export type RequestHandler = (
  request: IncomingMessage,
  response: ServerResponse,
) => boolean | Promise<boolean>;

function healthHandler(request: IncomingMessage, response: ServerResponse): boolean {
  const path = (request.url ?? "").split("?")[0];
  if (path !== "/health") return false;
  response.writeHead(request.method === "GET" ? 200 : 404, { "Content-Type": "application/json" });
  // A known path called with another method returns 404 not-found, as the spec states (ADR-0128).
  response.end(JSON.stringify(request.method === "GET" ? { status: "ok" } : { error: "not-found" }));
  return true;
}

const stdoutLogger: Logger = (event) => {
  process.stdout.write(`${JSON.stringify({ time: new Date().toISOString(), ...event })}\n`);
};

interface TrackedConnection {
  canvasId: string;
  subject: string;
  connection: Connection;
  /** A random key of the connection, for its stateless messages and the follow limit. */
  key: string;
  kind: "human" | "agent";
  /** The verified display name (ADR-0023). */
  name: string;
  timer?: NodeJS.Timeout;
  /** Ends the connection's presence hold. */
  leave?: () => void;
}

export async function createSyncServer(options: SyncServerOptions): Promise<SyncServer> {
  const log = options.logger ?? stdoutLogger;
  const { verifier } = options.auth;
  const allowedOrigins = options.allowedOrigins.map((origin) => origin.trim()).filter(Boolean);

  const storage = options.databaseUrl
    ? createPostgresStorage({ databaseUrl: options.databaseUrl, log })
    : undefined;
  // Fail fast: migrate before the server accepts any connection.
  await storage?.start();
  // `restore.sh` restarts the server after a restore, so one read at start is enough (ADR-0214).
  let restoreEpoch = options.restoreEpoch ?? FIRST_EPOCH;
  if (storage && options.restoreEpoch === undefined) {
    try {
      restoreEpoch = await readRestoreEpoch(storage.pool);
    } catch (error) {
      await storage.stop().catch(() => undefined);
      throw error;
    }
  }
  // Memory mode keeps each canvas state too, so a canvas survives its unload (ADR-0103).
  const documentStore = storage ?? createMemoryDocumentStore(log, options.now);

  const accessStore =
    options.accessStore ??
    (storage
      ? createPostgresAccessStore({ pool: storage.pool, log })
      : createMemoryAccessStore({ log }));
  const agentTokens =
    options.agentTokenStore ??
    (storage
      ? createPostgresAgentTokenStore({ pool: storage.pool, log })
      : createMemoryAgentTokenStore({ log }));
  const tutorialProgressStore = storage
    ? createPostgresTutorialProgressStore({ pool: storage.pool, log })
    : createMemoryTutorialProgressStore();
  const historyStore =
    options.historyStore ??
    (storage ? createPostgresHistoryStore({ pool: storage.pool, log }) : createMemoryHistoryStore());
  const snapshotStore =
    options.snapshotStore ??
    (storage ? createPostgresSnapshotStore({ pool: storage.pool, log }) : createMemorySnapshotStore(options.now));
  const fileStore =
    options.fileStore ?? (storage ? createPostgresBoardFileStore({ pool: storage.pool, log }) : createMemoryBoardFileStore(options.now));
  const conversations =
    options.conversationStore ??
    (storage ? createPostgresConversationStore({ pool: storage.pool, log }) : createMemoryConversationStore(options.now));
  const supportRequests =
    options.supportRequestStore ??
    (storage ? createPostgresSupportRequestStore({ pool: storage.pool, log }) : createMemorySupportRequestStore());
  // A removed person's access token stays valid for minutes, so the server refuses it meanwhile (ADR-0169).
  const blockedUntil = new Map<string, number>();
  const clock = options.now ?? Date.now;
  function isBlocked(subject: string): boolean {
    const until = blockedUntil.get(subject);
    if (until === undefined) return false;
    if (until > clock()) return true;
    blockedUntil.delete(subject);
    return false;
  }
  function blockSubject(subject: string, blocked: boolean): void {
    if (blocked) blockedUntil.set(subject, clock() + BLOCK_MS);
    else blockedUntil.delete(subject);
  }
  const emailChanges =
    options.emailChangeStore ??
    (storage ? createPostgresEmailChangeStore({ pool: storage.pool, log }) : createMemoryEmailChangeStore());
  // A run never overlaps the one before, so a slow directory can't apply a change twice.
  let applying: Promise<number> | null = null;
  async function applyDue(now = new Date(clock())): Promise<number> {
    const directory = options.teamDirectory;
    if (!directory) return 0;
    while (applying) await applying.catch(() => undefined);
    applying = applyDueEmailChanges({ directory, store: emailChanges, log }, now);
    try {
      return await applying;
    } finally {
      applying = null;
    }
  }
  const checkMs = options.emailChangeCheckMs ?? EMAIL_CHANGE_CHECK_MS;
  const emailChangeTimer =
    options.teamDirectory && checkMs > 0
      ? setInterval(() => {
          applyDue().catch(() => log({ event: "email-change-check-failed" }));
        }, checkMs)
      : undefined;
  emailChangeTimer?.unref();
  const resolveCaller = createCallerResolver({ verifier, agentTokens, log, isBlocked });

  const tracked = new Set<TrackedConnection>();
  // The update check on a shadow document per loaded canvas (REQ-004, ADR-0020).
  const updateCheck = createUpdateCheck({ log });
  /** Follow-me views per connection, so one narrator cannot flood the canvas (ADR-0191). */
  const followLimiter = createFollowLimiter();

  /** The stateless presence push (ADR-0023). It never changes the Yjs document. */
  const presencePush = (actors: PresenceEntry[]) => JSON.stringify({ type: "presence", actors });
  /** Counts presence pushes, so a new connection that a push reached gets no second copy. */
  let presencePushes = 0;
  const presence = createPresenceRegistry({
    onChange(canvasId, actors) {
      presencePushes += 1;
      const payload = presencePush(actors);
      for (const entry of tracked) {
        if (entry.canvasId === canvasId) entry.connection.sendStateless(payload);
      }
    },
  });

  /** The stateless history push (ADR-0023). It goes to each connection of the canvas. */
  const historyRecorder = createHistoryRecorder({
    store: historyStore,
    log,
    onEntry(canvasId, entry: HistoryEntry) {
      const payload = JSON.stringify({ type: "history", entry });
      for (const target of tracked) {
        if (target.canvasId === canvasId) target.connection.sendStateless(payload);
      }
    },
  });
  /** The detach function of each loaded document's history observer. */
  const detachHistory = new Map<string, () => void>();
  /** A new snapshot goes to each connection of the canvas, so an open list shows it (ADR-0210). */
  const pushSnapshot = (canvasId: string, snapshot: SnapshotMeta) => {
    const { kind, name } = snapshot.createdBy;
    const payload = JSON.stringify({ type: "snapshot", snapshot: { ...snapshot, createdBy: { kind, name } } });
    for (const target of tracked) {
      if (target.canvasId === canvasId) target.connection.sendStateless(payload);
    }
  };
  /** Saves an automatic snapshot at each workshop step change (ADR-0210). */
  const snapshotRecorder = createSnapshotRecorder({ store: snapshotStore, log, onSaved: pushSnapshot });
  const detachSnapshots = new Map<string, () => void>();

  /** Each open connection by its key. Voice and chat run in the proximity service (ADR-0213). */
  const byKey = new Map<string, TrackedConnection>();

  /** Keeps a heartbeat, a cursor, and an edit per connection in the awareness of a canvas (ADR-0150, ADR-0209). */
  const filterAwareness = createAwarenessFilter({
    ...(options.now ? { now: options.now } : {}),
    onFlood: (canvasId) => log({ event: "awareness-dropped", canvasId, reason: "rate-limited" }),
    // The page learns when its edit began, so it applies the same lock rule as every other page.
    onEditStart: (connection, since) => (connection as Connection).sendStateless(JSON.stringify({ type: "edit-start", since })),
  });

  /** Slows a sender whose live messages come too fast (ADR-0161). */
  const pace = createMessagePace({
    ...(options.now ? { now: options.now } : {}),
    onSlow: (canvasId, subject) => log({ event: "messages-slowed", canvasId, subject }),
  });

  function release(entry: TrackedConnection): void {
    clearTimeout(entry.timer);
    tracked.delete(entry);
    entry.leave?.();
    // A closed link ends its lock at once (ADR-0209).
    filterAwareness.release(entry.canvasId, entry.connection);
    byKey.delete(entry.key);
  }

  /**
   * Ends the document connection and its socket, so the provider reconnects with a fresh token.
   * A provider ignores a document-level close alone. A socket that carries several canvases
   * reconnects them all, and each one passes the checks again.
   */
  function closeTracked(entry: TrackedConnection, reason: string): void {
    release(entry);
    entry.connection.close({ code: CLOSE_CODE, reason });
    entry.connection.webSocket.close(CLOSE_CODE, reason);
  }

  // A change bumps the version, so a connection whose role lookup was in flight closes too.
  const accessVersions = new Map<string, number>();
  const accessKey = (canvasId: string, subject: string) => `${canvasId}\u0000${subject}`;
  const accessVersion = (canvasId: string, subject: string) =>
    accessVersions.get(accessKey(canvasId, subject)) ?? 0;

  const closeListeners = new Set<ConnectionsClosedListener>();

  function closeConnections(canvasId: string, subject: string, cause: CloseCause = "access-lost"): number {
    const key = accessKey(canvasId, subject);
    accessVersions.set(key, (accessVersions.get(key) ?? 0) + 1);
    let closed = 0;
    for (const entry of [...tracked]) {
      if (entry.canvasId !== canvasId || entry.subject !== subject) continue;
      log({ event: "connection-closed", canvasId, subject, reason: "access-changed" });
      closeTracked(entry, "access-changed");
      closed += 1;
    }
    for (const listener of closeListeners) {
      try {
        listener(canvasId, subject, cause);
      } catch {
        // One failing listener must not keep the others from closing their connections.
        log({ event: "close-listener-error", canvasId });
      }
    }
    return closed;
  }

  /**
   * Shows a renamed agent under its new name on each of its boards (ADR-0215). Presence takes the name at
   * once. The open sockets close, so they come back under it. The people map, which stickies, the report,
   * and board images read, takes it too, on a board that already names the agent. A board that fails
   * keeps the old name until the agent's next write, and the others go on.
   */
  async function refreshAgentName(tokenId: string, name: string, canvasIds: readonly string[]): Promise<void> {
    const subject = agentSubject(tokenId);
    const shown = agentName(tokenId, name);
    for (const canvasId of canvasIds) {
      presence.rename(canvasId, { kind: "agent", id: tokenId, name: shown });
      closeConnections(canvasId, subject, "renamed");
      try {
        const connection = await server.hocuspocus.openDirectConnection(canvasId, { source: "rename" });
        try {
          await connection.transact((doc) => {
            renamePerson(doc, subject, peopleName(shown));
          });
        } finally {
          await connection.disconnect();
        }
      } catch {
        log({ event: "agent-rename-board-failed", canvasId, tokenId });
      }
    }
  }

  function onConnectionsClosed(listener: ConnectionsClosedListener): () => void {
    closeListeners.add(listener);
    return () => closeListeners.delete(listener);
  }

  // A person who loses access to a canvas leaves its voice and chat at once (ADR-0213). A new role keeps both.
  const proximity = options.proximity;
  if (proximity) {
    onConnectionsClosed((canvasId, subject, cause) => {
      if (cause !== "access-lost" || subject.startsWith("agent:")) return;
      proximity.remove(spaceOf(canvasId), subject, async () => {
        if (isBlocked(subject)) return false;
        const access = await accessStore.listAccess(canvasId);
        return access.members.some((member) => member.subject === subject);
      });
    });
  }

  /** Sends a conversation push to each open page of the given subjects on the board (ADR-0216). */
  function notifyMembers(canvasId: string, subjects: readonly string[], push: ConversationPush): void {
    const wanted = new Set(subjects);
    const payload = JSON.stringify(push);
    for (const entry of tracked) {
      if (entry.canvasId === canvasId && wanted.has(entry.subject)) entry.connection.sendStateless(payload);
    }
  }

  /** True while the subject holds the board and the conversation. A removal stops once both hold again. */
  async function holdsConversation(canvasId: string, conversationId: string, subject: string): Promise<boolean> {
    if (isBlocked(subject)) return false;
    const access = await accessStore.listAccess(canvasId);
    if (!access.members.some((member) => member.subject === subject)) return false;
    const conversation = await conversations.get(canvasId, conversationId);
    return conversation?.members.some((member) => member.subject === subject) ?? false;
  }

  const removeFromConversationSpace = proximity
    ? (canvasId: string, conversationId: string, subject: string) =>
        proximity.remove(conversationSpace(conversationId), subject, () => holdsConversation(canvasId, conversationId, subject))
    : undefined;

  // Someone who loses access to a board leaves its groups, and the voice of every conversation there (ADR-0216).
  onConnectionsClosed((canvasId, subject, cause) => {
    if (cause !== "access-lost") return;
    conversations.leaveBoard(canvasId, subject).then(
      (held) => {
        if (held.length === 0) return;
        if (!subject.startsWith("agent:")) for (const id of held) removeFromConversationSpace?.(canvasId, id, subject);
        notifyMembers(canvasId, [subject], { type: "conversations-changed" });
      },
      () => log({ event: "conversation-leave-failed", canvasId }),
    );
  });

  /**
   * Everyone who may take part in the chat of a board: its members, and its active agent tokens. A
   * person's name comes from the board's people map, which holds verified names only (ADR-0023).
   */
  async function participantsOf(canvasId: string): Promise<Participant[]> {
    const [access, tokens, names] = await Promise.all([
      accessStore.listAccess(canvasId),
      agentTokens.list(canvasId),
      (async () => {
        const connection = await server.hocuspocus.openDirectConnection(canvasId, { source: "conversations" });
        try {
          return connection.document ? peopleOf(connection.document) : new Map<string, string>();
        } finally {
          await connection.disconnect();
        }
      })().catch(() => new Map<string, string>()),
    ]);
    const live = new Map(presence.list(canvasId).map((entry) => [entry.id, entry.name]));
    const people: Participant[] = access.members.map((member) => ({
      id: member.subject,
      kind: "human",
      name: names.get(member.subject) ?? live.get(member.subject) ?? personName(member.subject, undefined),
    }));
    const agents: Participant[] = tokens
      .filter((token) => token.status === "active")
      .map((token) => ({ id: agentSubject(token.id), kind: "agent", name: agentName(token.id, token.name) }));
    return [...people, ...agents].sort((a, b) => a.name.localeCompare(b.name) || (a.id < b.id ? -1 : 1));
  }

  // One limiter for both API handlers, so a caller has one budget (ADR-0151).
  const callLimiter = createCallLimiter(options.now ? { now: options.now } : {});
  // Handlers run in order; the first that answers ends the request.
  const requestHandlers: RequestHandler[] = [
    healthHandler,
    // Direct and group chat, and the groups of a board (ADR-0216). It claims only its own paths.
    createConversationApiHandler({
      callLimiter,
      accessStore,
      resolveCaller,
      allowedOrigins,
      isAllowedOrigin,
      store: conversations,
      participants: participantsOf,
      notify: notifyMembers,
      ...(removeFromConversationSpace ? { removeFromSpace: removeFromConversationSpace } : {}),
      ...(proximity ? { proximity } : {}),
      sendLimiter: createRateLimiter({
        limit: CONVERSATION_RATE_LIMIT,
        windowMs: CONVERSATION_RATE_WINDOW_MS,
        ...(options.now ? { now: options.now } : {}),
      }),
      onCall: (canvasId, caller) => presence.touch(canvasId, presenceActorOf(caller)),
      log,
    }),
    // The product version and commit, with no sign-in (0000213, ADR-0215).
    createVersionHandler(readServerVersion()),
    // The list of the caller's canvases for the home page (ADR-0181).
    createCanvasListHandler({
      callLimiter,
      accessStore,
      summaries: documentStore.summaries,
      resolveCaller,
      agentTokens,
      allowedOrigins,
      isAllowedOrigin,
      log,
    }),
    // The sticky, export, and import routes (REQ-002, ADR-0021). It claims only its own
    // methods and paths, so it runs before the sharing API answers the rest of /api.
    createCanvasApiHandler({
      callLimiter,
      accessStore,
      resolveCaller,
      allowedOrigins,
      isAllowedOrigin,
      updateCheck,
      openDirectConnection: (canvasId, context) =>
        server.hocuspocus.openDirectConnection(canvasId, context),
      onCall: (canvasId, caller) => presence.touch(canvasId, presenceActorOf(caller)),
      // A REST write on a sticky that a person holds gets 423 with their name (ADR-0209).
      lockOf: (canvasId, stickyId) => filterAwareness.lockOf(canvasId, stickyId)?.user ?? null,
      listPresence: (canvasId) => presence.list(canvasId),
      historyStore,
      snapshotStore,
      fileStore,
      ...(options.fetchLinkPreview ? { fetchLinkPreview: options.fetchLinkPreview } : {}),
      onSnapshot: pushSnapshot,
      tutorialProgressStore,
      progressLimiter: createRateLimiter({ limit: PROGRESS_RATE_LIMIT, windowMs: PROGRESS_RATE_WINDOW_MS }),
      imageLimiter: createRateLimiter({ limit: IMAGE_RATE_LIMIT, windowMs: IMAGE_RATE_WINDOW_MS }),
      // The agent chat routes pass to the proximity service, which carries chat for people too (ADR-0213).
      ...(proximity ? { proximity, chat: createProximityChat({ client: proximity, log }) } : {}),
      ...(options.now ? { now: options.now } : {}),
      log,
    }),
    // The team API under /api/v1/team (ADR-0169). It runs before the sharing API answers the rest of /api.
    createTeamHandler({
      directory: options.teamDirectory ?? null,
      verifier,
      callLimiter,
      accessStore,
      agentTokens,
      allowedOrigins,
      isAllowedOrigin,
      closeConnections,
      onAgentRenamed: refreshAgentName,
      blockSubject,
      summaries: documentStore.summaries,
      supportRequests,
      ...(options.mailer ? { mailer: options.mailer } : {}),
      ...(options.supportEmail ? { supportEmail: options.supportEmail } : {}),
      emailChanges,
      appUrl: allowedOrigins[0] ?? "",
      now: clock,
      log,
    }),
    // The sharing API under /api (REQ-004, ADR-0015).
    createApiHandler({
      callLimiter,
      accessStore,
      agentTokens,
      resolveCaller,
      allowedOrigins,
      isAllowedOrigin,
      closeConnections,
      onAgentRenamed: refreshAgentName,
      // Each invite emails the person, and may create a guest or member account (ADR-0231, ADR-0232).
      invites: {
        directory: options.teamDirectory ?? null,
        ...(options.mailer ? { mailer: options.mailer } : {}),
        appUrl: allowedOrigins[0] ?? "",
        boardName: async (canvasId) => {
          try {
            return (await documentStore.summaries.read([canvasId])).get(canvasId)?.name ?? DEFAULT_CANVAS_NAME;
          } catch {
            return DEFAULT_CANVAS_NAME;
          }
        },
        log,
      },
      log,
    }),
  ];

  // The JSON event stream WebSocket (REQ-003, ADR-0021). The onUpgrade hook hands it its path.
  const eventStreams = createEventStreams({
    accessStore,
    resolveCaller,
    allowedOrigins,
    isAllowedOrigin,
    accessVersion,
    onConnectionsClosed,
    openDirectConnection: (canvasId, context) =>
      server.hocuspocus.openDirectConnection(canvasId, context),
    presence,
    log,
  });

  const server = new Server({
    extensions: [documentStore.extension],
    debounce: 500,
    maxDebounce: 2000,
    port: options.port,
    address: options.host ?? "127.0.0.1",
    quiet: true,
    stopOnSignals: false,
    websocketOptions: { maxPayload: MAX_MESSAGE_BYTES },
    async onConnect({ documentName, socketId, requestHeaders, requestParameters }) {
      if (!isValidCanvasId(documentName)) {
        log({
          event: "rejected",
          // Raw input is untrusted: log a bounded prefix; JSON.stringify escapes it.
          canvasId: documentName.slice(0, MAX_CANVAS_ID_LENGTH),
          reason: "invalid-canvas-id",
          socketId,
        });
        // A thrown value without `message` denies the document without a console trace.
        throw { reason: "invalid-canvas-id" };
      }
      if (!isAllowedOrigin(requestHeaders.get("origin"), allowedOrigins)) {
        // Never log the header value: a foreign page chose it.
        log({ event: "rejected", canvasId: documentName, reason: "origin", socketId });
        throw { reason: "origin" };
      }
      // A page from before a restore must not send its old board back (ADR-0214). It reloads instead.
      if (!epochMatches(requestParameters.get(EPOCH_PARAMETER), restoreEpoch)) {
        log({ event: "rejected", canvasId: documentName, reason: RESTORED_REASON, socketId });
        throw { reason: RESTORED_REASON };
      }
    },
    async onAuthenticate({
      documentName,
      socketId,
      token,
      connectionConfig,
    }): Promise<ConnectionContext> {
      let caller;
      try {
        caller = await resolveCaller(token, documentName);
      } catch (error) {
        if (!(error instanceof InvalidTokenError)) {
          // The agent token store has logged the storage-error code.
          log({ event: "rejected", canvasId: documentName, reason: "storage-error", socketId });
          throw { reason: "storage-error" };
        }
        // Never log the token: the reason alone names the refusal.
        log({ event: "rejected", canvasId: documentName, reason: "invalid-token", socketId });
        throw { reason: "invalid-token" };
      }

      if (caller.kind === "agent") {
        // A revocation that lands between the token check and this read bumped the version
        // already. Check the token once more, so that case refuses here.
        const agentVersion = accessVersion(documentName, caller.subject);
        try {
          await resolveCaller(token, documentName);
        } catch (error) {
          const reason = error instanceof InvalidTokenError ? "invalid-token" : "storage-error";
          log({ event: "rejected", canvasId: documentName, reason, socketId });
          throw { reason };
        }
        // Hocuspocus drops every document update from a read-only connection.
        connectionConfig.readOnly = caller.role === "viewer";
        return {
          kind: "agent",
          subject: caller.subject,
          tokenId: caller.tokenId,
          name: caller.name,
          role: caller.role,
          expiresAt: caller.expiresAt,
          accessVersion: agentVersion,
        };
      }

      const verified = caller.verified;
      const versionBefore = accessVersion(documentName, verified.subject);
      // A board guest opens only the boards shared with them, so a guest never claims a new one (ADR-0231).
      if (options.teamDirectory) {
        let guest: boolean;
        try {
          guest =
            !(await accessStore.canvasExists(documentName)) &&
            (await options.teamDirectory.get(verified.subject))?.role === "guest";
        } catch {
          log({ event: "rejected", canvasId: documentName, reason: "team-unavailable", socketId });
          throw { reason: "team-unavailable" };
        }
        if (guest) {
          log({ event: "rejected", canvasId: documentName, reason: "guest", subject: verified.subject, socketId });
          throw { reason: "guest" };
        }
      }
      let role: Role | null;
      try {
        role = await accessStore.resolveRole(documentName, verified);
      } catch (error) {
        if (error instanceof CanvasLimitError) {
          log({ event: "rejected", canvasId: documentName, reason: "canvas-limit", subject: verified.subject, socketId });
          throw { reason: "canvas-limit" };
        }
        // The store has logged the storage-error code. Refuse rather than open the canvas.
        log({ event: "rejected", canvasId: documentName, reason: "storage-error", socketId });
        throw { reason: "storage-error" };
      }
      if (!role) {
        log({
          event: "rejected",
          canvasId: documentName,
          reason: "forbidden",
          subject: verified.subject,
          socketId,
        });
        throw { reason: "forbidden" };
      }
      // Hocuspocus drops every document update from a read-only connection.
      connectionConfig.readOnly = role === "viewer";
      return {
        kind: "human",
        subject: verified.subject,
        name: personName(verified.subject, verified.username),
        ...(personFullName(verified.givenName, verified.familyName) ? { fullName: personFullName(verified.givenName, verified.familyName) } : {}),
        role,
        expiresAt: verified.expiresAt,
        accessVersion: versionBefore,
      };
    },
    async connected({ documentName, socketId, connection, context }) {
      const { kind, subject, tokenId, name, expiresAt } = context as ConnectionContext;
      const entry: TrackedConnection = {
        canvasId: documentName,
        subject,
        connection,
        key: randomUUID(),
        kind,
        name,
      };
      tracked.add(entry);
      byKey.set(entry.key, entry);
      connection.onClose(() => release(entry));
      scheduleExpiry(entry, expiresAt, () => {
        log({ event: "token-expired", canvasId: documentName, subject, socketId });
        closeTracked(entry, "token-expired");
      });
      if (accessVersion(documentName, subject) !== (context as ConnectionContext).accessVersion) {
        // Access changed while the role lookup ran: the role may be stale.
        log({ event: "connection-closed", canvasId: documentName, subject, reason: "access-changed" });
        closeTracked(entry, "access-changed");
        return;
      }
      log({ event: "connected", canvasId: documentName, subject, role: context.role, socketId });
      // Client awareness state never feeds presence. The name comes from the verified context.
      const pushesBefore = presencePushes;
      entry.leave = presence.hold(documentName, { kind, id: tokenId ?? subject, name });
      if (presencePushes === pushesBefore) {
        connection.sendStateless(presencePush(presence.list(documentName)));
      }
      // The page learns who it is, and the board keeps the verified name for authors and pins (ADR-0191).
      connection.sendStateless(selfMessage(subject, name, context.role, (context as ConnectionContext).fullName));
      // The page keeps the epoch with its local copy and names it on each reconnect (ADR-0214).
      connection.sendStateless(epochMessage(restoreEpoch));
      const document = (connection as { document?: import("yjs").Doc }).document;
      if (document && !connection.readOnly) setPersonName(document, subject, peopleName(name));
      // A viewer adds no one, but a name the board already holds follows a rename (ADR-0234).
      else if (document) renamePerson(document, subject, peopleName(name));
    },
    async afterLoadDocument(data) {
      await updateCheck.afterLoadDocument(data);
      // The recorder observes every loaded canvas, with or without an event stream (ADR-0023).
      detachHistory.get(data.documentName)?.();
      detachHistory.set(data.documentName, historyRecorder.attach(data.documentName, data.document));
      detachSnapshots.get(data.documentName)?.();
      detachSnapshots.set(data.documentName, snapshotRecorder.attach(data.documentName, data.document));
    },
    async afterUnloadDocument(data) {
      detachHistory.get(data.documentName)?.();
      detachHistory.delete(data.documentName);
      detachSnapshots.get(data.documentName)?.();
      detachSnapshots.delete(data.documentName);
      await updateCheck.afterUnloadDocument(data);
    },
    async beforeHandleAwareness({ documentName, document, connection, states, removedClients }) {
      if (!connection) return;
      const { subject, name, fullName } = connection.context as ConnectionContext;
      filterAwareness({
        canvasId: documentName,
        connection,
        subject,
        name,
        ...(fullName ? { fullName } : {}),
        connections: document.connections.keys(),
        states,
        removedClients,
      });
    },
    async beforeHandleMessage({ documentName, connection, context, update }) {
      const { subject, accessVersion: version } = context as ConnectionContext;
      await pace.take({ canvasId: documentName, connection, subject, messages: 1, bytes: update.byteLength });
      // Access can change while a message waits. The throw also drops the messages behind it.
      if (accessVersion(documentName, subject) !== version) throw { code: CLOSE_CODE, reason: "access-changed" };
    },
    async beforeSync(data) {
      if (data.type === SYNC_STEP_1) {
        const { subject } = data.context as ConnectionContext;
        const messages = PACE_SYNC_REQUEST_MESSAGES - 1;
        await pace.take({ canvasId: data.documentName, connection: data.connection, subject, messages, bytes: 0 });
      }
      await updateCheck.beforeSync(data);
    },
    async onStateless({ connection, documentName, payload, document }) {
      const entry = [...byKey.values()].find((candidate) => candidate.connection === connection);
      if (!entry || entry.canvasId !== documentName) return;
      const view = parseFollowView(payload);
      if (view) {
        // Only the owner the workshop names as narrator steers the other views (ADR-0191).
        const role = (connection.context as ConnectionContext).role;
        if (!mayNarrate(document, entry.subject, role) || !followLimiter.take(entry.key)) return;
        const relayed = JSON.stringify({ type: "follow-view", ...view });
        for (const target of tracked) {
          if (target.canvasId === documentName && target !== entry) target.connection.sendStateless(relayed);
        }
      }
      // The server reads no other stateless message. Voice runs in the proximity service (ADR-0213).
    },
    async onDisconnect({ documentName, socketId }) {
      log({ event: "disconnected", canvasId: documentName, socketId });
    },
    async onUpgrade({ request, socket, head }) {
      if (await eventStreams.handleUpgrade(request, socket, head)) {
        // Hocuspocus skips its own upgrade when the hook rejects with a falsy value.
        throw null;
      }
    },
    async onRequest({ request, response }) {
      for (const handle of requestHandlers) {
        if (await handle(request, response)) {
          // Hocuspocus skips its default response when the hook rejects with a falsy value.
          throw null;
        }
      }
    },
  });

  try {
    // Hocuspocus never handles a listen error such as EADDRINUSE, so reject with it here (ADR-0121).
    await new Promise<void>((resolve, reject) => {
      server.httpServer.once("error", reject);
      server.listen().then(() => {
        server.httpServer.off("error", reject);
        resolve();
      }, reject);
    });
  } catch (error) {
    clearInterval(emailChangeTimer);
    await storage?.stop();
    throw error;
  }
  const port = server.address.port;

  return {
    port,
    url: `ws://127.0.0.1:${port}`,
    accessStore,
    agentTokens,
    resolveCaller,
    closeConnections,
    onConnectionsClosed,
    applyDueEmailChanges: applyDue,
    async stop() {
      clearInterval(emailChangeTimer);
      await applying?.catch(() => undefined);
      for (const entry of tracked) release(entry);
      // Close the streams and release their canvases before the server stores and unloads them.
      await eventStreams.stop();
      presence.stop();
      // destroy() stores every loaded document, so close the pool afterwards.
      await server.destroy();
      for (const detach of detachHistory.values()) detach();
      detachHistory.clear();
      // Let queued history writes settle before the pool closes.
      await historyRecorder.idle();
      for (const detach of detachSnapshots.values()) detach();
      detachSnapshots.clear();
      await snapshotRecorder.idle();
      await proximity?.close();
      await storage?.stop();
    },
  };
}
