/**
 * The client of the proximity service, which carries voice and chat for each canvas (ADR-0213).
 * The sync server asks it for tickets, and removes a person who loses access to a canvas.
 * The client secret stays here, and never reaches a page or a log line.
 */
import { setTimeout as delay } from "node:timers/promises";

/** The five settings of the service. All or none. */
export interface ProximityConfig {
  /** The address that pages use, such as `https://chat.example.com`. */
  publicUrl: string;
  /** The address that this server uses, such as `http://proximity-server:1300`. */
  url: string;
  /** The token endpoint of the realm, for the backend client. */
  tokenUrl: string;
  clientId: string;
  clientSecret: string;
}

/** A bad proximity setting. The message names the variable and never holds the secret. */
export class ProximityConfigError extends Error {}

const SETTINGS = [
  "PROXIMITY_PUBLIC_URL",
  "PROXIMITY_URL",
  "PROXIMITY_TOKEN_URL",
  "PROXIMITY_CLIENT_ID",
  "PROXIMITY_CLIENT_SECRET",
] as const;
const MAX_URL_LENGTH = 512;
const MAX_CLIENT_ID_LENGTH = 256;
const MIN_SECRET_LENGTH = 16;
const MAX_SECRET_LENGTH = 512;

function webUrl(name: string, value: string): string {
  let parsed: URL;
  try {
    parsed = new URL(value);
  } catch {
    throw new ProximityConfigError(`${name} is not a URL`);
  }
  if (value.length > MAX_URL_LENGTH || (parsed.protocol !== "http:" && parsed.protocol !== "https:")) {
    throw new ProximityConfigError(`${name} is not an http or https URL`);
  }
  if (parsed.search !== "" || parsed.hash !== "" || parsed.username !== "" || parsed.password !== "") {
    throw new ProximityConfigError(`${name} holds a query, a fragment, or a password`);
  }
  return value.replace(/\/+$/, "");
}

/**
 * Reads the five `PROXIMITY_*` settings. Returns undefined when none is set, so the server starts
 * without voice and chat. Throws `ProximityConfigError` when only some are set, or one is bad.
 */
export function parseProximityConfig(env: Record<string, string | undefined>): ProximityConfig | undefined {
  // Each name stays written out, so the check of the manifest finds it.
  const values = [
    env.PROXIMITY_PUBLIC_URL,
    env.PROXIMITY_URL,
    env.PROXIMITY_TOKEN_URL,
    env.PROXIMITY_CLIENT_ID,
    env.PROXIMITY_CLIENT_SECRET,
  ].map((value) => value?.trim() ?? "");
  if (values.every((value) => value === "")) return undefined;
  const missing = SETTINGS.find((_, index) => values[index] === "");
  if (missing) throw new ProximityConfigError(`${missing} is not set, and the other PROXIMITY_ settings are`);
  const [publicUrl = "", url = "", tokenUrl = "", clientId = "", clientSecret = ""] = values;
  if (clientId.length > MAX_CLIENT_ID_LENGTH) throw new ProximityConfigError("PROXIMITY_CLIENT_ID is too long");
  if (clientSecret.length < MIN_SECRET_LENGTH || clientSecret.length > MAX_SECRET_LENGTH) {
    throw new ProximityConfigError(`PROXIMITY_CLIENT_SECRET holds fewer than ${MIN_SECRET_LENGTH} or more than ${MAX_SECRET_LENGTH} characters`);
  }
  return {
    publicUrl: webUrl("PROXIMITY_PUBLIC_URL", publicUrl),
    url: webUrl("PROXIMITY_URL", url),
    tokenUrl: webUrl("PROXIMITY_TOKEN_URL", tokenUrl),
    clientId,
    clientSecret,
  };
}

/** The space of a canvas. A canvas id can start with a hyphen, and a space name can't. */
export function spaceOf(canvasId: string): string {
  return `canvas:${canvasId}`;
}

export interface ProximityTicket {
  ticket: string;
  expiresAt: string;
}

/** Why the service gave no ticket. */
export class ProximityFault extends Error {
  readonly code: "rate-limited" | "proximity-unavailable";
  constructor(code: ProximityFault["code"]) {
    super(code);
    this.code = code;
  }
}

