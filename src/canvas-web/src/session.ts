import {
  HocuspocusProvider,
  HocuspocusProviderWebsocket,
  WebSocketStatus,
} from "@hocuspocus/provider";
import * as Y from "yjs";
import { RenewalError, type TokenOptions } from "./auth";

/** The link state the page shows (ADR-0016). */
export type ConnectionStatus = "connected" | "reconnecting" | "offline";

/** The provider waits at most this long between reconnect attempts. */
export const MAX_RECONNECT_DELAY_MS = 5000;
/** The provider treats a link with no message for this long as dead. */
export const DEAD_LINK_TIMEOUT_MS = 10_000;
/** The awareness heartbeat keeps a healthy idle link under the dead-link timeout. */
export const HEARTBEAT_INTERVAL_MS = 4000;
/** Renewed tokens the server may refuse in a row before the page asks for a reload. */
const MAX_TOKEN_RETRIES = 3;

export type DenialReason = "forbidden" | "invalid-token" | "origin" | "unknown";

/** What the sync server allows this user to do on the canvas. */
export type CanvasAccess =
  | { state: "pending" }
  | { state: "granted"; readOnly: boolean }
  | { state: "denied"; reason: DenialReason };

const KNOWN_REASONS: readonly DenialReason[] = ["forbidden", "invalid-token", "origin"];

export function accessFromScope(scope: string): CanvasAccess {
  return { state: "granted", readOnly: scope === "readonly" };
}

/** Keeps only known reasons, so server text never reaches the page. */
export function accessFromFailure(reason: string): CanvasAccess {
  const known = KNOWN_REASONS.find((candidate) => candidate === reason);
  return { state: "denied", reason: known ?? "unknown" };
}

export type CanvasSession = {
  doc: Y.Doc;
  status: ConnectionStatus;
  access: CanvasAccess;
  /** Local Yjs transactions since the server last acknowledged a sync. */
  unsyncedChanges: number;
  onStatus(listener: (status: ConnectionStatus) => void): () => void;
  onAccess(listener: (access: CanvasAccess) => void): () => void;
  onUnsyncedChanges(listener: (count: number) => void): () => void;
  destroy(): void;
};

/** Returns an access token for the next connect. Rejects with `RenewalError` when renewal fails. */
export type TokenSource = (options?: TokenOptions) => Promise<string>;

/** The provider settings and callbacks the session hands to `@hocuspocus/provider`. */
export interface ProviderConfig {
  url: string;
  name: string;
  document: Y.Doc;
  token: () => Promise<string>;
  maxDelay: number;
  messageReconnectTimeout: number;
  onStatus: (data: { status: WebSocketStatus }) => void;
  onAuthenticated: (data: { scope: string }) => void;
  onAuthenticationFailed: (data: { reason: string }) => void;
  onUnsyncedChanges: (data: { number: number }) => void;
}

/** The part of the provider the session drives. Tests pass a stub. */
export interface ProviderLike {
  connect(): unknown;
  disconnect(): unknown;
  authenticate(): Promise<void>;
  setAwarenessField(key: string, value: unknown): void;
  destroy(): void;
}

export interface ConnectOptions {
  createProvider?: (config: ProviderConfig) => ProviderLike;
  /** Receives the browser `online` and `offline` events. Defaults to `window`. */
  target?: EventTarget;
  isOnline?: () => boolean;
}

/** The provider and the socket it runs on. The reconnect settings live on the socket. */
export type LinkProvider = ProviderLike & {
  provider: HocuspocusProvider;
  socket: HocuspocusProviderWebsocket;
};

/**
 * Builds the socket with the reconnect settings, then attaches the document provider to it.
 * A provider on an explicit socket does not connect or disconnect it, so this wrapper does.
 */
export function createLinkProvider(config: ProviderConfig): LinkProvider {
  const { url, maxDelay, messageReconnectTimeout, ...documentConfig } = config;
  const socket = new HocuspocusProviderWebsocket({ url, maxDelay, messageReconnectTimeout });
  const provider = new HocuspocusProvider({ ...documentConfig, websocketProvider: socket });
  provider.attach();
  return {
    provider,
    socket,
    connect: () => socket.connect(),
    disconnect: () => socket.disconnect(),
    authenticate: () => provider.authenticate(),
    setAwarenessField: (key, value) => provider.setAwarenessField(key, value),
    destroy() {
      provider.destroy();
      socket.destroy();
    },
  };
}

function browserIsOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

/**
 * Opens the shared canvas document named by the canvas id.
 * The provider calls `getToken` after each socket opens, so a renewal runs only once the server is reachable.
 */
