/**
 * The page's link to the proximity service (ADR-0213). Voice and chat share one space per canvas.
 * The sync server hands out tickets, so only people with canvas access get in, and agents never do.
 */
import type { Chat, JoinOptions, Point } from "proximity-client";
import type { BearerSource } from "./auth";

/** The answer of `POST /api/v1/canvases/{canvasId}/proximity/ticket`. */
export interface ProximityTicket {
  url: string;
  space: string;
  ticket: string;
  expiresAt: string;
}

export interface ProximityApi {
  /** A one-time ticket into the space of the canvas. Throws a `ProximityApiError`. */
  ticket(): Promise<ProximityTicket>;
}

export class ProximityApiError extends Error {
  /** @param status The HTTP status of the refusal, or 0 for a failed call or an answer of a bad shape. */
  constructor(readonly status: number) {
    super(`The proximity ticket call failed (${status}).`);
    this.name = "ProximityApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTicket(value: unknown): value is ProximityTicket {
  if (!isRecord(value)) return false;
  const { url, space, ticket, expiresAt } = value;
  return (
    typeof url === "string" &&
    /^(https?):\/\/[^\s]+$/.test(url) &&
    typeof space === "string" &&
    space.length > 0 &&
    typeof ticket === "string" &&
    ticket.length > 0 &&
    typeof expiresAt === "string"
  );
}

/** Builds the ticket client. It calls the route with the bearer token, as the other clients do. */
export function createProximityApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): ProximityApi {
  const path = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/proximity/ticket`;
  return {
    async ticket() {
      let response: Response;
      try {
        response = await doFetch(path, { method: "POST", headers: new Headers({ Authorization: `Bearer ${await getToken()}` }) });
      } catch {
        throw new ProximityApiError(0);
      }
      if (response.status !== 201) throw new ProximityApiError(response.status);
      let body: unknown;
      try {
        body = await response.json();
      } catch {
        throw new ProximityApiError(0);
      }
      if (!isTicket(body)) throw new ProximityApiError(0);
      const { url, space, ticket, expiresAt } = body;
      return { url: url.replace(/\/+$/, ""), space, ticket, expiresAt };
    },
  };
}

/**
 * - `off`: the page has not asked to join.
 * - `joining`: the first join runs.
 * - `on`: the page is in the space.
 * - `unavailable`: the service or the ticket route is down, or not set up. The page tries again later.
 * - `full`: the space holds as many pages as it allows (`space-full`). The page tries again later.
 * - `too-many`: this person holds as many connections as the service allows (`too-many-connections`). The page tries again later.
 * - `closed`: the person lost access, or the page closed the space. No retry.
 */
export type ProximityStatus = "off" | "joining" | "on" | "unavailable" | "full" | "too-many" | "mismatch" | "closed";

/** The texts of a visit that a cap of the service ended. The Voice and Chat panels share them (0000209). */
export const SPACE_FULL = "This board's voice and chat are full. Try again later.";
export const TOO_MANY_TABS = "You have too many tabs open. Close one, then try again.";
/** The text when the service speaks another major version of the contract (ADR-0219). */
export const CONTRACT_MISMATCH =
  "Voice and chat need an update before they work again. Tell the person who runs this board's server. Everything else on the board still works.";

/** The statuses in which the page waits for its next try. */
export function isProximityDown(status: ProximityStatus): boolean {
  return status === "unavailable" || status === "full" || status === "too-many" || status === "mismatch" || status === "closed";
}

/**
 * The status for an SDK code that ends a visit because of a cap, or because the service speaks another
 * major version of the contract (`contract-mismatch`, SDK 0.89.0 on). Undefined for any other code.
 * The page still tries again later, since an update of the server ends a mismatch.
 */
function capStatus(code: unknown): ProximityStatus | undefined {
  if (code === "space-full") return "full";
  if (code === "too-many-connections") return "too-many";
  if (code === "contract-mismatch") return "mismatch";
  return undefined;
}

export interface ProximitySpaceOptions {
  api: ProximityApi;
  /** The person's own access token. Its audience includes `proximity-chat`. */
  accessToken: BearerSource;
  /**
   * This person's position: their voice icon in nearby voice, or else the centre of the view (ADR-0218).
   * Null before the scene starts.
   */
  position: () => Point | null;
  joinSpace?: (options: JoinOptions) => Promise<Chat>;
  /** The first wait before the page tries again after a failed join. It doubles up to a minute. */
  retryMs?: number;
}

export interface ProximitySpace {
  status(): ProximityStatus;
  /** The space, while the status is `on`. */
  chat(): Chat | null;
  /** Calls the listener on each change of the status or the space. Returns the unsubscribe. */
  subscribe(listener: () => void): () => void;
  /** Joins the space, once for voice and chat together. Resolves with the space, or null after a failure. */
  connect(): Promise<Chat | null>;
  /** Sends the centre of the view, so others hear and read this person by it. */
  move(point: Point): void;
  /** Leaves the space for good. */
  close(): void;
}

/** The service takes coordinates up to a billion. The canvas allows more, so the page clamps them. */
export const PROXIMITY_POINT_LIMIT = 1e9;

export function clampPoint(point: Point): Point {
  const clamp = (value: number) => Math.max(-PROXIMITY_POINT_LIMIT, Math.min(PROXIMITY_POINT_LIMIT, value));
  return { x: clamp(point.x), y: clamp(point.y) };
}

const LONGEST_WAIT_MS = 60_000;
/** The space reads the position this often, and sends it when it moved. The SDK sends at most 20 a second. */
export const PROXIMITY_MOVE_INTERVAL_MS = 250;

async function loadJoinSpace(options: JoinOptions): Promise<Chat> {
  // The SDK stays out of the first bundle until a person opens voice or chat.
  const { joinSpace } = await import("proximity-client");
  return joinSpace(options);
}

function errorCode(error: unknown): string {
  return isRecord(error) && typeof error.code === "string" ? error.code : "";
}

/** Builds the space link. It joins nothing until `connect`. */
export function createProximitySpace(options: ProximitySpaceOptions): ProximitySpace {
  const { api, accessToken, position } = options;
  const joinSpace = options.joinSpace ?? loadJoinSpace;
  const firstWait = options.retryMs ?? 5000;
  const listeners = new Set<() => void>();
  const abort = new AbortController();
  let status: ProximityStatus = "off";
  let chat: Chat | null = null;
  let joining: Promise<Chat | null> | null = null;
  let wait = firstWait;
  let retryTimer: ReturnType<typeof setTimeout> | undefined;
  let stopStatus: (() => void) | undefined;
  let follow: ReturnType<typeof setInterval> | undefined;
  let sent: Point | null = null;

  /** Sends the position whenever it moves, so voice and chat follow the voice icon or the view. */
  function followView(joined: Chat): void {
    clearInterval(follow);
    sent = null;
    const tick = () => {
      const centre = position();
      if (!centre || chat !== joined) return;
      const point = clampPoint(centre);
      if (sent && sent.x === point.x && sent.y === point.y) return;
      sent = point;
      joined.move(point);
    };
    tick();
    follow = setInterval(tick, PROXIMITY_MOVE_INTERVAL_MS);
  }

  const publish = () => {
    for (const listener of [...listeners]) listener();
  };
  const set = (next: ProximityStatus) => {
    status = next;
    publish();
  };

  function retryLater(): void {
    if (status === "closed") return;
    clearTimeout(retryTimer);
    retryTimer = setTimeout(() => {
      retryTimer = undefined;
      void connect();
    }, wait);
    wait = Math.min(wait * 2, LONGEST_WAIT_MS);
  }

  async function tryJoin(): Promise<Chat | null> {
    try {
      const first = await api.ticket();
      let unused: string | null = first.ticket;
      const centre = position();
      const joined = await joinSpace({
        url: first.url,
        space: first.space,
        accessToken,
        // The first join uses the ticket that came with the address. Each later join asks for a new one.
        ticket: async () => {
          const ticket = unused ?? (await api.ticket()).ticket;
          unused = null;
          return ticket;
        },
        ...(centre ? { position: clampPoint(centre) } : {}),
        signal: abort.signal,
      });
      if (status === "closed") {
        void joined.leave();
        return null;
      }
      chat = joined;
      wait = firstWait;
      stopStatus = joined.on("status", (next) => {
        if (next !== "closed" || chat !== joined) return;
        // The SDK gave up, or the sync server removed this person. A removed person gets no new ticket.
        chat = null;
        clearInterval(follow);
        stopStatus?.();
        set("unavailable");
        retryLater();
      });
      joined.on("error", (error) => {
        const code = errorCode(error);
        if (code === "removed") close();
        // On a rejoin the SDK closes first and names the cap after, so the code comes from this event.
        const cap = capStatus(code);
        if (cap && chat !== joined && status !== "closed") set(cap);
      });
      followView(joined);
      set("on");
      return joined;
    } catch (error) {
      if (status === "closed") return null;
      const code = error instanceof ProximityApiError ? error.status : errorCode(error);
      // A canvas the person can no longer open, or an end of their access, needs no retry.
      if (code === 401 || code === 403 || code === 404 || code === "removed" || code === "aborted") {
        set("closed");
        return null;
      }
      set(capStatus(code) ?? "unavailable");
      retryLater();
      return null;
    } finally {
      joining = null;
    }
  }

  function connect(): Promise<Chat | null> {
    if (status === "closed") return Promise.resolve(null);
    if (chat) return Promise.resolve(chat);
    if (joining) return joining;
    clearTimeout(retryTimer);
    retryTimer = undefined;
    // A page that waits for its next try keeps saying why.
    if (status !== "unavailable" && status !== "full" && status !== "too-many" && status !== "mismatch") set("joining");
    joining = tryJoin();
    return joining;
  }

  function close(): void {
    if (status === "closed") return;
    clearTimeout(retryTimer);
    clearInterval(follow);
    abort.abort();
    stopStatus?.();
    const open = chat;
    chat = null;
    void open?.leave().catch(() => undefined);
    set("closed");
  }

  return {
    status: () => status,
    chat: () => chat,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    connect,
    move(point) {
      if (!chat) return;
      sent = clampPoint(point);
      chat.move(sent);
    },
    close,
  };
}