export interface ProximityClientOptions {
  config: ProximityConfig;
  log?: (event: Record<string, unknown>) => void;
  now?: () => number;
  /** One deadline for each call. */
  timeoutMs?: number;
  /** The pause after a failed token request, so an outage doesn't flood Keycloak. */
  tokenPauseMs?: number;
  /** The first and the longest wait between tries of a removal. */
  removalRetry?: { firstMs: number; mostMs: number };
  /** The most removals that wait for another try. One past it gets a single try. */
  maxRemovals?: number;
  fetch?: typeof fetch;
}

export interface ProximityClient {
  /** The address that pages use. */
  publicUrl: string;
  /** Asks for a ticket that admits the person to the space once. Throws a ProximityFault. */
  ticket(space: string, userId: string): Promise<ProximityTicket>;
  /**
   * Puts the person out of the space. It returns at once, and tries again in the background until
   * it works, or until the person has access again.
   */
  remove(space: string, userId: string, hasAccess: () => Promise<boolean>): void;
  /**
   * Calls a route of the service under `/api/v1/spaces/` with the backend token. A refused token
   * gets one more try with a new one. Throws a ProximityFault when no token comes.
   */
  call(method: string, path: string, body?: unknown): Promise<Response>;
  /** Gives each open removal one last try, and waits for them. */
  close(): Promise<void>;
}

/** An answer with a status that the call can't use. */
class BadStatus extends Error {
  readonly status: number;
  constructor(status: number) {
    super("bad status");
    this.status = status;
  }
}

/** A token is renewed this long before it expires, so it never expires on its way. */
const RENEW_EARLY_MS = 30_000;
const DEFAULT_RETRY = { firstMs: 1000, mostMs: 30_000 };
const DEFAULT_MAX_REMOVALS = 1000;
/** A removal open this long needs an operator, so the log names it once. */
const LATE_MS = 600_000;
/** The ids that the service takes. A path of dots alone would name another route. */
const PERSON_ID = /^(?!\.{1,2}$)[\x20-\x7e]{1,128}$/;

/** What a log may hold of a failed call: a status or an error code, never its text. */
function reasonOf(error: unknown): string {
  if (error instanceof BadStatus) return `status-${error.status}`;
  if (!(error instanceof Error)) return "unknown";
  return (error.cause as { code?: string } | undefined)?.code ?? error.name;
}

