import { HocuspocusProvider, WebSocketStatus } from "@hocuspocus/provider";
import * as Y from "yjs";

export type ConnectionStatus = "connected" | "disconnected";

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
  onStatus(listener: (status: ConnectionStatus) => void): () => void;
  onAccess(listener: (access: CanvasAccess) => void): () => void;
  destroy(): void;
};

/**
 * Opens the shared canvas document named by the canvas id.
 * `getToken` returns the current access token. The provider sends it on every connect.
 */
export function connectCanvas(
  canvasId: string,
  url: string,
  getToken: () => string,
): CanvasSession {
  const doc = new Y.Doc();
  const statusListeners = new Set<(status: ConnectionStatus) => void>();
  const accessListeners = new Set<(access: CanvasAccess) => void>();

  const session: CanvasSession = {
    doc,
    status: "disconnected",
    access: { state: "pending" },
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
    destroy() {
      statusListeners.clear();
      accessListeners.clear();
      provider.destroy();
      doc.destroy();
    },
  };

  function setStatus(next: ConnectionStatus): void {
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

  const provider = new HocuspocusProvider({
    url,
    name: canvasId,
    document: doc,
    token: getToken,
    onConnect: () => setStatus("connected"),
    onStatus: ({ status }) =>
      setStatus(
        status === WebSocketStatus.Connected ? "connected" : "disconnected",
      ),
    onAuthenticated: ({ scope }) => setAccess(accessFromScope(scope)),
    onAuthenticationFailed: ({ reason }) => {
      const access = accessFromFailure(reason);
      setAccess(access);
      // A refusal for membership or origin stays until the page reloads.
      if (access.state === "denied" && access.reason !== "invalid-token") {
        provider.disconnect();
      }
    },
    onDisconnect: () => setStatus("disconnected"),
    onClose: () => setStatus("disconnected"),
  });

  return session;
}
