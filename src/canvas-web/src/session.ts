import { HocuspocusProvider, WebSocketStatus } from "@hocuspocus/provider";
import * as Y from "yjs";

export type ConnectionStatus = "connected" | "disconnected";

export type CanvasSession = {
  doc: Y.Doc;
  status: ConnectionStatus;
  onStatus(listener: (status: ConnectionStatus) => void): () => void;
  destroy(): void;
};

/** Opens the shared canvas document named by the canvas id. */
export function connectCanvas(canvasId: string, url: string): CanvasSession {
  const doc = new Y.Doc();
  const listeners = new Set<(status: ConnectionStatus) => void>();

  const session: CanvasSession = {
    doc,
    status: "disconnected",
    onStatus(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    destroy() {
      listeners.clear();
      provider.destroy();
      doc.destroy();
    },
  };

  function setStatus(next: ConnectionStatus): void {
    if (session.status === next) {
      return;
    }
    session.status = next;
    for (const listener of listeners) {
      listener(next);
    }
  }

  const provider = new HocuspocusProvider({
    url,
    name: canvasId,
    document: doc,
    onConnect: () => setStatus("connected"),
    onStatus: ({ status }) =>
      setStatus(
        status === WebSocketStatus.Connected ? "connected" : "disconnected",
      ),
    onDisconnect: () => setStatus("disconnected"),
    onClose: () => setStatus("disconnected"),
  });

  return session;
}
