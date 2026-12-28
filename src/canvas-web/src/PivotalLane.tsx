/**
 * The Pivotal events lane (ADR-0197): a fixed band under the top bar that names each phase above its
 * pivotal line. It renders only when the view or a pivotal event changes, and only the labels on screen.
 */
import { normaliseObjectName, setPivotalLabel, type Sticky } from "@event-storming/board-model";
import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type * as Y from "yjs";
import { styleForSticky } from "./stickyStyles";
import { TitleEditor } from "./TitleEditor";
import type { Viewport } from "./viewport";

/** Holds the view outside React state, so a pan renders the lane alone. */
export type ViewStore = {
  get(): Viewport;
  set(view: Viewport): void;
  subscribe(listener: () => void): () => void;
};

export function createViewStore(initial: Viewport): ViewStore {
  let view = initial;
  const listeners = new Set<() => void>();
  return {
    get: () => view,
    set(next) {
      if (next.x === view.x && next.y === view.y && next.scale === view.scale) return;
      view = next;
      for (const listener of listeners) listener();
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}

/** Labels this far past either screen edge still render, so a label slides in rather than pops. */
const EDGE_SLACK = 240;
const LABEL_HELP = "Use 1 to 80 characters, or leave it empty to clear the label.";

type PivotalLaneProps = {
  doc: Y.Doc;
  stickies: readonly Sticky[];
  view: ViewStore;
  readOnly: boolean;
  /** The side panel column. A panel that opens over a label hides it, so the lane checks again. */
  cover?: HTMLElement | null;
  /** Tells a screen reader the result through the page's polite live region. */
  announce(message: string): void;
};

export function PivotalLane({ doc, stickies, view: viewStore, readOnly, cover = null, announce }: PivotalLaneProps) {
  const pivotal = useMemo(
    () => stickies.filter((sticky) => sticky.kind === "domain-event" && sticky.pivotal === true).sort((a, b) => a.x - b.x),
    [stickies],
  );
  const view = useSyncExternalStore(viewStore.subscribe, viewStore.get);
  const [editing, setEditing] = useState<string | null>(null);
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 1280 : window.innerWidth));
  const lane = useRef<HTMLElement>(null);
  const hasPivotal = pivotal.length > 0;

  // A panel or a menu that opens over a label hides it, so the lane checks again on each change around it.
  useEffect(() => {
    const host = lane.current?.parentElement;
    if (!host || typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(() => hideCovered(lane.current));
    observer.observe(host, { childList: true, subtree: true });
    if (cover) observer.observe(cover, { childList: true, subtree: true });
    return () => observer.disconnect();
  }, [cover, hasPivotal]);

  useEffect(() => {
    const resize = () => setWidth(window.innerWidth);
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, []);

  // The lane sits under the top bar, which wraps taller on a narrow window.
  useEffect(() => {
    const element = lane.current;
    const bar = element?.parentElement?.querySelector<HTMLElement>(".board-top-bar");
    if (!element || !bar) return;
    const place = () => element.style.setProperty("--pivotal-lane-top", `${bar.offsetTop + bar.offsetHeight + 4}px`);
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(bar);
    return () => observer.disconnect();
  }, [hasPivotal]);

  // A label under a side panel, a menu, or the rail is hidden, so no one aims at a covered target (WCAG 2.5.8).
  useLayoutEffect(() => hideCovered(lane.current));

  if (!hasPivotal) return null;
  const shown = pivotal
    .map((sticky) => ({ sticky, left: view.x + (sticky.x + styleForSticky(sticky).width / 2) * view.scale }))
    .filter(({ left }) => left > -EDGE_SLACK && left < width + EDGE_SLACK);

  return (
    <section ref={lane} className="pivotal-lane" aria-label="Pivotal events lane">
      <span className="pivotal-lane-title" aria-hidden="true">
        Pivotal events
      </span>
      <ul className="pivotal-lane-list">
        {shown.map(({ sticky, left }) => {
          const label = sticky.pivotalLabel ?? sticky.text;
          const named = sticky.pivotalLabel !== undefined;
          return (
            <li key={sticky.id} data-pivot-id={sticky.id} className="pivotal-lane-item" style={{ left: `${left}px` }}>
              {editing === sticky.id ? (
                <TitleEditor
                  initial={sticky.pivotalLabel ?? ""}
                  formLabel="Rename phase"
                  fieldLabel="Phase label"
                  help={LABEL_HELP}
                  maxLength={160}
                  normalise={(value) => (value.trim() === "" ? "" : normaliseObjectName(value))}
                  onSave={(next) => {
                    setPivotalLabel(doc, sticky.id, next === "" ? null : next);
                    announce(next === "" ? `Cleared the phase label of ${sticky.text}` : `Phase label set to ${next}`);
                  }}
                  onClose={() => setEditing(null)}
                  className="pivotal-lane-form"
                />
              ) : readOnly ? (
                <span className={named ? "pivotal-lane-label" : "pivotal-lane-label pivotal-lane-unnamed"}>{label}</span>
              ) : (
                <button
                  type="button"
                  className={named ? "pivotal-lane-label" : "pivotal-lane-label pivotal-lane-unnamed"}
                  aria-description={`Edit the phase label of ${sticky.text}`}
                  title="Edit the phase label"
                  onClick={() => setEditing(sticky.id)}
                >
                  {label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** Hides each label that another element covers or the screen edge clips. Axe counts a covered target as too small. */
function hideCovered(element: HTMLElement | null): void {
  if (!element || typeof document.elementFromPoint !== "function") return;
  for (const item of element.querySelectorAll<HTMLElement>(".pivotal-lane-item")) {
    item.style.visibility = "";
    const box = item.getBoundingClientRect();
    if (box.width === 0) continue;
    const inset = 2;
    const points: [number, number][] = [
      [box.left + inset, box.top + inset],
      [box.right - inset, box.top + inset],
      [box.left + inset, box.bottom - inset],
      [box.right - inset, box.bottom - inset],
    ];
    const clipped = box.left < 0 || box.right > window.innerWidth;
    const covered =
      clipped ||
      points.some(([x, y]) => {
        const top = document.elementFromPoint(x, y);
        return top !== null && !item.contains(top);
      });
    const hidden = covered ? "hidden" : "";
    if (item.style.visibility !== hidden) item.style.visibility = hidden;
  }
}