/** Drops the body of an answer that nobody reads, so its connection can serve the next call. */
async function discard(response: Response): Promise<void> {
  await response.body?.cancel();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function createProximityClient(options: ProximityClientOptions): ProximityClient {
  const { url, tokenUrl, clientId, clientSecret, publicUrl } = options.config;
  const { log = () => {}, now = Date.now, timeoutMs = 5000, tokenPauseMs = 2000 } = options;
  const doFetch = options.fetch ?? ((input, init) => fetch(input, init));
  const { firstMs, mostMs } = options.removalRetry ?? DEFAULT_RETRY;
  const maxRemovals = options.maxRemovals ?? DEFAULT_MAX_REMOVALS;
  let held: { value: string; renewAt: number } | undefined;
  let asking: Promise<string> | undefined;
  let askAgainAt = 0;
  let closing = false;
  const removals = new Map<string, { stop: AbortController; done: Promise<void> }>();

  async function askToken(): Promise<string> {
    try {
      const response = await doFetch(tokenUrl, {
        method: "POST",
        redirect: "error",
        body: new URLSearchParams({ grant_type: "client_credentials", client_id: clientId, client_secret: clientSecret }),
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!response.ok) {
        await discard(response);
        throw new BadStatus(response.status);
      }
      const answer: unknown = await response.json();
      if (!isRecord(answer) || typeof answer.access_token !== "string" || answer.access_token === "" || typeof answer.expires_in !== "number") {
        throw new BadStatus(0);
      }
      held = { value: answer.access_token, renewAt: now() + answer.expires_in * 1000 - RENEW_EARLY_MS };
      return answer.access_token;
    } catch (error) {
      askAgainAt = now() + tokenPauseMs;
      log({ event: "proximity-call-failed", step: "token", reason: reasonOf(error) });
      throw new ProximityFault("proximity-unavailable");
    } finally {
      asking = undefined;
    }
  }

  /** The held token, or a new one. Calls that come together share one request. */
  function accessToken(): Promise<string> {
    if (held && now() < held.renewAt) return Promise.resolve(held.value);
    if (asking === undefined && now() < askAgainAt) return Promise.reject(new ProximityFault("proximity-unavailable"));
    return (asking ??= askToken());
  }

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const send = async (token: string): Promise<Response> =>
      doFetch(`${url}/api/v1/spaces/${path}`, {
        method,
        redirect: "error",
        headers: { Authorization: `Bearer ${token}`, ...(body === undefined ? {} : { "Content-Type": "application/json" }) },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        signal: AbortSignal.timeout(timeoutMs),
      });
    const token = await accessToken();
    const response = await send(token);
    if (response.status !== 401) return response;
    // A refused token may be older than a key change, so one new token gets a try.
    await discard(response);
    if (held?.value === token) held = undefined;
    return send(await accessToken());
  }

  async function tryRemoval(space: string, userId: string): Promise<boolean> {
    try {
      const response = await call("DELETE", `${encodeURIComponent(space)}/people/${encodeURIComponent(userId)}`);
      await discard(response);
      if (!response.ok) throw new BadStatus(response.status);
      return true;
    } catch (error) {
      // A failed token request logged its own reason.
      if (!(error instanceof ProximityFault)) log({ event: "proximity-call-failed", step: "removal", reason: reasonOf(error) });
      return false;
    }
  }

  async function removeInTurn(space: string, userId: string, hasAccess: () => Promise<boolean>, stop: AbortSignal): Promise<void> {
    const lateAt = now() + LATE_MS;
    let late = false;
    // It never gives up, because the person could stay in voice for as long as they are signed in.
    for (let wait = firstMs; !(await tryRemoval(space, userId)); wait = Math.min(wait * 2, mostMs)) {
      if (closing) {
        log({ event: "proximity-removal-lost", space });
        return;
      }
      if (!late && now() >= lateAt) {
        late = true;
        log({ event: "proximity-removal-open", space });
      }
      await delay(wait, undefined, { signal: stop, ref: false }).catch(() => undefined);
      if (closing) continue;
      if (stop.aborted) return;
      // Someone who has access again keeps it. A failed check says nothing, so the removal goes on.
      if (await hasAccess().catch(() => false)) return;
    }
  }

  return {
    publicUrl,
    call,
    async ticket(space, userId) {
      try {
        const response = await call("POST", `${encodeURIComponent(space)}/tickets`, { userId });
        if (response.status !== 201) {
          await discard(response);
          throw response.status === 429 ? new ProximityFault("rate-limited") : new BadStatus(response.status);
        }
        const answer: unknown = await response.json();
        if (!isRecord(answer) || typeof answer.ticket !== "string" || answer.ticket === "" || typeof answer.expiresAt !== "string") {
          throw new BadStatus(0);
        }
        return { ticket: answer.ticket, expiresAt: answer.expiresAt };
      } catch (error) {
        if (error instanceof ProximityFault) throw error;
        log({ event: "proximity-call-failed", step: "ticket", reason: reasonOf(error) });
        throw new ProximityFault("proximity-unavailable");
      }
    },
    remove(space, userId, hasAccess) {
      if (!PERSON_ID.test(userId)) return;
      const key = JSON.stringify([space, userId]);
      if (!removals.has(key) && removals.size >= maxRemovals) {
        log({ event: "proximity-removals-full", open: removals.size });
        void tryRemoval(space, userId);
        return;
      }
      // A second removal starts afresh. The first may have reached the service before the person came back.
      removals.get(key)?.stop.abort();
      const stop = new AbortController();
      const done = removeInTurn(space, userId, hasAccess, stop.signal).finally(() => {
        if (removals.get(key)?.stop === stop) removals.delete(key);
      });
      removals.set(key, { stop, done });
    },
    async close() {
      closing = true;
      const open = [...removals.values()];
      // This ends their waits, and each one then tries once more.
      for (const { stop } of open) stop.abort();
      await Promise.all(open.map(({ done }) => done));
    },
  };
}
