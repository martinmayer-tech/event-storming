import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { HISTORY_PAGE_SIZE, type HistoryAction, type HistoryApi, type HistoryEntry } from "./historyApi";
import { AgentBadge } from "./PresenceList";
import type { ConnectionStatus } from "./session";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";

type HistoryPanelProps = {
  api: HistoryApi;
  /** Subscribes to the history push of the session. Absent when the session has no stateless channel. */
  onHistory?: (listener: (entry: HistoryEntry) => void) => () => void;
  /** The clock of the relative times. Tests pass a fixed one. */
  now?: () => number;
  /** Hears each opening of the panel (ADR-0040). */
  onOpen?: () => void;
  /** Each change of the canvas link status. An open panel catches up on a return to `connected` (ADR-0070). */
  onStatus?: (listener: (status: ConnectionStatus) => void) => () => void;
  /** The agent batches section, which sits above the server history (ADR-0197). */
  agentBatches?: ReactNode;
  /** The board snapshots, which show above the agent batches (ADR-0210). */
  snapshots?: ReactNode;
  /** The board's current name of a person by subject, so a rename shows in old rows (ADR-0234). */
  nameOf?: (subject: string) => string | null | undefined;
};

type LoadState = "loading" | "ready" | "failed";

const ACTION_WORDS: Record<HistoryAction, string> = {
  add: "added",
  update: "edited",
  delete: "deleted",
};

/** The relative times refresh this often while the panel is open. */
const CLOCK_TICK_MS = 30_000;

/** Words the age of an ISO time, such as "2 min ago". */
export function relativeTime(iso: string, now: number): string {
  const seconds = Math.max(0, Math.floor((now - Date.parse(iso)) / 1000));
  if (seconds < 60) {
    return "just now";
  }
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) {
    return `${minutes} min ago`;
  }
  const hours = Math.floor(minutes / 60);
  if (hours < 24) {
    return `${hours} h ago`;
  }
  return `${Math.floor(hours / 24)} d ago`;
}

/** Puts a new entry at the top. An entry with a known id replaces its row in place. */
function upsert(entries: HistoryEntry[], entry: HistoryEntry): HistoryEntry[] {
  const index = entries.findIndex((known) => known.id === entry.id);
  if (index === -1) {
    return [entry, ...entries];
  }
  return entries.map((known, position) => (position === index ? entry : known));
}

/**
 * Merges the newest page into the rows (ADR-0093). The page's version of each entry wins,
 * because the server may have merged later edits into it. Rows follow id order, newest first.
 */
function catchUp(entries: HistoryEntry[], page: HistoryEntry[]): HistoryEntry[] {
  if (page.length === 0) return entries;
  const byId = new Map(entries.map((entry) => [entry.id, entry]));
  for (const entry of page) byId.set(entry.id, entry);
  return [...byId.values()].sort((a, b) => {
    const left = BigInt(a.id);
    const right = BigInt(b.id);
    return left === right ? 0 : left < right ? 1 : -1;
  });
}

/** The most pages one catch-up reads before it resets the rows (ADR-0095). */
export const MAX_CATCH_UP_PAGES = 4;

function newestId(entries: HistoryEntry[]): bigint | null {
  let newest: bigint | null = null;
  for (const entry of entries) {
    const id = BigInt(entry.id);
    if (newest === null || id > newest) newest = id;
  }
  return newest;
}

/**
 * Keeps the rows newer than the catch-up pages, then adds the pages (ADR-0095).
 * A push that arrived during the catch-up stays.
 */
function resetTo(entries: HistoryEntry[], pages: HistoryEntry[]): HistoryEntry[] {
  const newest = newestId(pages);
  const newer = newest === null ? [] : entries.filter((entry) => BigInt(entry.id) > newest);
  return catchUp(newer, pages);
}

/** Appends an older page. A row already shown came from a push, so it wins. */
function appendPage(entries: HistoryEntry[], page: HistoryEntry[]): HistoryEntry[] {
  const known = new Set(entries.map((entry) => entry.id));
  return [...entries, ...page.filter((entry) => !known.has(entry.id))];
}

