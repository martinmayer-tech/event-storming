import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { CanvasPage } from "./CanvasPage";
import { connectCanvas } from "./session";
import "./styles.css";

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;

/** Reads the canvas id from `/c/{canvasId}`, or redirects to a new canvas. */
function resolveCanvasId(): string {
  const match = /^\/c\/([^/]+)\/?$/.exec(window.location.pathname);
  const candidate = match?.[1];
  if (candidate && CANVAS_ID_PATTERN.test(candidate)) {
    return candidate;
  }
  const canvasId = crypto.randomUUID().toLowerCase();
  window.history.replaceState(null, "", `/c/${canvasId}`);
  return canvasId;
}

const syncUrl =
  import.meta.env.VITE_SYNC_URL || `ws://${window.location.hostname}:1234`;
const canvasId = resolveCanvasId();
const session = connectCanvas(canvasId, syncUrl);

const rootElement = document.getElementById("root");
if (!rootElement) {
  throw new Error("Missing #root element");
}

createRoot(rootElement).render(
  <StrictMode>
    <CanvasPage canvasId={canvasId} session={session} />
  </StrictMode>,
);
