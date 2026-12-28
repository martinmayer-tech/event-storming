/**
 * The Pivotal events lane (ADR-0198): a visible band under the top bar. It names each pivotal event by its
 * own text above its line. A phase is the span between two pivotal events and has no name, so the band
 * shades each span and names none. The band starts clear of the tool rail and stays while the board holds
 * a pivotal event. Edge marks count the events off screen. The lane renders only when the view or a
 * pivotal event changes.
 */
import type { Sticky } from "@event-storming/board-model";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { styleForSticky } from "./stickyStyles";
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

/** The band's left edge when the rail has no size: the rail's 12 px inset, its 88 px width, and a 12 px gap. */
export const LANE_FALLBACK_LEFT = 112;
/** The gap between the band and the right edge of the window. */
export const LANE_RIGHT_GAP = 12;
/** The gap between the rail's right edge and the band. */
const RAIL_GAP = 12;
/** The label of a pivotal event whose text holds only white space, as in the Pivotal events panel. */
const UNTITLED = "Untitled";

type PivotalLaneProps = {
  stickies: readonly Sticky[];
  view: ViewStore;
  /** Centres the view on a pivotal event. An edge mark calls it with the nearest event off screen. */
  onCentre(id: string): void;
  /** The side panel column. A panel that opens over an item hides it, so the lane checks again. */
  cover?: HTMLElement | null;
};

function countLabel(count: number, side: "left" | "right"): string {
  return `${count} pivotal ${count === 1 ? "event" : "events"} off screen to the ${side}`;
}

export const PivotalLane = memo(function PivotalLane({ stickies, view: viewStore, onCentre, cover = null }: PivotalLaneProps) {
  const pivotal = useMemo(
    () =>
      stickies
        .filter((sticky) => sticky.kind === "domain-event" && sticky.pivotal === true)
        .sort((a, b) => a.x - b.x || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)),
    [stickies],
  );
  const view = useSyncExternalStore(viewStore.subscribe, viewStore.get);
  const [width, setWidth] = useState(() => (typeof window === "undefined" ? 1280 : window.innerWidth));
  const [left, setLeft] = useState(LANE_FALLBACK_LEFT);
  const lane = useRef<HTMLElement>(null);
  const hasPivotal = pivotal.length > 0;

  // A panel or a menu that opens over an item hides it, so the lane checks again on each change around it.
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

  // The band starts clear of the tool rail, so the rail never covers the title (ADR-0198).
  useLayoutEffect(() => {
    const rail = lane.current?.parentElement?.querySelector<HTMLElement>(".tool-rail");
    if (!rail) return;
    const measure = () => {
      const right = rail.offsetLeft + rail.offsetWidth;
      setLeft(rail.offsetWidth > 0 ? right + RAIL_GAP : LANE_FALLBACK_LEFT);
    };
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(rail);
    return () => observer.disconnect();
  }, [hasPivotal, width]);

  // An item under a side panel, a menu, or the rail is hidden, so no one aims at a covered target (WCAG 2.5.8).
  useLayoutEffect(() => hideCovered(lane.current));

  if (!hasPivotal) return null;
  const bandWidth = Math.max(0, width - LANE_RIGHT_GAP - left);
  // Each boundary in band coordinates: the line's screen x less the band's left edge.
  const bounds = pivotal.map((sticky) => ({
    sticky,
    at: view.x + (sticky.x + styleForSticky(sticky).width / 2) * view.scale - left,
  }));
  const before = bounds.filter(({ at }) => at < 0);
  const after = bounds.filter(({ at }) => at > bandWidth);
  const shown = bounds.filter(({ at }) => at >= 0 && at <= bandWidth);
  // A phase is the span between two boundaries, and before the first or after the last. It has no name.
  const edges = [-Infinity, ...bounds.map(({ at }) => at), Infinity];
  const phases = edges.slice(1).flatMap((end, index) => {
    const start = Math.max(0, edges[index]!);
    const stop = Math.min(bandWidth, end);
    return stop > start ? [{ index, start, stop }] : [];
  });
  const nearestBefore = before.at(-1);
  const nearestAfter = after[0];

  return (
    <section
      ref={lane}
      className="pivotal-lane"
      aria-label="Pivotal events lane"
      style={{ left: `${left}px`, right: `${LANE_RIGHT_GAP}px` }}
    >
      <div className="pivotal-lane-phases" aria-hidden="true">
        {phases.map(({ index, start, stop }) => (
          <div
            key={index}
            className="pivotal-lane-phase"
            data-shade={index % 2 === 0 ? "even" : "odd"}
            style={{ left: `${start}px`, width: `${stop - start}px` }}
          />
        ))}
      </div>
      <ul className="pivotal-lane-list">
        {shown.map(({ sticky, at }) => (
          <li key={sticky.id} data-pivot-id={sticky.id} className="pivotal-lane-item" style={{ left: `${at}px` }}>
            <span className="pivotal-lane-label">{sticky.text.trim() === "" ? UNTITLED : sticky.text}</span>
          </li>
        ))}
      </ul>
      <div className="pivotal-lane-start">
        <span className="pivotal-lane-title" aria-hidden="true">
          Pivotal events
        </span>
        {nearestBefore && (
          <button
            type="button"
            className="pivotal-lane-edge"
            aria-label={countLabel(before.length, "left")}
            title={countLabel(before.length, "left")}
            onClick={() => onCentre(nearestBefore.sticky.id)}
          >
            <span aria-hidden="true">‹ {before.length}</span>
          </button>
        )}
      </div>
      {nearestAfter && (
        <button
          type="button"
          className="pivotal-lane-edge pivotal-lane-edge-right"
          aria-label={countLabel(after.length, "right")}
          title={countLabel(after.length, "right")}
          onClick={() => onCentre(nearestAfter.sticky.id)}
        >
          <span aria-hidden="true">{after.length} ›</span>
        </button>
      )}
    </section>
  );
});

/**
 * Hides each item or edge mark that another element covers or the band edge clips.
 * Axe counts a covered target as too small.
 */
function hideCovered(element: HTMLElement | null): void {
  if (!element || typeof document.elementFromPoint !== "function") return;
  const band = element.getBoundingClientRect();
  for (const item of element.querySelectorAll<HTMLElement>(".pivotal-lane-item, .pivotal-lane-edge")) {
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
    const clipped = box.left < Math.max(0, band.left) || box.right > Math.min(window.innerWidth, band.right);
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