/** The History button and the panel it opens (REQ-002). Excerpts render as text, never as HTML. */
export function HistoryPanel({ api, onHistory, now = Date.now, onOpen, onStatus, agentBatches, snapshots, nameOf }: HistoryPanelProps) {
  const panelId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  const [state, setState] = useState<LoadState>("loading");
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [next, setNext] = useState<string | null>(null);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [olderFailed, setOlderFailed] = useState(false);
  const [clock, setClock] = useState(now);
  // A ref keeps the clock out of the effect dependencies, so a new clock function triggers no new read.
  const clockSource = useRef(now);
  clockSource.current = now;
  const list = useRef<HTMLUListElement>(null);
  // The catch-up reads the shown rows when the link returns, outside a state update.
  const shown = useRef(entries);
  shown.current = entries;
  // Each opening gets a new generation, so a late answer for a closed panel changes nothing.
  const generation = useRef(0);

  useEffect(() => {
    if (!open) {
      return;
    }
    const current = ++generation.current;
    setState("loading");
    setEntries([]);
    setNext(null);
    // A close during an older page load leaves no disabled Load older behind (ADR-0060).
    setLoadingOlder(false);
    setOlderFailed(false);
    setClock(clockSource.current());
    api.listHistory({ limit: HISTORY_PAGE_SIZE }).then(
      (page) => {
        if (generation.current !== current) return;
        setEntries((shown) => appendPage(shown, page.entries));
        setNext(page.next);
        setState("ready");
      },
      () => {
        if (generation.current !== current) return;
        setState("failed");
      },
    );
    const unsubscribe = onHistory?.((entry) => setEntries((shown) => upsert(shown, entry)));
    // The server never replays a push the link missed, so a return to connected reads the newest pages (ADR-0070).
    // It reads back to the newest shown row, for at most 4 pages (ADR-0095).
    const runCatchUp = async (): Promise<void> => {
      const known = newestId(shown.current);
      const pages: HistoryEntry[] = [];
      let before: string | undefined;
      let next: string | null = null;
      for (let read = 0; read < MAX_CATCH_UP_PAGES; read += 1) {
        const page = await api.listHistory(before === undefined ? { limit: HISTORY_PAGE_SIZE } : { before, limit: HISTORY_PAGE_SIZE });
        if (generation.current !== current) return;
        pages.push(...page.entries);
        next = page.next;
        const reached = known !== null && page.entries.some((entry) => BigInt(entry.id) <= known);
        if (reached) {
          setEntries((rows) => catchUp(rows, pages));
          // A catch-up that returns pages clears an earlier failed load (ADR-0146).
          setState("ready");
          return;
        }
        // An empty panel has no gap to close, so one page and its cursor suffice.
        if (next === null || known === null) break;
        before = next;
      }
      // The pages never reached the shown rows, so a gap would remain. Load older continues from the last page.
      setEntries((rows) => resetTo(rows, pages));
      setNext(next);
      setState("ready");
    };
    const stopCatchUp = onStatus?.((status) => {
      if (status !== "connected") return;
      // A failed catch-up keeps the shown rows. The next reconnect tries again.
      runCatchUp().catch(() => undefined);
    });
    const tick = setInterval(() => setClock(clockSource.current()), CLOCK_TICK_MS);
    return () => {
      generation.current += 1;
      unsubscribe?.();
      stopCatchUp?.();
      clearInterval(tick);
    };
  }, [open, api, onHistory, onStatus]);

  function loadOlder(): void {
    if (next === null || loadingOlder) {
      return;
    }
    const current = generation.current;
    setLoadingOlder(true);
    setOlderFailed(false);
    api.listHistory({ before: next, limit: HISTORY_PAGE_SIZE }).then(
      (page) => {
        if (generation.current !== current) return;
        setEntries((shown) => appendPage(shown, page.entries));
        setNext(page.next);
        setLoadingOlder(false);
        setClock(clockSource.current());
        if (page.next === null) {
          // The button goes away, so focus moves to the list rather than the page body.
          list.current?.focus();
        }
      },
      () => {
        if (generation.current !== current) return;
        setLoadingOlder(false);
        setOlderFailed(true);
      },
    );
  }

  return (
    <div className="history">
      <button
        ref={focus.toggle}
        type="button"
        className="history-toggle"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => {
          setOpen(!open);
          if (!open) onOpen?.();
        }}
      >
        History
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
        <section
          id={panelId}
          className="history-panel"
          aria-labelledby={headingId}
          onKeyDown={focus.handleKeyDown}
        >
          <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
            History
          </h2>
          {snapshots}
          {agentBatches}
          {state === "loading" && <p role="status">Loading history</p>}
          {state === "failed" && <p role="alert">History is unavailable</p>}
          {state === "ready" && entries.length === 0 && <p>No changes yet</p>}
          <ul ref={list} tabIndex={-1} aria-label="History entries" className="history-list">
            {entries.map((entry) => (
              <li key={entry.id} data-entry-id={entry.id} className="history-row">
                <span className="history-actor">{(entry.actor.kind === "human" ? nameOf?.(entry.actor.id) : null) ?? entry.actor.name}</span>
                {entry.actor.kind === "agent" && <AgentBadge />}
                <span className="history-action">{ACTION_WORDS[entry.action]}</span>
                <span className="history-excerpt">{entry.excerpt}</span>
                <time className="history-time" dateTime={entry.at} title={entry.at}>
                  {relativeTime(entry.at, clock)}
                </time>
              </li>
            ))}
          </ul>
          {olderFailed && <p role="alert">History is unavailable</p>}
          {state === "ready" && next !== null && (
            <button type="button" onClick={loadOlder} disabled={loadingOlder}>
              Load older
            </button>
          )}
        </section>
        </SidePanel>
      )}
    </div>
  );
}
