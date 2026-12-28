import {
  DEFAULT_STICKY_KIND,
  MAX_CANVAS_STICKIES,
  MAX_COORDINATE,
  MAX_STICKY_TEXT_LENGTH,
  PHASE_KINDS,
  addSticky,
  exceedsCanvasCap,
  getSticky,
  setPhase,
  updateSticky,
  type Sticky,
  type StickyKind,
  type StickyPatch,
} from "@event-storming/board-model";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type FormEvent,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import type {
  CanvasAccess,
  CanvasSession,
  ConnectionStatus,
  DenialReason,
  PresenceActor,
} from "./session";
import type { Point } from "./dragHandler";
import type { AuthSession } from "./auth";
import { BoardMenu } from "./BoardMenu";
import { CanvasName, useCanvasName } from "./CanvasName";
import { isTextField, isUndoKey, useDeleteUndo } from "./deleteUndo";
import { HistoryPanel } from "./HistoryPanel";
import { IconButton } from "./IconButton";
import type { HistoryApi } from "./historyApi";
import type { ChatApi } from "./chatApi";
import { ChatPanel } from "./ChatPanel";
import { createVoiceManager, onceVoiceHeard } from "./voice";
import type { VoiceApi } from "./voiceApi";
import { VoicePanel } from "./VoicePanel";
import { EmptyBoard } from "./EmptyBoard";
import { KindLegend } from "./KindLegend";
import { KindPicker } from "./KindPicker";
import { PainPointsPanel } from "./PainPointsPanel";
import { PhaseSelect, usePhase } from "./PhaseSelect";
import { PresenceList } from "./PresenceList";
import { SharePanel } from "./SharePanel";
import type { ShareApi } from "./shareApi";
import { SidePanel, SidePanelHost } from "./SidePanel";
import { StickyEditForm } from "./StickyEditForm";
import { StickyOverlay, nextStickyPosition, type NextDirection } from "./StickyOverlay";
import { StickyScene, type SceneNavigation } from "./StickyScene";
import type { TeamApi } from "./teamApi";
import { ToolRail } from "./ToolRail";
import { usePanelFocus } from "./usePanelFocus";
import { useStickies } from "./stickyStore";
import { boundingBox, styleForKind } from "./stickyStyles";
import { TutorialPanel } from "./TutorialPanel";
import type { TutorialEvent } from "./tutorial";
import type { TutorialProgressStore } from "./tutorialProgress";
import { ZoomControls } from "./ZoomControls";

/** The factor of one press of "Zoom in". The "+" key in StickyScene matches it. */
const ZOOM_STEP = 1.25;

type CanvasPageProps = {
  canvasId: string;
  session: CanvasSession;
  /** The sharing API for this canvas. Absent in tests that do not need it. */
  shareApi?: ShareApi;
  /** The history API for this canvas. Without it the page shows no History button. */
  historyApi?: HistoryApi;
  /** The chat API for this canvas. Without it the page shows no Chat button. */
  chatApi?: ChatApi;
  /** The ICE client for this canvas. Without it the page shows no Voice button (0000025). */
  voiceApi?: VoiceApi;
  /** Saves tutorial progress between reloads. Without it, progress lives in memory only (0000026). */
  tutorialProgress?: TutorialProgressStore;
  /** The signed-in person, for the board user menu. Without it the menu offers the canvas file only. */
  account?: AuthSession;
  /** The team API, which tells the board menu whether to show Team (ADR-0171). */
  teamApi?: TeamApi;
};

const DENIAL_MESSAGES: Record<DenialReason, string> = {
  "canvas-limit":
    "You own the most canvases that one person may have. Open one of your canvases instead.",
  forbidden:
    "You do not have access to this canvas. Ask its owner to share it with you.",
  "invalid-token":
    "Your sign-in has expired. Reload the page to sign in again.",
  "invalid-update":
    "The server refused a change from this page. Reload the page to continue.",
  origin: "The sync server does not accept this web address.",
  unknown: "The sync server refused the connection.",
};

// The connected label stays exactly "Connected". Browser tests wait for that text.
// The status line keeps these words, and the mark beside it changes shape, so colour is not the only cue.
const STATUS_LABELS: Record<ConnectionStatus, string> = {
  connected: "Connected",
  reconnecting: "Reconnecting",
  offline: "Offline",
  stopped: "Not syncing",
};

function unsyncedLabel(count: number): string {
  return count === 1 ? "1 unsynced change" : `${count} unsynced changes`;
}

