/**
 * Board snapshots in the History panel (ADR-0210). A person saves the board as it stands, opens a snapshot
 * read-only, exports it through the board's own export dialogs, and compares two snapshots.
 */
import {
  FORMAT_LABELS,
  boardImageInputOf,
  diffStickies,
  exportCanvas,
  formatOf,
  loadSnapshot,
  normaliseSnapshotName,
  serialiseCanvas,
  stepName,
  type ChangedSticky,
  type StickyDiff,
  type StickyRef,
} from "@event-storming/board-model";
import {
  COMPARE_MARKS,
  STICKY_STYLES,
  boardSvgDocument,
  buildBoardScene,
  compareSvg,
  imageSize,
  type BoardImageInput,
  type CompareMark,
} from "@event-storming/board-model/image";
import { useEffect, useId, useMemo, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from "react";
import type * as Y from "yjs";
import { ExportImageDialog, dialogKeys, downloadBlob, useDialogFocus, type ExportSource } from "./ExportImageDialog";
import { ExportPdfDialog } from "./ExportPdfDialog";
import { ExportReportDialog } from "./ExportReportDialog";
import { sceneMeasures } from "./boardImageExport";
import { SnapshotApiError, type Snapshot, type SnapshotApi } from "./snapshotApi";
import { createPortal } from "react-dom";
import "./snapshots.css";

const numbers = new Intl.NumberFormat("en-GB");
const times = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short" });
const ZOOMS = [0.25, 0.5, 0.75, 1, 1.5, 2] as const;

/** The words for a failed snapshot request, from the server's error code. */
export function snapshotError(failure: unknown, action: string): string {
  if (failure instanceof SnapshotApiError) {
    if (failure.code === "snapshot-limit") return "This board holds 50 snapshots, the most it can keep. Delete one to save another.";
    if (failure.code === "snapshot-too-large") return "The board is too large to keep as a snapshot.";
    if (failure.code === "snapshot-not-found") return "That snapshot is gone. Someone may have deleted it.";
    if (failure.status === 403) return `You can't ${action} this snapshot.`;
  }
  return `The snapshot did not ${action}. Try again.`;
}

/** One line on who saved a snapshot, when, and how large the board was. */
export function snapshotLine(snapshot: Snapshot): string {
  const who = snapshot.automatic ? "Saved at a step change" : `Saved by ${snapshot.createdBy.name}`;
  const count = snapshot.stickies === 1 ? "1 sticky" : `${numbers.format(snapshot.stickies)} stickies`;
  const step = snapshot.step ? `, ${stepName(snapshot.step)}` : "";
  return `${who}, ${times.format(new Date(snapshot.createdAt))}${step}, ${count}`;
}

/** A loaded snapshot: its document and what the renderer and the exports read from it. */
type Loaded = { snapshot: Snapshot; doc: Y.Doc; input: BoardImageInput };

async function loadOne(api: SnapshotApi, snapshot: Snapshot): Promise<Loaded> {
  const doc = loadSnapshot(await api.state(snapshot.id));
  return { snapshot, doc, input: boardImageInputOf(doc) };
}

/**
 * Focuses the dialog itself while its controls still wait for the snapshot, so Escape reaches it and
 * not the History panel behind it.
 */
function useFocusInside(box: RefObject<HTMLDivElement | null>): void {
  useEffect(() => {
    const element = box.current;
    if (element && !element.contains(document.activeElement)) element.focus();
  }, [box]);
}

function svgSource(svg: string): string {
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

type SnapshotSectionProps = {
  api: SnapshotApi;
  canvasId: string;
  /** True for an owner or an editor, who may save a snapshot. */
  canSave: boolean;
  /** Receives each snapshot that a workshop step change saved. */
  onSnapshot?: (listener: (snapshot: Snapshot) => void) => () => void;
  /** Speaks a short message in the page's live region. */
  announce?: (message: string) => void;
};

/** The Snapshots part of the History panel: save, list, open, delete, and compare. */
export function SnapshotSection({ api, canvasId, canSave, onSnapshot, announce }: SnapshotSectionProps) {
  const headingId = useId();
  const nameId = useId();
  const fromId = useId();
  const toId = useId();
  const [snapshots, setSnapshots] = useState<Snapshot[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [opened, setOpened] = useState<Snapshot | null>(null);
  const [fromChoice, setFrom] = useState("");
  const [toChoice, setTo] = useState("");
  const [comparing, setComparing] = useState<[Snapshot, Snapshot] | null>(null);
  const loads = useRef(0);

  function reload(): void {
    const current = (loads.current += 1);
    api.list().then(
      (list) => {
        if (loads.current !== current) return;
        setSnapshots(list);
        setFailed(false);
      },
      () => {
        if (loads.current === current) setFailed(true);
      },
    );
  }

  useEffect(() => {
    reload();
    // A step change saves a snapshot on the server, so the list reads it again for the delete right.
    const stop = onSnapshot?.(() => reload());
    return () => {
      loads.current += 1;
      stop?.();
    };
  }, [api, onSnapshot]);

  // The compare choices default to the two newest snapshots, oldest first. The render works them out,
  // so the first paint of the list already shows them (0000216). A choice whose snapshot went falls back too.
  const listed = (id: string) => snapshots?.some((entry) => entry.id === id) ?? false;
  const from = listed(fromChoice) ? fromChoice : (snapshots?.[1]?.id ?? "");
  const to = listed(toChoice) ? toChoice : (snapshots?.[0]?.id ?? "");

  const nameProblem = name.trim() === "" || normaliseSnapshotName(name) !== null ? null : "Use 1 to 80 characters with no line break.";

  async function save(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (busy || nameProblem) return;
    setBusy(true);
    setError(null);
    try {
      const saved = await api.save(name.trim() === "" ? undefined : name.trim());
      setName("");
      setSnapshots((list) => [saved, ...(list ?? []).filter((entry) => entry.id !== saved.id)]);
      const message = `Saved snapshot ${saved.name}`;
      setStatus(message);
      announce?.(message);
    } catch (failure) {
      setError(snapshotError(failure, "save"));
    } finally {
      setBusy(false);
    }
  }

  async function remove(snapshot: Snapshot): Promise<void> {
    setError(null);
    try {
      await api.remove(snapshot.id);
      setSnapshots((list) => (list ?? []).filter((entry) => entry.id !== snapshot.id));
      const message = `Deleted snapshot ${snapshot.name}`;
      setStatus(message);
      announce?.(message);
    } catch (failure) {
      setError(snapshotError(failure, "delete"));
    }
  }

  function compare(): void {
    const earlier = snapshots?.find((entry) => entry.id === from);
    const later = snapshots?.find((entry) => entry.id === to);
    if (earlier && later && earlier.id !== later.id) setComparing([earlier, later]);
  }

  return (
    <section className="snapshots" aria-labelledby={headingId}>
      <h3 id={headingId} className="snapshots-heading">
        Snapshots
      </h3>
      {canSave && (
        <form className="snapshot-save" onSubmit={(event) => void save(event)}>
          <label htmlFor={nameId}>Snapshot name</label>
          <div className="snapshot-save-row">
            <input
              id={nameId}
              className="es-input"
              value={name}
              maxLength={160}
              placeholder="Optional"
              aria-invalid={nameProblem !== null}
              aria-describedby={nameProblem ? `${nameId}-problem` : undefined}
              onChange={(event) => setName(event.target.value)}
            />
            <button type="submit" className="es-button es-button-small es-button-primary" disabled={busy || nameProblem !== null}>
              Save snapshot
            </button>
          </div>
          {nameProblem && (
            <p id={`${nameId}-problem`} className="es-error">
              {nameProblem}
            </p>
          )}
        </form>
      )}
      {error && (
        <p role="alert" className="es-error">
          {error}
        </p>
      )}
      <p role="status" className="visually-hidden">
        {status}
      </p>
      {snapshots === null && !failed && <p role="status">Loading snapshots</p>}
      {failed && <p role="alert">Snapshots are unavailable</p>}
      {snapshots !== null && snapshots.length === 0 && <p>No snapshots yet</p>}
      {snapshots !== null && snapshots.length > 0 && (
        <ul aria-labelledby={headingId} className="snapshot-list">
          {snapshots.map((snapshot) => (
            <li key={snapshot.id} className="snapshot-row">
              <div className="snapshot-text">
                <p className="snapshot-name">{snapshot.name}</p>
                <p className="snapshot-meta">{snapshotLine(snapshot)}</p>
              </div>
              <button
                type="button"
                className="es-button es-button-small es-button-secondary"
                aria-label={`Open snapshot ${snapshot.name}`}
                onClick={() => setOpened(snapshot)}
              >
                Open
              </button>
              {snapshot.canDelete && (
                <button
                  type="button"
                  className="es-button es-button-small es-button-secondary"
                  aria-label={`Delete snapshot ${snapshot.name}`}
                  onClick={() => void remove(snapshot)}
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {snapshots !== null && snapshots.length >= 2 && (
        <fieldset className="snapshot-compare">
          <legend>Compare two snapshots</legend>
          <label htmlFor={fromId}>From</label>
          <select id={fromId} className="es-select" value={from} onChange={(event) => setFrom(event.target.value)}>
            {snapshots.map((snapshot) => (
              <option key={snapshot.id} value={snapshot.id}>
                {snapshot.name}, {times.format(new Date(snapshot.createdAt))}
              </option>
            ))}
          </select>
          <label htmlFor={toId}>To</label>
          <select id={toId} className="es-select" value={to} onChange={(event) => setTo(event.target.value)}>
            {snapshots.map((snapshot) => (
              <option key={snapshot.id} value={snapshot.id}>
                {snapshot.name}, {times.format(new Date(snapshot.createdAt))}
              </option>
            ))}
          </select>
          <button type="button" className="es-button es-button-small es-button-secondary" disabled={from === to} onClick={compare}>
            Compare
          </button>
          {from === to && <p className="es-help">Choose two different snapshots.</p>}
        </fieldset>
      )}
      {opened && <SnapshotDialog api={api} canvasId={canvasId} snapshot={opened} onClose={() => setOpened(null)} />}
      {comparing && <CompareDialog api={api} earlier={comparing[0]} later={comparing[1]} onClose={() => setComparing(null)} />}
    </section>
  );
}

type Exporting = "image" | "pdf" | "report" | null;

type SnapshotDialogProps = {
  api: SnapshotApi;
  canvasId: string;
  snapshot: Snapshot;
  onClose: () => void;
};

/** Opens a snapshot read-only: the shared renderer's picture, a zoom, and the board's exports. */
export function SnapshotDialog({ api, canvasId, snapshot, onClose }: SnapshotDialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number | null>(null);
  const [exporting, setExporting] = useState<Exporting>(null);

  useDialogFocus(box);
  useFocusInside(box);

  useEffect(() => {
    let live = true;
    loadOne(api, snapshot).then(
      (result) => {
        if (live) setLoaded(result);
      },
      (failure: unknown) => {
        if (live) setError(snapshotError(failure, "open"));
      },
    );
    return () => {
      live = false;
    };
  }, [api, snapshot]);

  const picture = useMemo(() => {
    if (!loaded) return null;
    const scene = buildBoardScene(loaded.input, { measures: sceneMeasures() });
    const size = imageSize(scene.area, 1);
    return { src: svgSource(boardSvgDocument(scene, size)), ...size };
  }, [loaded]);

  const source: ExportSource | null = loaded ? { input: loaded.input, selection: [], view: null } : null;

  function exportFile(): void {
    if (!loaded) return;
    const json = serialiseCanvas(exportCanvas(loaded.doc, canvasId));
    downloadBlob(new Blob([json], { type: "application/json" }), `${canvasId}-snapshot.json`);
  }

  function step(direction: 1 | -1): void {
    const current = zoom ?? 1;
    const index = ZOOMS.findIndex((value) => value >= current);
    const next = ZOOMS[Math.min(ZOOMS.length - 1, Math.max(0, (index === -1 ? ZOOMS.length - 1 : index) + direction))];
    setZoom(next ?? 1);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (exporting) return;
    dialogKeys(event, box.current, onClose);
  }

  const lanes = loaded?.input.lanes?.length ?? 0;
  const frames = loaded?.input.frames?.length ?? 0;

  // The dialog renders on the page body, so the History panel's own button styles never reach it.
  return createPortal(
    <>
      <div className="es-scrim" aria-hidden="true" />
      <div
        ref={box}
        className="es-dialog snapshot-dialog"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={titleId}
        aria-hidden={exporting ? true : undefined}
        inert={exporting !== null}
        onKeyDown={handleKeyDown}
      >
        <h2 id={titleId}>Snapshot: {snapshot.name}</h2>
        <p className="snapshot-meta">{snapshotLine(snapshot)}. This snapshot is read-only.</p>
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        {!loaded && !error && <p role="status">Loading the snapshot</p>}
        {loaded && picture && (
          <>
            <p>
              {numbers.format(loaded.input.stickies.length)} stickies, {numbers.format(lanes)} lanes, and {numbers.format(frames)} frames.
            </p>
            <div className="snapshot-zoom" role="group" aria-label="Zoom">
              <button type="button" className="es-button es-button-small es-button-secondary" onClick={() => step(-1)}>
                Zoom out
              </button>
              <button type="button" className="es-button es-button-small es-button-secondary" onClick={() => setZoom(null)} aria-pressed={zoom === null}>
                Fit
              </button>
              <button type="button" className="es-button es-button-small es-button-secondary" onClick={() => step(1)}>
                Zoom in
              </button>
              <span aria-live="polite">{zoom === null ? "Fitted to the dialog" : `${Math.round(zoom * 100)}%`}</span>
            </div>
            <div className="snapshot-picture" tabIndex={0} role="region" aria-label="Snapshot picture">
              <img
                src={picture.src}
                alt={`The board as it stood in snapshot ${snapshot.name}`}
                width={zoom === null ? undefined : Math.round(picture.width * zoom)}
                className={zoom === null ? "snapshot-picture-fit" : undefined}
              />
            </div>
          </>
        )}
        <div className="es-dialog-actions">
          <button type="button" className="es-button es-button-secondary" disabled={!loaded} onClick={() => setExporting("image")}>
            Export image
          </button>
          <button type="button" className="es-button es-button-secondary" disabled={!loaded} onClick={() => setExporting("pdf")}>
            Export PDF
          </button>
          <button type="button" className="es-button es-button-secondary" disabled={!loaded} onClick={() => setExporting("report")}>
            Export report
          </button>
          <button type="button" className="es-button es-button-secondary" disabled={!loaded} onClick={exportFile}>
            Export canvas file
          </button>
          <button type="button" className="es-button es-button-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
      {exporting === "image" && source && <ExportImageDialog source={source} onClose={() => setExporting(null)} />}
      {exporting === "pdf" && source && loaded && (
        <ExportPdfDialog source={source} formatLabel={FORMAT_LABELS[formatOf(loaded.doc)]} onClose={() => setExporting(null)} />
      )}
      {exporting === "report" && loaded && <ExportReportDialog doc={loaded.doc} input={loaded.input} onClose={() => setExporting(null)} />}
    </>,
    document.body,
  );
}

const MARK_ORDER: readonly CompareMark[] = ["added", "removed", "moved", "changed"];

function kindName(ref: StickyRef): string {
  return STICKY_STYLES[ref.kind]?.name ?? "Sticky";
}

function stickyWords(ref: StickyRef): string {
  return ref.text.trim() === "" ? `${kindName(ref)} with no text` : `${kindName(ref)}: ${ref.text}`;
}

function valueWords(value: string | boolean | undefined): string {
  if (typeof value === "boolean") return value ? "on" : "off";
  return value === undefined || value === "" ? "empty" : `“${value}”`;
}

function changeWords(entry: ChangedSticky): string {
  return entry.fields.map((field) => `${field} from ${valueWords(entry.before[field])} to ${valueWords(entry.after[field])}`).join(", ");
}

/** The entries of one list of a comparison, as words a screen reader reads in order. */
export function compareRows(diff: StickyDiff, mark: CompareMark): string[] {
  if (mark === "added") return diff.added.map(stickyWords);
  if (mark === "removed") return diff.removed.map(stickyWords);
  if (mark === "moved") {
    return diff.moved.map(
      (entry) => `${stickyWords(entry)}, from ${Math.round(entry.from.x)}, ${Math.round(entry.from.y)} to ${Math.round(entry.to.x)}, ${Math.round(entry.to.y)}`,
    );
  }
  return diff.changed.map((entry) => `${stickyWords(entry)}, ${changeWords(entry)}`);
}

type CompareDialogProps = {
  api: SnapshotApi;
  earlier: Snapshot;
  later: Snapshot;
  onClose: () => void;
};

/** Compares two snapshots: the later board with a mark on each change, and the changes as lists. */
export function CompareDialog({ api, earlier, later, onClose }: CompareDialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [boards, setBoards] = useState<[Loaded, Loaded] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useDialogFocus(box);
  useFocusInside(box);

  useEffect(() => {
    let live = true;
    Promise.all([loadOne(api, earlier), loadOne(api, later)]).then(
      (result) => {
        if (live) setBoards(result);
      },
      (failure: unknown) => {
        if (live) setError(snapshotError(failure, "open"));
      },
    );
    return () => {
      live = false;
    };
  }, [api, earlier, later]);

  const result = useMemo(() => {
    if (!boards) return null;
    const [before, after] = boards;
    const diff = diffStickies(before.input.stickies, after.input.stickies);
    const picture = compareSvg(before.input, after.input, diff, { measures: sceneMeasures() });
    return { diff, src: svgSource(picture.svg) };
  }, [boards]);

  const counts = result ? MARK_ORDER.map((mark) => result.diff[mark].length) : [];
  const total = counts.reduce((sum, count) => sum + count, 0);

  return createPortal(
    <>
      <div className="es-scrim" aria-hidden="true" />
      <div
        ref={box}
        className="es-dialog snapshot-dialog snapshot-compare-dialog"
        role="dialog"
        aria-modal="true"
        tabIndex={-1}
        aria-labelledby={titleId}
        onKeyDown={(event) => dialogKeys(event, box.current, onClose)}
      >
        <h2 id={titleId}>Compare snapshots</h2>
        <p className="snapshot-meta">
          From {earlier.name}, {times.format(new Date(earlier.createdAt))}, to {later.name}, {times.format(new Date(later.createdAt))}.
        </p>
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        {!result && !error && <p role="status">Comparing the snapshots</p>}
        {result && (
          <>
            <p role="status">
              {total === 0
                ? "No sticky changed."
                : MARK_ORDER.map((mark, index) => `${numbers.format(counts[index] ?? 0)} ${COMPARE_MARKS[mark].label.toLowerCase()}`).join(", ") + "."}{" "}
              {numbers.format(result.diff.unchanged)} stayed the same.
            </p>
            <ul className="snapshot-legend" aria-label="Marks on the picture">
              {MARK_ORDER.map((mark) => (
                <li key={mark}>
                  <svg width="28" height="16" aria-hidden="true">
                    <rect x="1" y="1" width="26" height="14" rx="3" fill="none" stroke={COMPARE_MARKS[mark].colour} strokeWidth="2" strokeDasharray={COMPARE_MARKS[mark].dash || undefined} />
                  </svg>
                  {COMPARE_MARKS[mark].letter}: {COMPARE_MARKS[mark].label}
                </li>
              ))}
            </ul>
            <div className="snapshot-picture" tabIndex={0} role="region" aria-label="Comparison picture">
              <img src={result.src} alt={`The board in ${later.name}, with a mark on each change since ${earlier.name}`} className="snapshot-picture-fit" />
            </div>
            {MARK_ORDER.map((mark) => {
              const rows = compareRows(result.diff, mark);
              return (
                <section key={mark} className="snapshot-changes" aria-labelledby={`${titleId}-${mark}`}>
                  <h3 id={`${titleId}-${mark}`}>
                    {COMPARE_MARKS[mark].label} ({numbers.format(rows.length)})
                  </h3>
                  {rows.length === 0 ? (
                    <p>None</p>
                  ) : (
                    <ul aria-labelledby={`${titleId}-${mark}`}>
                      {rows.map((row, index) => (
                        <li key={index}>{row}</li>
                      ))}
                    </ul>
                  )}
                </section>
              );
            })}
          </>
        )}
        <div className="es-dialog-actions">
          <button type="button" className="es-button es-button-primary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </>,
    document.body,
  );
}