export function connectCanvas(
  canvasId: string,
  url: string,
  getToken: TokenSource,
  options: ConnectOptions = {},
): CanvasSession {
  const createProvider = options.createProvider ?? createLinkProvider;
  const target = options.target ?? (typeof window === "undefined" ? undefined : window);
  const isOnline = options.isOnline ?? browserIsOnline;

  const doc = new Y.Doc();
  const statusListeners = new Set<(status: ConnectionStatus) => void>();
  const accessListeners = new Set<(access: CanvasAccess) => void>();
  const countListeners = new Set<(count: number) => void>();

  let socket = WebSocketStatus.Disconnected;
  // A reconnect attempt failed since the link was last up.
  let retryFailed = false;
  let browserOffline = !isOnline();
  // Renewal failed while offline. The next connect or `online` event tries again.
  let renewalPending = false;
  // A refusal that lasts until the page reloads.
  let stopped = false;
  let destroyed = false;
  let forceRenewal = false;
  let tokenRetries = 0;
  let tokenError: unknown = null;
  let heartbeat: ReturnType<typeof setInterval> | null = null;

  const session: CanvasSession = {
    doc,
    status: "reconnecting",
    access: { state: "pending" },
    unsyncedChanges: 0,
    onStatus(listener) {
      statusListeners.add(listener);
      return () => {
        statusListeners.delete(listener);
      };
    },
    onAccess(listener) {
      accessListeners.add(listener);
      return () => {
        accessListeners.delete(listener);
      };
    },
    onUnsyncedChanges(listener) {
      countListeners.add(listener);
      return () => {
        countListeners.delete(listener);
      };
    },
    destroy() {
      destroyed = true;
      target?.removeEventListener("online", handleOnline);
      target?.removeEventListener("offline", handleOffline);
      stopHeartbeat();
      statusListeners.clear();
      accessListeners.clear();
      countListeners.clear();
      provider.destroy();
      doc.destroy();
    },
  };

  function linkStatus(): ConnectionStatus {
    if (socket === WebSocketStatus.Connected && !browserOffline && !renewalPending) {
      return "connected";
    }
    return browserOffline || renewalPending || retryFailed ? "offline" : "reconnecting";
  }

  function refresh(): void {
    const next = linkStatus();
    if (socket === WebSocketStatus.Connected) {
      startHeartbeat();
    } else {
      stopHeartbeat();
    }
    if (session.status === next) {
      return;
    }
    session.status = next;
    for (const listener of statusListeners) {
      listener(next);
    }
  }

  function setAccess(next: CanvasAccess): void {
    session.access = next;
    for (const listener of accessListeners) {
      listener(next);
    }
  }

  function setUnsynced(count: number): void {
    if (session.unsyncedChanges === count) {
      return;
    }
    session.unsyncedChanges = count;
    for (const listener of countListeners) {
      listener(count);
    }
  }

  function startHeartbeat(): void {
    if (heartbeat || destroyed) {
      return;
    }
    // The server echoes the awareness update to its sender, so the link never goes quiet for 10 s.
    heartbeat = setInterval(() => provider.setAwarenessField("heartbeat", Date.now()), HEARTBEAT_INTERVAL_MS);
  }

  function stopHeartbeat(): void {
    if (heartbeat) {
      clearInterval(heartbeat);
      heartbeat = null;
    }
  }

  /** Keeps the refusal on screen and stops reconnecting until the page reloads. */
  function stop(access: CanvasAccess): void {
    stopped = true;
    setAccess(access);
    provider.disconnect();
  }

  function handleOnline(): void {
    browserOffline = false;
    refresh();
    if (!stopped) {
      void provider.connect();
      void provider.authenticate();
    }
  }

  function handleOffline(): void {
    browserOffline = true;
    refresh();
  }

  async function tokenForConnect(): Promise<string> {
    const renew = forceRenewal;
    forceRenewal = false;
    try {
      return await getToken({ forceRenewal: renew });
    } catch (error) {
      tokenError = error;
      throw error;
    }
  }

  function handleRefusal(reason: string): void {
    const failedToken = tokenError;
    tokenError = null;
    if (failedToken !== null) {
      if (failedToken instanceof RenewalError && failedToken.offline) {
        renewalPending = true;
        refresh();
        return;
      }
      // Renewal itself failed, so only a reload can sign the user in again.
      stop({ state: "denied", reason: "invalid-token" });
      return;
    }
    const access = accessFromFailure(reason);
    if (access.state === "denied" && access.reason === "invalid-token" && tokenRetries < MAX_TOKEN_RETRIES) {
      // The canvas stays mounted and editable while a renewed token goes out.
      tokenRetries += 1;
      forceRenewal = true;
      void provider.authenticate();
      return;
    }
    stop(access);
  }

  const provider = createProvider({
    url,
    name: canvasId,
    document: doc,
    token: tokenForConnect,
    maxDelay: MAX_RECONNECT_DELAY_MS,
    messageReconnectTimeout: DEAD_LINK_TIMEOUT_MS,
    onStatus: ({ status }) => {
      if (status === socket) {
        // A repeated status is no new event.
        return;
      }
      const previous = socket;
      socket = status;
      if (status === WebSocketStatus.Connected) {
        retryFailed = false;
      } else if (status === WebSocketStatus.Disconnected && previous === WebSocketStatus.Connecting) {
        retryFailed = true;
      }
      refresh();
    },
    onAuthenticated: ({ scope }) => {
      tokenRetries = 0;
      renewalPending = false;
      setAccess(accessFromScope(scope));
      refresh();
    },
    onAuthenticationFailed: ({ reason }) => handleRefusal(reason),
    onUnsyncedChanges: ({ number }) => {
      if (number === 0) {
        setUnsynced(0);
      }
    },
  });

  doc.on("update", (_update: Uint8Array, _origin: unknown, _doc: Y.Doc, transaction: Y.Transaction) => {
    if (transaction.local) {
      setUnsynced(session.unsyncedChanges + 1);
    }
  });
  target?.addEventListener("online", handleOnline);
  target?.addEventListener("offline", handleOffline);
  session.status = linkStatus();

  return session;
}