/** The canvas pixels that one arrow key moves a sticky in move mode. */
const MOVE_STEP = 10;

/** The canvas pixels that Shift with an arrow key moves a sticky in move mode. */
const MOVE_STEP_LARGE = 50;

/** Gives the canvas offset of an arrow key in move mode, or null for any other key. */
function moveKeyOffset(key: string, shift: boolean): Point | null {
  const step = shift ? MOVE_STEP_LARGE : MOVE_STEP;
  switch (key) {
    case "ArrowRight":
      return { x: step, y: 0 };
    case "ArrowLeft":
      return { x: -step, y: 0 };
    case "ArrowDown":
      return { x: 0, y: step };
    case "ArrowUp":
      return { x: 0, y: -step };
    default:
      return null;
  }
}

/** "{kind name}: {text}", as each list item reads. It never holds the technology note. */
function stickyLabel(sticky: Sticky): string {
  return `${styleForKind(sticky.kind).name}: ${sticky.text}`;
}

/** The live region text after a nudge. It never reads the technology note. */
function positionMessage(sticky: Sticky, position: Point): string {
  const { name } = styleForKind(sticky.kind);
  return `${name} ${sticky.text} at x ${Math.round(position.x)}, y ${Math.round(position.y)}`;
}

/** The offset in canvas pixels of a duplicate from its original, one grid step down and to the right. */
const NEXT_STICKY_OFFSET = 24;

/** Spreads new stickies over a grid of 5 columns. A cell fits any kind. */
function nextPosition(count: number): { x: number; y: number } {
  return {
    x: 40 + (count % 5) * 240,
    y: 40 + Math.floor(count / 5) * 200,
  };
}

/** Keeps a coordinate within MAX_COORDINATE either way. */
function clampCoordinate(value: number): number {
  return Math.min(MAX_COORDINATE, Math.max(-MAX_COORDINATE, value));
}

/**
 * The value one axis takes after a move (ADR-0083). An axis the move leaves alone keeps its value,
 * even past the range. A clamp that would go against the move keeps the value too.
 */
function moveTarget(current: number, proposed: number): number {
  if (proposed === current) return current;
  const target = clampCoordinate(proposed);
  return Math.sign(target - current) === Math.sign(proposed - current) ? target : current;
}

export function CanvasPage({
  canvasId,
  session,
  shareApi,
  historyApi,
  chatApi,
  voiceApi,
  tutorialProgress,
  account,
  teamApi,
}: CanvasPageProps) {
  // The list patches by id, so an edit to one sticky keeps every other object (ADR-0186).
  const stickies = useStickies(session.doc);
  const [status, setStatus] = useState<ConnectionStatus>(session.status);
  const [unsynced, setUnsynced] = useState(session.unsyncedChanges);
  const [access, setAccess] = useState<CanvasAccess>(session.access);
  const [presence, setPresence] = useState<PresenceActor[]>(session.presence ?? []);
  // Tutorial events stay in page memory and hold names only (ADR-0040).
  const [tutorialEvents, setTutorialEvents] = useState<readonly TutorialEvent[]>([]);
  const recordInvite = useCallback(() => setTutorialEvents((known) => [...known, "invite-sent"]), []);
  const recordHistoryOpen = useCallback(
    () => setTutorialEvents((known) => [...known, "history-opened"]),
    [],
  );
  const recordChat = useCallback(() => setTutorialEvents((known) => [...known, "chat-sent"]), []);
  const people = presence.filter((actor) => actor.kind === "human").length;
  const [text, setText] = useState("");
  const [kind, setKind] = useState<StickyKind>(DEFAULT_STICKY_KIND);
  const [editingId, setEditingId] = useState<string | null>(null);
  // One sticky at most holds move mode.
  const [movingId, setMovingId] = useState<string | null>(null);
  // The one polite live region of the page: keyboard moves and tutorial steps write to it.
  const [liveMessage, setLiveMessage] = useState("");
  const [controls, setControls] = useState<SceneNavigation | null>(null);
  const controlsRef = useRef(controls);
  controlsRef.current = controls;
  // The zoom readout subscribes to the scale itself, so a wheel zoom renders the readout and not the page.
  const scale = useMemo(() => createScaleStore(), []);
  const phase = usePhase(session.doc);
  const phaseKinds = PHASE_KINDS[phase];
  // The phase can drop the chosen kind. The palette then offers its first kind.
  const paletteKind = phaseKinds.includes(kind) ? kind : (phaseKinds[0] ?? DEFAULT_STICKY_KIND);
  const textInput = useRef<HTMLInputElement>(null);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());
  const deletes = useDeleteUndo(session.doc);
  const canvasName = useCanvasName(session.doc);
  // The board's own panel holds the add form and the sticky list, the text view of the board (ADR-0183).
  const [stickiesOpen, setStickiesOpen] = useState(false);
  const stickiesFocus = usePanelFocus(stickiesOpen, () => setStickiesOpen(false));
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [sideHost, setSideHost] = useState<HTMLElement | null>(null);
  // Set when a new sticky opens its edit form, so the form's Text field keeps focus over the panel heading.
  const focusEditText = useRef(false);
  // The sticky whose Edit button takes focus once an undo has rendered it (ADR-0056).
  const focusAfterUndo = useRef<string | null>(null);
  // The selected sticky on the board, and the one whose text is open on it with the text so far (ADR-0184).
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [inPlace, setInPlace] = useState<{ id: string; draft: string } | null>(null);
  // The ref moves at once, so a blur or a key in the same event sees the latest edit.
  const inPlaceRef = useRef(inPlace);
  const regionRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setStatus(session.status);
    return session.onStatus(setStatus);
  }, [session]);

  useEffect(() => {
    setUnsynced(session.unsyncedChanges);
    return session.onUnsyncedChanges(setUnsynced);
  }, [session]);

  useEffect(() => {
    setAccess(session.access);
    return session.onAccess(setAccess);
  }, [session]);

  // The voice manager opens no microphone until the person presses Join voice.
  const voice = useMemo(() => {
    const { onVoice, sendVoice } = session;
    if (!voiceApi || !onVoice || !sendVoice) return null;
    return createVoiceManager({
      transport: { onVoice, sendVoice, onStatus: (listener) => session.onStatus(listener) },
      iceServers: () => voiceApi.iceServers(),
      viewCentre: () => controlsRef.current?.viewCentre() ?? null,
    });
  }, [session, voiceApi]);

  // A nearby listener completes the voice step. The page keeps the result, so leaving voice
  // never undoes the step. The tutorial only reads the state (ADR-0043).
  const [voiceHeard, setVoiceHeard] = useState(false);
  useEffect(() => {
    if (!voice) return;
    return onceVoiceHeard(voice, () => setVoiceHeard(true));
  }, [voice]);

  useEffect(() => {
    setPresence(session.presence ?? []);
    return session.onPresence?.(setPresence);
  }, [session]);

  // The server refuses a sticky past the cap and ends the sync, so the page never adds one (ADR-0151).
  const full = exceedsCanvasCap(session.doc);

  /** Opens a sticky's text on the board with a draft, and selects it. */
  function openInPlace(id: string, draft: string): void {
    const open = { id, draft };
    inPlaceRef.current = open;
    setInPlace(open);
    setSelectedId(id);
  }

  /** Pans the least that brings a new sticky into the clear area, so a sticky added off screen shows (ADR-0186). */
  function revealSticky(sticky: Pick<Sticky, "x" | "y" | "kind">): void {
    const box = boundingBox(styleForKind(sticky.kind));
    controlsRef.current?.reveal({ x: sticky.x, y: sticky.y, width: box.width, height: box.height });
  }

  /** Writes the open text through Yjs when it changed, and closes it (ADR-0184). */
  function commitInPlace(): void {
    const open = inPlaceRef.current;
    if (!open) return;
    inPlaceRef.current = null;
    setInPlace(null);
    if (readOnly) return;
    const current = getSticky(session.doc, open.id);
    if (current && current.text !== open.draft) updateSticky(session.doc, open.id, { text: open.draft });
  }

  /** Selects a sticky on the board, or clears the selection. A different sticky writes the open text first. */
  function selectSticky(id: string | null): void {
    if (inPlaceRef.current && inPlaceRef.current.id !== id) commitInPlace();
    setSelectedId(id);
  }

  /** Opens a sticky's text on the board: a double-click on it, or Enter with it selected. */
  function editInPlace(id: string): void {
    if (readOnly || inPlaceRef.current?.id === id) return;
    commitInPlace();
    const sticky = getSticky(session.doc, id);
    if (sticky) openInPlace(id, sticky.text);
  }

  /** Escape: writes the text, closes it, and gives the Canvas view focus with the sticky still selected. */
  function finishInPlace(): void {
    commitInPlace();
    regionRef.current?.focus();
  }

  /** Tab, Shift+Tab, or Enter: writes the text and adds the next sticky of the same kind, open for its text. */
  function nextInPlace(direction: NextDirection): void {
    const open = inPlaceRef.current;
    if (!open) return;
    commitInPlace();
    const current = getSticky(session.doc, open.id);
    if (!current || readOnly || exceedsCanvasCap(session.doc)) {
      regionRef.current?.focus();
      return;
    }
    const position = nextStickyPosition(current, direction);
    const next = addSticky(session.doc, {
      text: "",
      kind: current.kind,
      x: clampCoordinate(Math.round(position.x)),
      y: clampCoordinate(Math.round(position.y)),
    });
    openInPlace(next.id, "");
    revealSticky(next);
    setLiveMessage(`Added ${styleForKind(current.kind).name} ${direction === "below" ? "below" : `to the ${direction}`}.`);
  }

  /** The edit menu's Duplicate: a copy a grid step down and to the right, which takes the selection. */
  function duplicateSticky(id: string): void {
    commitInPlace();
    const sticky = getSticky(session.doc, id);
    if (!sticky || readOnly || exceedsCanvasCap(session.doc)) return;
    const copy = addSticky(session.doc, {
      text: sticky.text,
      kind: sticky.kind,
      ...(sticky.note === undefined ? {} : { note: sticky.note }),
      x: clampCoordinate(sticky.x + NEXT_STICKY_OFFSET),
      y: clampCoordinate(sticky.y + NEXT_STICKY_OFFSET),
    });
    setSelectedId(copy.id);
    revealSticky(copy);
    setLiveMessage(`Duplicated ${stickyLabel(sticky)}`);
  }

  /** The edit menu's Delete. Undo delete and Ctrl+Z bring it back, as for the list (ADR-0056). */
  function deleteSelected(id: string): void {
    commitInPlace();
    const sticky = getSticky(session.doc, id);
    if (deletes.remove(id) && sticky) setLiveMessage(`Deleted ${stickyLabel(sticky)}`);
    setSelectedId(null);
    regionRef.current?.focus();
  }

  /**
   * Adds an empty sticky centred on a canvas point and opens its text on the board, so the person types
   * on it next (ADR-0184). Without the scene, its edit form opens in the Stickies panel instead
   * (ADR-0183). A viewer and a full canvas add nothing.
   */
  function createAt(centre: Point, chosen: StickyKind = paletteKind): void {
    if (readOnly || full) return;
    commitInPlace();
    const style = styleForKind(chosen);
    const sticky = addSticky(session.doc, {
      text: "",
      kind: chosen,
      x: clampCoordinate(Math.round(centre.x - style.width / 2)),
      y: clampCoordinate(Math.round(centre.y - style.height / 2)),
    });
    if (controls) {
      openInPlace(sticky.id, "");
      revealSticky(sticky);
      setLiveMessage(`Added ${style.name}. Type its text, then press Escape.`);
      return;
    }
    focusEditText.current = true;
    setEditingId(sticky.id);
    setStickiesOpen(true);
    setLiveMessage(`Added ${style.name}. Write its text in the edit form.`);
  }

  /** Adds a sticky in the middle of the view, for the rail buttons and the empty board. */
  function createAtCentre(chosen: StickyKind): void {
    const centre = controls?.viewCentre();
    if (centre) {
      createAt(centre, chosen);
      return;
    }
    // Without the scene, the grid of the add form places it.
    const style = styleForKind(chosen);
    const cell = nextPosition(stickies.length);
    createAt({ x: cell.x + style.width / 2, y: cell.y + style.height / 2 }, chosen);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    if (full) return;
    const added = addSticky(session.doc, { text, kind: paletteKind, ...nextPosition(stickies.length) });
    revealSticky(added);
    setText("");
  }

  function closeEditForm(id: string): void {
    setEditingId(null);
    editButtons.current.get(id)?.focus();
  }

  function handleSave(id: string, patch: StickyPatch): void {
    updateSticky(session.doc, id, patch);
    closeEditForm(id);
  }

  function handleDelete(id: string): void {
    const index = stickies.findIndex((sticky) => sticky.id === id);
    const sticky = stickies[index];
    const next = stickies[index + 1];
    if (deletes.remove(id) && sticky) setLiveMessage(`Deleted ${stickyLabel(sticky)}`);
    const nextButton = next ? editButtons.current.get(next.id) : undefined;
    (nextButton ?? textInput.current)?.focus();
  }

  /** Restores the latest delete of this page, names it, and focuses it (ADR-0056). */
  function handleUndo(): void {
    if (full) return;
    const id = deletes.undo();
    const sticky = id === null ? undefined : getSticky(session.doc, id);
    if (!sticky) return;
    setLiveMessage(`Restored ${stickyLabel(sticky)}`);
    focusAfterUndo.current = sticky.id;
  }
  const undoRef = useRef(handleUndo);
  undoRef.current = handleUndo;

  useEffect(() => {
    const id = focusAfterUndo.current;
    if (id === null) return;
    const button = editButtons.current.get(id);
    if (!button) return;
    focusAfterUndo.current = null;
    button.focus();
  }, [stickies]);

  /** Writes the axes a move changes and returns the position the sticky ends up at. */
  function handleMove(id: string, position: Point): Point {
    const current = getSticky(session.doc, id);
    if (!current) return position;
    // A drag or nudge stops at the edge of the range the view can centre (ADR-0080, ADR-0083).
    const target = { x: moveTarget(current.x, position.x), y: moveTarget(current.y, position.y) };
    updateSticky(session.doc, id, {
      ...(target.x === current.x ? {} : { x: target.x }),
      ...(target.y === current.y ? {} : { y: target.y }),
    });
    return target;
  }

  // The list rows take one stable set of actions, so a row renders again only when its own props change.
  const rowActionsRef = useRef<RowActions | null>(null);
  rowActionsRef.current = {
    toggleMove: (id) => setMovingId((current) => (current === id ? null : id)),
    moveKey: (sticky, event) => handleMoveKey(sticky, event),
    blurMove: (id) => setMovingId((current) => (current === id ? null : current)),
    edit: (id) => setEditingId(id),
    remove: (id) => handleDelete(id),
    save: (id, patch) => handleSave(id, patch),
    cancel: (id) => closeEditForm(id),
    editButton: (id, button) => {
      if (button) editButtons.current.set(id, button);
      else editButtons.current.delete(id);
    },
  };
  const rowActions = useMemo<RowActions>(
    () => ({
      toggleMove: (id) => rowActionsRef.current?.toggleMove(id),
      moveKey: (sticky, event) => rowActionsRef.current?.moveKey(sticky, event),
      blurMove: (id) => rowActionsRef.current?.blurMove(id),
      edit: (id) => rowActionsRef.current?.edit(id),
      remove: (id) => rowActionsRef.current?.remove(id),
      save: (id, patch) => rowActionsRef.current?.save(id, patch),
      cancel: (id) => rowActionsRef.current?.cancel(id),
      editButton: (id, button) => rowActionsRef.current?.editButton(id, button),
    }),
    [],
  );
  const centreOnHotspot = useCallback((id: string) => controlsRef.current?.centreOnSticky(id), []);

  /** Nudges the sticky in move mode, or ends move mode on Enter or Escape. */
  function handleMoveKey(sticky: Sticky, event: ReactKeyboardEvent<HTMLButtonElement>): void {
    if (movingId !== sticky.id) {
      return;
    }
    if (event.key === "Enter" || event.key === "Escape") {
      // Without preventDefault, Enter also clicks the button and starts move mode again.
      event.preventDefault();
      // Escape ends move mode only, so the Stickies panel around the button stays open.
      event.stopPropagation();
      setMovingId(null);
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }
    const offset = moveKeyOffset(event.key, event.shiftKey);
    if (!offset) {
      return;
    }
    event.preventDefault();
    const position = { x: sticky.x + offset.x, y: sticky.y + offset.y };
    // The same board-model write as the end of a drag.
    setLiveMessage(positionMessage(sticky, handleMove(sticky.id, position)));
  }

  // The form closes when its sticky goes, here or in another client.
  const editing = stickies.find((sticky) => sticky.id === editingId);

  // The open form hides Delete, so a sticky under edit can only leave through another client.
  // The page names it, and moves focus from the page body as a local delete does (ADR-0059).
  const shownStickies = useRef<readonly Sticky[]>([]);
  useEffect(() => {
    const before = shownStickies.current;
    shownStickies.current = stickies;
    if (editingId === null || stickies.some((sticky) => sticky.id === editingId)) return;
    setEditingId(null);
    const index = before.findIndex((sticky) => sticky.id === editingId);
    const gone = before[index];
    if (!gone) return;
    setLiveMessage(`Another person deleted ${stickyLabel(gone)}`);
    const active = document.activeElement;
    if (active !== null && active !== document.body) return;
    const next = before
      .slice(index + 1)
      .find((sticky) => editButtons.current.has(sticky.id));
    const nextButton = next ? editButtons.current.get(next.id) : undefined;
    (nextButton ?? textInput.current)?.focus();
  }, [stickies, editingId]);
  // Until the server answers, the page offers no edits. The server enforces the role anyway.
  // A stopped session has destroyed its doc, so an edit there could never sync (ADR-0068).
  const readOnly = access.state !== "granted" || access.readOnly || status === "stopped";

  // Ctrl+Z or Cmd+Z outside a text field undoes the latest delete. A field keeps its own undo.
  useEffect(() => {
    if (readOnly) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (!isUndoKey(event) || isTextField(event.target)) return;
      event.preventDefault();
      undoRef.current();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [readOnly]);

  // A selected sticky that leaves, here or in another client, takes the selection and any open text with it.
  // A viewer has no selection at all.
  useEffect(() => {
    if (selectedId !== null && (readOnly || !stickies.some((sticky) => sticky.id === selectedId))) {
      setSelectedId(null);
    }
    const open = inPlaceRef.current;
    if (open && (readOnly || !stickies.some((sticky) => sticky.id === open.id))) {
      inPlaceRef.current = null;
      setInPlace(null);
    }
  }, [stickies, selectedId, readOnly]);

  // A new sticky's edit form takes focus after the panel heading would, since this effect runs later.
  useEffect(() => {
    if (!focusEditText.current || editingId === null) return;
    const field = sideHost?.querySelector<HTMLInputElement>('.edit-sticky input[type="text"]');
    if (!field) return;
    focusEditText.current = false;
    field.focus();
  }, [stickiesOpen, editingId, stickies, sideHost]);

  if (access.state === "denied") {
    return (
      <main className="canvas-page board">
        <header className="board-top-bar board-float">
          <BoardHome />
          {/* The name lives in the canvas, which a refused person cannot read (ADR-0181). */}
          <h1>Canvas</h1>
          <div className="board-spacer" />
          <BoardMenu
            doc={session.doc}
            canvasId={canvasId}
            readOnly
            session={account}
            teamApi={teamApi}
            canvasFile={false}
          />
        </header>
        <p role="alert" className="access-message board-float">
          {DENIAL_MESSAGES[access.reason]}
        </p>
      </main>
    );
  }

  const granted = access.state === "granted";
  const empty = stickies.length === 0;
  const selected = readOnly ? undefined : stickies.find((sticky) => sticky.id === selectedId);

  return (
    <SidePanelHost.Provider value={sideHost}>
      <main className="canvas-page board">
        <header className="board-top-bar board-float">
          <BoardHome />
          <CanvasName doc={session.doc} readOnly={readOnly} />
          <PhaseSelect
            id="canvas-phase"
            value={phase}
            disabled={readOnly}
            onChange={(next) => setPhase(session.doc, next)}
          />
          <div className="board-spacer" />
          <PresenceList actors={presence} />
          <p role="status" className={`status status-${status}`}>
            <span className="status-mark" aria-hidden="true" />
            {STATUS_LABELS[status]}
          </p>
          <p
            className={unsynced > 0 ? "unsynced-count" : "unsynced-count visually-hidden"}
            data-testid="unsynced-count"
          >
            {unsyncedLabel(unsynced)}
          </p>
          {granted && access.readOnly && <p className="view-only-badge">View only</p>}
          {shareApi && granted && <SharePanel api={shareApi} canvasName={canvasName} onInvite={recordInvite} />}
          <BoardMenu
            doc={session.doc}
            canvasId={canvasId}
            readOnly={readOnly}
            session={account}
            teamApi={teamApi}
          />
        </header>
        {readOnly ? (
          // A viewer gets the kinds as a legend, with no tool to add one.
          <div className="tool-rail tool-rail-legend board-float">
            <KindLegend kinds={phaseKinds} />
          </div>
        ) : (
          <ToolRail
            kinds={phaseKinds}
            disabled={full}
            highlight={empty ? "domain-event" : undefined}
            onAdd={createAtCentre}
          />
        )}
        <StickyScene
          stickies={stickies}
          onMove={readOnly ? undefined : handleMove}
          onViewReady={setControls}
          onScaleChange={scale.set}
          onCreateAt={readOnly || full ? undefined : (point, chosen) => createAt(point, chosen)}
          selectedId={selected?.id ?? null}
          editingId={inPlace?.id ?? null}
          onSelect={readOnly ? undefined : selectSticky}
          onEdit={readOnly ? undefined : editInPlace}
          onDelete={readOnly ? undefined : deleteSelected}
          regionRef={regionRef}
          overlay={
            selected && (
              <StickyOverlay
                sticky={selected}
                phaseKinds={phaseKinds}
                draft={inPlace?.id === selected.id ? inPlace.draft : null}
                onDraft={(draft) => {
                  const open = { id: selected.id, draft };
                  inPlaceRef.current = open;
                  setInPlace(open);
                }}
                onDone={finishInPlace}
                onLeave={() => {
                  if (inPlaceRef.current?.id === selected.id) commitInPlace();
                }}
                onNext={nextInPlace}
                onKind={(next) => updateSticky(session.doc, selected.id, { kind: next })}
                onDuplicate={() => duplicateSticky(selected.id)}
                onDelete={() => deleteSelected(selected.id)}
              />
            )
          }
        />
        {empty && granted && (
          <EmptyBoard
            canEdit={!readOnly}
            onAddEvent={() => createAtCentre("domain-event")}
            onTutorial={() => setTutorialOpen(true)}
          />
        )}
        {!readOnly && full && (
          <p role="status" className="canvas-full-message board-notice board-float">
            This canvas is full. It holds {MAX_CANVAS_STICKIES.toLocaleString("en-GB")} stickies. Delete one to add another.
          </p>
        )}
        <nav aria-label="Panels" className="panel-dock board-float">
          <div className="stickies">
            <button
              ref={stickiesFocus.toggle}
              type="button"
              className="stickies-toggle"
              aria-expanded={stickiesOpen}
              onClick={() => setStickiesOpen((shown) => !shown)}
            >
              Stickies
            </button>
            {stickiesOpen && (
              <SidePanel onClose={stickiesFocus.dismiss}>
                <section
                  className="stickies-panel"
                  aria-labelledby="stickies-heading"
                  onKeyDown={stickiesFocus.handleKeyDown}
                >
                  <h2 id="stickies-heading" ref={stickiesFocus.heading} tabIndex={-1}>
                    Stickies
                  </h2>
                  {!readOnly && (
                    <form className="add-sticky" onSubmit={handleSubmit}>
                      <label htmlFor="sticky-kind">Sticky kind</label>
                      <KindPicker id="sticky-kind" label="Sticky kind" value={paletteKind} kinds={phaseKinds} onChange={setKind} />
                      <label htmlFor="sticky-text">Sticky text</label>
                      <input
                        id="sticky-text"
                        ref={textInput}
                        type="text"
                        value={text}
                        maxLength={MAX_STICKY_TEXT_LENGTH}
                        onChange={(event) => setText(event.target.value)}
                      />
                      <button type="submit">Add sticky</button>
                    </form>
                  )}
                  {!readOnly && deletes.canUndo && (
                    <button type="button" className="undo-delete" onClick={handleUndo}>
                      Undo delete
                    </button>
                  )}
                  {stickies.length === 0 && <p className="stickies-empty">No stickies yet</p>}
                  {renderStickyList()}
                </section>
              </SidePanel>
            )}
          </div>
          <PainPointsPanel stickies={stickies} onSelect={centreOnHotspot} />
          {historyApi && granted && (
            <HistoryPanel api={historyApi} onHistory={session.onHistory} onStatus={session.onStatus} onOpen={recordHistoryOpen} />
          )}
          {chatApi && granted && (
            <ChatPanel api={chatApi} onChat={session.onChat} onStatus={session.onStatus} viewCentre={() => controls?.viewCentre() ?? null} onSend={recordChat} />
          )}
          {voice && granted && <VoicePanel manager={voice} />}
          <TutorialPanel
            doc={session.doc}
            readOnly={readOnly}
            progress={tutorialProgress}
            announce={setLiveMessage}
            people={people}
            events={tutorialEvents}
            heard={voiceHeard}
            open={tutorialOpen}
            onOpenChange={setTutorialOpen}
          />
        </nav>
        <LiveZoomControls
          scale={scale}
          ready={controls !== null}
          onZoomIn={() => controls?.zoomBy(ZOOM_STEP)}
          onZoomOut={() => controls?.zoomBy(1 / ZOOM_STEP)}
          onReset={() => controls?.reset()}
          onFit={() => controls?.fit()}
        />
        <div className="side-panels" ref={setSideHost} />
        {/* A polite live region with no status role, so the connection status stays the only one. */}
        <div aria-live="polite" className="visually-hidden">
          {liveMessage}
        </div>
      </main>
    </SidePanelHost.Provider>
  );

  function renderStickyList() {
    return (
      <ul aria-label="Stickies" className="sticky-list">
        {stickies.map((sticky) => (
          <StickyRow
            key={sticky.id}
            sticky={sticky}
            readOnly={readOnly}
            editing={editing?.id === sticky.id}
            moving={movingId === sticky.id}
            phaseKinds={phaseKinds}
            actions={rowActions}
          />
        ))}
      </ul>
    );
  }
}

/** The actions of a list row. The page keeps one set for every row, so the rows can skip renders. */
type RowActions = {
  toggleMove(id: string): void;
  moveKey(sticky: Sticky, event: ReactKeyboardEvent<HTMLButtonElement>): void;
  blurMove(id: string): void;
  edit(id: string): void;
  remove(id: string): void;
  save(id: string, patch: StickyPatch): void;
  cancel(id: string): void;
  editButton(id: string, button: HTMLButtonElement | null): void;
};

type StickyRowProps = {
  sticky: Sticky;
  readOnly: boolean;
  editing: boolean;
  moving: boolean;
  phaseKinds: readonly StickyKind[];
  actions: RowActions;
};

/**
 * One row of the Stickies list. It renders again only when its sticky or its own state changes, so a
 * remote edit of one sticky renders one row and not the whole list (ADR-0186).
 */
const StickyRow = memo(function StickyRow({ sticky, readOnly, editing, moving, phaseKinds, actions }: StickyRowProps) {
  const style = styleForKind(sticky.kind);
  const label = `${style.name}: ${sticky.text}`;
  const { id } = sticky;
  return (
    <li style={{ borderLeftColor: style.fill }}>
      <span className="sticky-label">
        <span className="sticky-kind">{style.name}:</span> {sticky.text}
      </span>
      {sticky.note && (
        <span className="sticky-note">Technology note: {sticky.note}</span>
      )}
      {!readOnly && (
        <>
          <IconButton
            icon="move"
            label={`Move ${label}`}
            aria-pressed={moving}
            onClick={() => actions.toggleMove(id)}
            onKeyDown={(event) => actions.moveKey(sticky, event)}
            onBlur={() => actions.blurMove(id)}
          />
          <IconButton
            icon="pencil"
            label={`Edit ${label}`}
            aria-expanded={editing}
            ref={(button) => actions.editButton(id, button)}
            onClick={() => actions.edit(id)}
          />
          <IconButton
            icon="bin"
            tone="danger"
            label={`Delete ${label}`}
            onClick={() => actions.remove(id)}
          />
        </>
      )}
      {editing && !readOnly && (
        <StickyEditForm
          sticky={sticky}
          phaseKinds={phaseKinds}
          onSave={(patch) => actions.save(id, patch)}
          onCancel={() => actions.cancel(id)}
        />
      )}
    </li>
  );
});

/** Holds the scale for the zoom readout outside React state, so a zoom renders only the readout. */
type ScaleStore = {
  get(): number;
  set(scale: number): void;
  subscribe(listener: () => void): () => void;
};

function createScaleStore(): ScaleStore {
  let scale = 1;
  const listeners = new Set<() => void>();
  return {
    get: () => scale,
    set(next) {
      if (next === scale) return;
      scale = next;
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

type LiveZoomControlsProps = Omit<Parameters<typeof ZoomControls>[0], "scale"> & { scale: ScaleStore };

/** The zoom control, subscribed to the scale store, so only it renders on a zoom (ADR-0186). */
function LiveZoomControls({ scale, ...rest }: LiveZoomControlsProps) {
  const value = useSyncExternalStore(scale.subscribe, scale.get);
  return <ZoomControls scale={value} {...rest} />;
}

/** The app mark in the top bar, which leads back to the canvas list (ADR-0181). */
function BoardHome() {
  return (
    <a className="board-home" href="/" aria-label="All canvases">
      <svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true" focusable="false">
        <rect x="2" y="2" width="7" height="7" fill="#ff9f1c" />
        <rect x="11" y="2" width="7" height="7" fill="#4fa3f7" />
        <rect x="2" y="11" width="7" height="7" fill="#c9a7eb" />
        <rect x="11" y="11" width="7" height="7" fill="#ff3d9a" />
      </svg>
    </a>
  );
}
