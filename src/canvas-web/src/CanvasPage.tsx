import {
  BoardObjectsFullError,
  DEFAULT_FRAME_HEIGHT,
  DEFAULT_FRAME_WIDTH,
  DEFAULT_LANE_HEIGHT,
  MAX_OBJECT_SIZE,
  addConnector,
  applyLayout,
  LAYOUT_LABELS,
  type LayoutAction,
  addFrame,
  addLane,
  arrangeBoard,
  connectorBetween,
  deleteConnector,
  deleteFrame,
  deleteLane,
  framesOf,
  updateFrame,
  updateLane,
  type Frame,
  type Lane,
  DEFAULT_STICKY_KIND,
  MAX_CANVAS_STICKIES,
  MAX_COORDINATE,
  MAX_STICKY_TEXT_LENGTH,
  FORMAT_KINDS,
  FORMAT_LABELS,
  buildFormatGuide,
  kindInFormat,
  hotspotsHeld,
  reactionsHidden,
  addSticky,
  deleteSticky,
  exceedsCanvasCap,
  getSticky,
  undoBatch,
  type AgentBatchInfo,
  setFormat,
  updateSticky,
  type Connector,
  type Sticky,
  type StickyKind,
  type StickyPatch,
  listConnectors,
  listItems,
  listStickies,
  type Item,
  ItemsFullError,
  addItem,
  addLineStickies,
  type ItemInput,
} from "@event-storming/board-model";
import { AuthorTag } from "./AuthorTag";
import { fullAuthorLine, isAgentAuthor, shownAuthor, type PillInput } from "@event-storming/board-model/image/badgeLook";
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
import type { DragPosition, Point } from "./dragHandler";
import type { AuthSession, BearerSource } from "./auth";
import { BoardMenu } from "./BoardMenu";
import { GuidePanel } from "./GuidePanel";
import type { ExportSource } from "./ExportImageDialog";
import { useBoardObjects } from "./boardObjectStore";
import { useItems } from "./itemStore";
import { createItemController } from "./itemTools";
import { ItemToolbar } from "./ItemToolbar";
import { StructurePanel } from "./StructurePanel";
import { CanvasName, useCanvasName } from "./CanvasName";
import { isTextField, isUndoKey, useDeleteUndo, type DeleteUndo, type UndoStepName } from "./deleteUndo";
import { HistoryPanel } from "./HistoryPanel";
import { IconButton } from "./IconButton";
import type { HistoryApi } from "./historyApi";
import type { SnapshotApi } from "./snapshotApi";
import { downloadFile, type BoardFilesApi } from "./boardFilesApi";
import { createBoardImages } from "./boardImages";
import { classifyPaste, listenForPaste, pasteContent, placeFiles, type BoardPasteTarget } from "./boardPaste";
import { PastePanel } from "./PastePanel";
import { SnapshotSection } from "./Snapshots";
import { ChatPanel } from "./ChatPanel";
import { createProximitySpace, type ProximityApi } from "./proximity";
import { createVoiceManager, onceVoiceHeard } from "./voice";
import { VoicePanel } from "./VoicePanel";
import type { ConversationApi } from "./conversationApi";
import { createConversationHub } from "./conversations";
import { createVoiceSwitch } from "./voiceSwitch";
import { createVoiceBoard, type VoiceBoard } from "./voiceBoard";
import { faceIn, facingOf, onPeopleOf, SILENT_SOURCE, speakingFromSpace } from "./speaking";
import { EmptyBoard } from "./EmptyBoard";
import { KindLegend } from "./KindLegend";
import { KindPicker } from "./KindPicker";
import { PainPointsPanel } from "./PainPointsPanel";
import { PivotalPanel } from "./PivotalPanel";
import { FormatSelect, useFormat } from "./FormatSelect";
import { PresenceList } from "./PresenceList";
import { useFullNames } from "./useFullNames";
import { NO_SELECTION, rangeBetween, toggled, withAll } from "./selection";
import { SelectionBar } from "./SelectionBar";
import { AgentBatchList } from "./AgentBatchList";
import { AgentNotice } from "./AgentNotice";
import { RestoredNotice } from "./RestoredNotice";
import { useAgentBatches } from "./agentBatches";
import { SharePanel } from "./SharePanel";
import { MicIndicator, type MicIndicatorProps } from "./MicIndicator";
import { VoiceCueRunner } from "./VoiceCueRunner";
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
import { createViewStore, Minimap, readMinimapShown, writeMinimapShown } from "./Minimap";
import { FindPanel } from "./FindPanel";
import type { SearchMatch } from "@event-storming/board-model";
import { TagButton } from "./TagEditor";
import { buildDecorations } from "./decorations";
import type { StickyDecoration } from "./stickyBadges";
import { createFollowSender } from "./followSender";
import { PinToggle } from "./PinToggle";
import { ReactionPicker, ReactionPills, reactionsText } from "./ReactionControls";
import { RephraseToggle } from "./RephraseToggle";
import { useTemplateSeed } from "./templateSeed";
import { OpenCount, ResolveButton } from "./ResolvePainPoints";
import { VoteButtons, VoteSummary, rankPainPoints } from "./VotePainPoints";
import { WalkthroughActions } from "./WalkthroughActions";
import { WorkshopPanel } from "./WorkshopPanel";
import type { FollowState, WorkshopSectionProps } from "./workshopSection";
import { WorkshopStrip } from "./WorkshopStrip";
import { useSelf, useWorkshop } from "./workshopStore";
import { Icon } from "./Icon";
import { createCursorFeed, holdMessage, type RemoteHold } from "./livePeers";
import { useLiveHolds } from "./useLiveHolds";

/** The factor of one press of "Zoom in". The "+" key in StickyScene matches it. */
const ZOOM_STEP = 1.25;

type CanvasPageProps = {
  canvasId: string;
  session: CanvasSession;
  /** The sharing API for this canvas. Absent in tests that do not need it. */
  shareApi?: ShareApi;
  /** The history API for this canvas. Without it the page shows no History button. */
  historyApi?: HistoryApi;
  /** The board snapshot routes (ADR-0210). */
  snapshotApi?: SnapshotApi;
  /** The board file and link routes (ADR-0252, ADR-0253). Without it the rail offers no Upload and a paste adds no file. */
  filesApi?: BoardFilesApi;
  /** Direct and group chat, and the board's groups (ADR-0216). Without it Chat shows nearby chat only. */
  conversationApi?: ConversationApi;
  /**
   * The ticket route of the proximity service and the person's token, for voice and chat (ADR-0213).
   * Without it the page shows no Voice or Chat button.
   */
  proximity?: { api: ProximityApi; accessToken: BearerSource };
  /** Saves tutorial progress between reloads. Without it, progress lives in memory only (0000026). */
  tutorialProgress?: TutorialProgressStore;
  /** The signed-in person, for the board user menu. Without it the menu offers the canvas file only. */
  account?: AuthSession;
  /** The team API, which tells the board menu whether to show Team (ADR-0171). */
  teamApi?: TeamApi;
  /** The board template a new canvas starts from, applied once to the empty board (ADR-0193). */
  template?: string;
};

const DENIAL_MESSAGES: Record<DenialReason, string> = {
  "canvas-limit":
    "You own the most canvases that one person may have. Open one of your canvases instead.",
  forbidden:
    "You do not have access to this canvas. Ask its owner to share it with you.",
  // A board guest opens only the boards shared with them (ADR-0231).
  guest:
    "As a board guest, you open only the canvases that people share with you. Ask a team Owner or Admin to make you a team member to create canvases.",
  "invalid-token":
    "Your sign-in has expired. Reload the page to sign in again.",
  "invalid-update":
    "The server refused a change from this page. Reload the page to continue.",
  origin: "The sync server does not accept this web address.",
  unknown: "The sync server refused the connection.",
};

// The connected label stays exactly "Connected". Browser tests wait for that text.
// The status line keeps these words, and the mark beside it changes shape, so colour is not the only cue.
/** The browser key that keeps the grid snap choice (ADR-0245). */
const SNAP_GRID_KEY = "es-snap-grid";

function readSnapGrid(): boolean {
  try {
    return window.localStorage.getItem(SNAP_GRID_KEY) === "1";
  } catch {
    return false;
  }
}

function writeSnapGrid(on: boolean): void {
  try {
    if (on) window.localStorage.setItem(SNAP_GRID_KEY, "1");
    else window.localStorage.removeItem(SNAP_GRID_KEY);
  } catch {
    // A browser that refuses storage keeps the choice for this page only.
  }
}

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

/** "1 sticky" or "3 stickies". */
function countLabel(count: number): string {
  return count === 1 ? "1 sticky" : `${count} stickies`;
}

/** "1 frame" or "3 frames". */
function frameCount(count: number): string {
  return count === 1 ? "1 frame" : `${count} frames`;
}

/** The live region text after a change of selection. */
function selectedMessage(count: number): string {
  return count === 0 ? "Selection cleared" : `${countLabel(count)} selected`;
}

/** The Undo button's words, which name the step it reverts (ADR-0189). */
function undoLabel(step: UndoStepName): string {
  return `Undo ${step}`;
}

/** The offset in canvas pixels of a duplicate from its original, one grid step down and to the right. */
const NEXT_STICKY_OFFSET = 24;

/** The canvas pixels of room that Show leaves around an agent batch (ADR-0195). */
const BATCH_FIT_PADDING = 48;

/** The add form's step across: a domain event and the tidy's gap (ADR-0200). */
const NEXT_COLUMN_STEP = 176;
/** The add form's step down: a domain event and the tidy's gap (ADR-0200). */
const NEXT_ROW_STEP = 116;

/**
 * Spreads new stickies over a dense grid of 5 columns (ADR-0200). A domain event fits its cell with a
 * small gap, and a wider kind covers the edge of the next cell, as on a real wall.
 */
function nextPosition(count: number): { x: number; y: number } {
  return {
    x: 40 + (count % 5) * NEXT_COLUMN_STEP,
    y: 40 + Math.floor(count / 5) * NEXT_ROW_STEP,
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

const noSubscribe = () => () => {};
const noConversationState = () => null;

export function CanvasPage({
  canvasId,
  session,
  shareApi,
  historyApi,
  snapshotApi,
  filesApi,
  conversationApi,
  proximity,
  tutorialProgress,
  account,
  teamApi,
  template,
}: CanvasPageProps) {
  // The list patches by id, so an edit to one sticky keeps every other object (ADR-0186).
  const stickies = useStickies(session.doc);
  // Lanes, frames, and connectors each keep their list until their own root changes (ADR-0190).
  const boardObjects = useBoardObjects(session.doc);
  const { lanes, frames, connectors } = boardObjects;
  // The items keep their objects until their own entries change (ADR-0240).
  const items = useItems(session.doc);
  const itemsRef = useRef(items);
  itemsRef.current = items;
  // The draw tools and item presses read the page through refs, so the controller lives as long as the document.
  const itemPage = useRef<{ canEdit(): boolean; step: DeleteUndo["itemStep"]; onSelectItems(): void }>({
    canEdit: () => false,
    step: () => undefined,
    onSelectItems: () => undefined,
  });
  const itemTools = useMemo(
    () =>
      createItemController({
        doc: session.doc,
        items: () => itemsRef.current,
        step: (name, ids, write) => itemPage.current.step(name, ids, write),
        canEdit: () => itemPage.current.canEdit(),
        onSelectItems: () => itemPage.current.onSelectItems(),
        loadSnapGrid: () => readSnapGrid(),
        saveSnapGrid: (on) => writeSnapGrid(on),
      }),
    [session.doc],
  );
  const itemState = useSyncExternalStore(itemTools.subscribe, itemTools.getState);
  // The stored images load once per board with the bearer token (ADR-0252).
  const boardImages = useMemo(() => (filesApi ? createBoardImages((fileId) => filesApi.read(fileId)) : undefined), [filesApi]);
  useEffect(() => () => boardImages?.dispose(), [boardImages]);
  const pasteRef = useRef<BoardPasteTarget | null>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const [pasteOpen, setPasteOpen] = useState(false);
  // A paste on the board places files, a link card, or stickies. A paste in a field stays there (ADR-0255).
  useEffect(
    () =>
      listenForPaste(
        () => pasteRef.current,
        () => {
          const active = document.activeElement;
          return active === null || active === document.body || (regionRef.current?.contains(active) ?? false);
        },
      ),
    [],
  );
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
  // The minimap reads the board area the view shows from its own store, so a pan renders only the minimap (ADR-0247).
  const viewArea = useMemo(() => createViewStore(), []);
  const [minimapShown, setMinimapShown] = useState(readMinimapShown);
  const boardContent = useMemo(() => ({ stickies, items, frames }), [stickies, items, frames]);
  // The Find panel and its tag filter (ADR-0249, ADR-0250).
  const [findOpen, setFindOpen] = useState(false);
  const [filterTag, setFilterTag] = useState<string | null>(null);
  const boardRevision = useMemo(() => ({ stickies, items, boardObjects }), [stickies, items, boardObjects]);
  useEffect(() => {
    viewArea.set(controls?.visibleArea?.() ?? null);
  }, [controls, viewArea]);
  const format = useFormat(session.doc);
  // The workshop state, and who this page is, as the server's self message tells it (ADR-0191).
  const self = useSelf(session);
  const workshop = useWorkshop(session.doc);
  // The stickies other people hold, and their cursors over the board (ADR-0209).
  const holds = useLiveHolds(session, self);
  const holdsRef = useRef(holds);
  holdsRef.current = holds;
  const cursorSource = useMemo(() => createCursorFeed(session), [session]);
  // The full names of the people on the board, which only the avatar tooltip shows (ADR-0239).
  const fullNames = useFullNames(session, self);
  // The stickies this page's running drag holds, which the others see as held.
  const [dragIds, setDragIds] = useState<string[] | null>(null);
  // The agents this page has seen keep their names after they leave, so their stickies stay named (ADR-0197).
  const agentNames = useRef(new Map<string, string>());
  const authorNames = useMemo(() => {
    for (const actor of presence) {
      if (actor.kind === "agent" && actor.name) agentNames.current.set(`agent:${actor.id}`, actor.name);
    }
    const names = new Map<string, string>(agentNames.current);
    for (const [subject, name] of workshop.people) names.set(subject, name);
    return names;
  }, [presence, workshop.people]);
  // While the facilitator holds hotspots back, only the owner's palette offers them.
  const held = hotspotsHeld(workshop.state) && self?.role !== "owner";
  const formatKinds = useMemo(
    () => (held ? FORMAT_KINDS[format].filter((option) => option !== "hotspot") : FORMAT_KINDS[format]),
    [format, held],
  );
  // The guide of the current format reads the board data, so its checks and hints follow every change (ADR-0207).
  const guide = useMemo(
    () =>
      buildFormatGuide(format, {
        stickies,
        connectors,
        frames,
        vote: workshop.state.vote?.state ?? null,
        guideDone: workshop.state.guideDone,
      }),
    [format, stickies, connectors, frames, workshop.state.vote, workshop.state.guideDone],
  );
  // A sticky this person adds records them as its author.
  const authorField = self ? { author: self.id } : {};
  const [showAuthors, setShowAuthors] = useState(true);
  const [reactionPickerFor, setReactionPickerFor] = useState<string | null>(null);
  const reactionButton = useRef<HTMLButtonElement>(null);
  const decorations = useMemo(
    () => buildDecorations(workshop, self),
    // The decorations read the vote, the ballots, the pins, the people, the reactions, and the hide rule,
    // never the step or timer (ADR-0206).
    [workshop.state.vote, workshop.state.hideReactions, workshop.ballots, workshop.pins, workshop.people, workshop.reactions, self],
  );
  // The workshop format can drop the chosen kind. The palette then offers its first kind.
  const paletteKind = formatKinds.includes(kind) ? kind : (formatKinds[0] ?? DEFAULT_STICKY_KIND);
  const textInput = useRef<HTMLInputElement>(null);
  const editButtons = useRef(new Map<string, HTMLButtonElement>());
  const deletes = useDeleteUndo(session.doc);
  const agentBatches = useAgentBatches(session.doc);
  const canvasName = useCanvasName(session.doc);
  // The board's own panel holds the add form and the sticky list, the text view of the board (ADR-0183).
  const [stickiesOpen, setStickiesOpen] = useState(false);
  const stickiesFocus = usePanelFocus(stickiesOpen, () => setStickiesOpen(false));
  const [tutorialOpen, setTutorialOpen] = useState(false);
  const [sideHost, setSideHost] = useState<HTMLElement | null>(null);
  const [dock, setDock] = useState<HTMLElement | null>(null);
  // The dock wraps to two rows on a narrow window, so the side column reads its height and stops above it.
  useEffect(() => {
    if (!dock || !sideHost || typeof ResizeObserver === "undefined") return;
    const place = () => {
      const offset = sideHost.offsetParent?.getBoundingClientRect().bottom ?? window.innerHeight;
      sideHost.style.setProperty("--dock-clearance", `${Math.max(0, offset - dock.getBoundingClientRect().top)}px`);
    };
    const observer = new ResizeObserver(place);
    observer.observe(dock);
    place();
    return () => observer.disconnect();
  }, [dock, sideHost]);
  // The top bar wraps on a narrow window too, so the side column starts below it and no panel slides under it (0000212).
  const [topBar, setTopBar] = useState<HTMLElement | null>(null);
  useEffect(() => {
    if (!topBar || !sideHost || typeof ResizeObserver === "undefined") return;
    const place = () => {
      const offset = sideHost.offsetParent?.getBoundingClientRect().top ?? 0;
      sideHost.style.setProperty("--top-clearance", `${Math.max(0, topBar.getBoundingClientRect().bottom - offset)}px`);
    };
    const observer = new ResizeObserver(place);
    observer.observe(topBar);
    window.addEventListener("resize", place);
    place();
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", place);
    };
  }, [topBar, sideHost]);
  // Set when a new sticky opens its edit form, so the form's Text field keeps focus over the panel heading.
  const focusEditText = useRef(false);
  // The sticky whose Edit button takes focus once an undo has rendered it (ADR-0056).
  const focusAfterUndo = useRef<string | null>(null);
  // The selected stickies, and the one whose text is open on the board with the text so far (ADR-0184, ADR-0189).
  const [selectedIds, setSelectedIds] = useState<ReadonlySet<string>>(NO_SELECTION);
  // The ref moves at once, so two selection changes in one event both count.
  const selectedRef = useRef(selectedIds);
  selectedRef.current = selectedIds;
  // The last checkbox row a click changed, where Shift with a click starts its range (ADR-0189).
  const rangeAnchor = useRef<string | null>(null);
  // A sticky this page has just added reads as "adding" to the others while its text is open (ADR-0209).
  const [inPlace, setInPlace] = useState<{ id: string; draft: string; adding?: boolean } | null>(null);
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

  // One space of the proximity service serves voice and chat (ADR-0213). In nearby voice it follows the
  // person's voice icon, and otherwise the centre of the view (ADR-0218).
  const voiceBoardRef = useRef<VoiceBoard | null>(null);
  const voicePosition = useCallback(() => voiceBoardRef.current?.position() ?? controlsRef.current?.viewCentre() ?? null, []);
  const proximitySpace = useMemo(
    () =>
      proximity
        ? createProximitySpace({
            api: proximity.api,
            accessToken: proximity.accessToken,
            position: voicePosition,
          })
        : null,
    [proximity],
  );
  useEffect(() => () => proximitySpace?.close(), [proximitySpace]);
  // The page joins the space once the canvas lets the person in, so the panels know whether the service answers.
  useEffect(() => {
    if (access.state === "granted") void proximitySpace?.connect();
  }, [proximitySpace, access.state]);

  // The voice manager asks for no microphone until the person presses Join voice.
  // The panel shows each person by the name of the presence list, as every other panel does.
  const voice = useMemo(
    () =>
      proximitySpace
        ? createVoiceManager(proximitySpace, (userId) => session.presence?.find((actor) => actor.kind === "human" && actor.id === userId)?.name)
        : null,
    [proximitySpace, session],
  );

  // Direct and group chat (ADR-0216). The stored list loads when Chat opens, and pushes keep it current.
  const selfRef = useRef(self);
  selfRef.current = self;
  const conversations = useMemo(
    () => (conversationApi ? createConversationHub(conversationApi, () => selfRef.current?.id ?? null) : null),
    [conversationApi],
  );
  useEffect(() => {
    if (!conversations) return;
    const stop = session.onConversation?.((push) => conversations.receive(push));
    // A reconnect may have missed pushes, so the list reads again.
    const stopStatus = session.onStatus((next) => {
      if (next === "connected") void conversations.refresh();
    });
    return () => {
      stop?.();
      stopStatus();
    };
  }, [conversations, session]);
  useEffect(() => () => conversations?.stop(), [conversations]);
  const conversationState = useSyncExternalStore(
    conversations?.subscribe ?? noSubscribe,
    conversations?.state ?? noConversationState,
  );
  // The name the board shows for a person, so every panel and sound agrees.
  const presenceName = useCallback(
    (userId: string) => session.presence?.find((actor) => actor.kind === "human" && actor.id === userId)?.name,
    [session],
  );
  // One voice at a time: nearby, or one conversation in its own side space (ADR-0216).
  const voiceSwitch = useMemo(
    () =>
      voice && conversationApi && proximity
        ? createVoiceSwitch({
            nearby: voice,
            ticketsFor: (id) => conversationApi.voice(id),
            accessToken: proximity.accessToken,
            nameOf: (userId) => session.presence?.find((actor) => actor.kind === "human" && actor.id === userId)?.name,
          })
        : null,
    [voice, conversationApi, proximity, session],
  );

  // Each person in nearby voice shows as an icon on the board, and the icon is their voice position (ADR-0218).
  const speaking = useMemo(() => (proximitySpace ? speakingFromSpace(proximitySpace) : SILENT_SOURCE), [proximitySpace]);
  const voiceBoard = useMemo(
    () =>
      voice
        ? createVoiceBoard({
            session,
            nearby: voice,
            speaking,
            announce: setLiveMessage,
            visibleArea: () => controlsRef.current?.visibleArea?.() ?? null,
            centreOn: (point) => controlsRef.current?.centreOnPoint(point),
            ...(proximitySpace
              ? {
                  facing: {
                    face: (degrees: number | null) => faceIn(proximitySpace.chat(), degrees),
                    facingOf: (userId: string) => facingOf(proximitySpace.chat(), userId),
                    subscribe: (listener: () => void) => onPeopleOf(proximitySpace, listener),
                  },
                }
              : {}),
          })
        : null,
    [voice, session, speaking, proximitySpace],
  );
  voiceBoardRef.current = voiceBoard;
  useEffect(() => () => voiceBoard?.destroy(), [voiceBoard]);

  // Hearing a second person completes the voice step. The page keeps the result, so leaving voice
  // never undoes the step. The tutorial only reads the state (ADR-0213).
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

  /** The hold of another person on a sticky, or undefined (ADR-0209). */
  function holdOf(id: string): RemoteHold | undefined {
    return holdsRef.current.size === 0 ? undefined : holdsRef.current.get(id.toLowerCase());
  }

  /** True when another person holds the sticky. The page then names them and changes nothing. */
  function refuseHeld(id: string): boolean {
    const hold = holdOf(id);
    if (!hold) return false;
    setLiveMessage(`${holdMessage(hold)}.`);
    return true;
  }

  /** Opens a sticky's text on the board with a draft, and selects it. */
  function openInPlace(id: string, draft: string, adding = false): void {
    const open = { id, draft, ...(adding ? { adding } : {}) };
    inPlaceRef.current = open;
    setInPlace(open);
    setSelection(new Set([id]));
  }

  /** Sets the selection. An empty one is always the same object, so the scene sees no change. */
  function setSelection(next: ReadonlySet<string>): void {
    const value = next.size === 0 ? NO_SELECTION : next;
    // Picking a sticky clears the item selection, so one Delete never takes both (ADR-0240).
    if (value.size > 0) itemTools.clearSelection();
    selectedRef.current = value;
    setSelectedIds(value);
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
    setSelection(id === null ? NO_SELECTION : new Set([id]));
  }

  /** Shift with a press: adds a sticky to the selection or takes it out (ADR-0189). */
  function toggleSelect(id: string): void {
    commitInPlace();
    setSelection(toggled(selectedRef.current, id));
  }

  /** A marquee or a range: adds the stickies to the selection and names the count (ADR-0189). */
  function addToSelection(ids: Iterable<string>): void {
    commitInPlace();
    const next = withAll(selectedRef.current, ids);
    setSelection(next);
    setLiveMessage(selectedMessage(next.size));
  }

  /** Ctrl+A or Cmd+A, and Select all: selects every sticky. */
  function selectAll(): void {
    commitInPlace();
    const next = new Set(stickies.map((sticky) => sticky.id));
    setSelection(next);
    setLiveMessage(selectedMessage(next.size));
  }

  /** Clears the selection, and writes any open text first. */
  function clearSelection(): void {
    commitInPlace();
    setSelection(NO_SELECTION);
  }

  /** The selected stickies that still exist, in list order. */
  function selectedStickies(): Sticky[] {
    const chosen = selectedRef.current;
    if (chosen.size === 0) return [];
    return stickies.filter((sticky) => chosen.has(sticky.id));
  }

  /** True when the id names a frame of the canvas, not a sticky (ADR-0190). */
  function isFrame(id: string): boolean {
    return framesOf(session.doc).has(id);
  }

  /** The frame moves of a drag: each frame that moved, with its new top-left corner. */
  function frameMoves(moves: readonly DragPosition[]): Array<{ id: string; x: number; y: number }> {
    return moves.flatMap(({ id, x, y }) => {
      const frame = framesOf(session.doc).get(id);
      if (!frame) return [];
      const current = { x: frame.get("x") as number, y: frame.get("y") as number };
      const target = { x: moveTarget(current.x, x), y: moveTarget(current.y, y) };
      return target.x === current.x && target.y === current.y ? [] : [{ id, ...target }];
    });
  }

  /** Moves every sticky and frame of a group drag by its own end position, as one undo step (ADR-0189, ADR-0190). */
  function moveGroup(moves: DragPosition[]): void {
    if (readOnly) return;
    // A sticky another person holds stays where it is (ADR-0209).
    moves = moves.filter(({ id }) => holdOf(id) === undefined);
    const frameChanges = frameMoves(moves);
    const changes = moves.flatMap(({ id, x, y }) => {
      const current = getSticky(session.doc, id);
      if (!current) return [];
      const target = { x: moveTarget(current.x, x), y: moveTarget(current.y, y) };
      return target.x === current.x && target.y === current.y ? [] : [{ id, target, current }];
    });
    if (changes.length === 0 && frameChanges.length === 0) return;
    deletes.step("move", [...changes.map(({ id }) => id), ...frameChanges.map(({ id }) => id)], () => {
      for (const { id, target, current } of changes) {
        updateSticky(session.doc, id, {
          ...(target.x === current.x ? {} : { x: target.x }),
          ...(target.y === current.y ? {} : { y: target.y }),
        });
      }
      for (const { id, x, y } of frameChanges) updateFrame(session.doc, id, { x, y });
    });
    setLiveMessage(frameChanges.length > 0 ? `Moved ${countLabel(changes.length)} and ${frameCount(frameChanges.length)}` : `Moved ${countLabel(changes.length)}`);
  }

  /** Deletes every selected sticky and frame as one undo step (ADR-0189, ADR-0190). One sticky keeps its own path. */
  function deleteGroup(): void {
    commitInPlace();
    const group = selectedStickies();
    const chosenFrames = [...selectedRef.current].filter(isFrame);
    if (readOnly || group.length + chosenFrames.length === 0) return;
    const held = group.find((sticky) => holdOf(sticky.id) !== undefined);
    if (held && refuseHeld(held.id)) return;
    const [only] = group;
    if (group.length === 1 && only && chosenFrames.length === 0) {
      deleteSelected(only.id);
      return;
    }
    deletes.step("delete", [...group.map(({ id }) => id), ...chosenFrames], () => {
      for (const { id } of group) deleteSticky(session.doc, id);
      for (const id of chosenFrames) deleteFrame(session.doc, id);
    });
    setSelection(NO_SELECTION);
    setLiveMessage(chosenFrames.length > 0 ? `Deleted ${countLabel(group.length)} and ${frameCount(chosenFrames.length)}` : `Deleted ${countLabel(group.length)}`);
    regionRef.current?.focus();
  }

  /** The two selected stickies in the order the person picked them, or null for any other selection. */
  function selectedPair(): [Sticky, Sticky] | null {
    const ids = [...selectedRef.current];
    if (ids.length !== 2) return null;
    const first = getSticky(session.doc, ids[0]!);
    const second = getSticky(session.doc, ids[1]!);
    return first && second ? [first, second] : null;
  }

  /** Lines up the selected stickies as one undo step (ADR-0246). */
  function arrangeGroup(group: readonly Sticky[], action: LayoutAction): void {
    const ids = group.map((sticky) => sticky.id);
    let moved = 0;
    deletes.step("arrange", ids, () => {
      moved = applyLayout(session.doc, ids, action).length;
    });
    setLiveMessage(moved > 0 ? `${LAYOUT_LABELS[action]}: moved ${moved} stickies` : "The stickies already sit that way");
  }

  /** Connects the first selected sticky to the second as one undo step (ADR-0190). */
  function connectPair(): void {
    const pair = selectedPair();
    if (readOnly || !pair) return;
    const [from, to] = pair;
    try {
      deletes.step("connect", [from.id, to.id], () => addConnector(session.doc, { from: from.id, to: to.id }));
      setLiveMessage(`Connected ${stickyLabel(from)} to ${stickyLabel(to)}`);
    } catch (error) {
      if (error instanceof BoardObjectsFullError) setLiveMessage(error.message);
      else throw error;
    }
  }

  /** Removes the connector between the two selected stickies, in either direction, as one undo step. */
  function disconnectPair(): void {
    const pair = selectedPair();
    if (readOnly || !pair) return;
    const [first, second] = pair;
    const joined = connectorBetween(session.doc, first.id, second.id);
    if (!joined) return;
    deletes.step("connect", [first.id, second.id], () => deleteConnector(session.doc, joined.id));
    setLiveMessage("Removed the connector. Ctrl+Z brings it back.");
  }

  /** The middle of the view, or a point near the origin before the scene starts. */
  function centrePoint(): Point {
    return controls?.viewCentre() ?? { x: 400, y: 300 };
  }

  /** The rail's Lane: a lane across the middle of the view, named by its place in the list (ADR-0190). */
  function addLaneAtCentre(): void {
    if (readOnly) return;
    const centre = centrePoint();
    try {
      const lane = addLane(session.doc, {
        name: `Lane ${lanes.length + 1}`,
        y: clampCoordinate(Math.round(centre.y - DEFAULT_LANE_HEIGHT / 2)),
      });
      setLiveMessage(`Added ${lane.name}. Rename it in the Structure panel.`);
    } catch (error) {
      if (error instanceof BoardObjectsFullError) setLiveMessage(error.message);
      else throw error;
    }
  }

  /** The rail's Frame: a frame centred on the view, named by its place in the list (ADR-0190). */
  function addFrameAtCentre(): void {
    if (readOnly) return;
    const centre = centrePoint();
    try {
      const frame = addFrame(session.doc, {
        name: `Frame ${frames.length + 1}`,
        x: clampCoordinate(Math.round(centre.x - DEFAULT_FRAME_WIDTH / 2)),
        y: clampCoordinate(Math.round(centre.y - DEFAULT_FRAME_HEIGHT / 2)),
      });
      setLiveMessage(`Added ${frame.name}. Drag its title to move it with its contents.`);
    } catch (error) {
      if (error instanceof BoardObjectsFullError) setLiveMessage(error.message);
      else throw error;
    }
  }

  /** Writes a lane's new top after a drag of its tab. */
  function moveLane(id: string, y: number): void {
    if (readOnly) return;
    updateLane(session.doc, id, { y: clampCoordinate(Math.round(y)) });
  }

  /** Writes a lane's new height after a drag of its handle. */
  function resizeLane(id: string, height: number): void {
    if (readOnly) return;
    updateLane(session.doc, id, { height: Math.min(MAX_OBJECT_SIZE, Math.round(height)) });
  }

  /** Writes a frame's new size after a drag of its handle. */
  function resizeFrame(id: string, size: { width: number; height: number }): void {
    if (readOnly) return;
    updateFrame(session.doc, id, {
      width: Math.min(MAX_OBJECT_SIZE, Math.round(size.width)),
      height: Math.min(MAX_OBJECT_SIZE, Math.round(size.height)),
    });
  }

  /** The Structure panel's Delete: one undo step for the lane or the frame. */
  function deleteStructure(kind: "lane" | "frame", id: string): void {
    if (readOnly) return;
    deletes.step("delete", [id], () => {
      if (kind === "lane") deleteLane(session.doc, id);
      else deleteFrame(session.doc, id);
    });
    setLiveMessage(`Deleted the ${kind}. Ctrl+Z brings it back.`);
  }

  /** Copies every selected sticky a grid step down and to the right, as one step. The copies take the selection. */
  function duplicateGroup(): void {
    commitInPlace();
    const group = selectedStickies();
    if (readOnly || group.length === 0 || exceedsCanvasCap(session.doc, group.length)) return;
    const copies: string[] = [];
    deletes.step("duplicate", group.map(({ id }) => id), () => {
      for (const sticky of group) {
        const copy = addSticky(session.doc, {
          ...authorField,
          text: sticky.text,
          kind: sticky.kind,
          ...(sticky.note === undefined ? {} : { note: sticky.note }),
          x: clampCoordinate(sticky.x + NEXT_STICKY_OFFSET),
          y: clampCoordinate(sticky.y + NEXT_STICKY_OFFSET),
        });
        copies.push(copy.id);
      }
    });
    setSelection(new Set(copies));
    setLiveMessage(`Duplicated ${countLabel(group.length)}`);
  }

  /** Gives every selected sticky one kind, as one undo step (ADR-0189). */
  function changeGroupKind(next: StickyKind): void {
    commitInPlace();
    const group = selectedStickies().filter((sticky) => sticky.kind !== next && holdOf(sticky.id) === undefined);
    if (readOnly || group.length === 0) return;
    deletes.step("kind change", group.map(({ id }) => id), () => {
      for (const { id } of group) updateSticky(session.doc, id, { kind: next });
    });
    setLiveMessage(`Changed ${countLabel(group.length)} to ${styleForKind(next).name}`);
  }

  /** Opens a sticky's text on the board: a double-click on it, or Enter with it selected. */
  function editInPlace(id: string): void {
    if (readOnly || inPlaceRef.current?.id === id || refuseHeld(id)) return;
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
      ...authorField,
      text: "",
      kind: current.kind,
      x: clampCoordinate(Math.round(position.x)),
      y: clampCoordinate(Math.round(position.y)),
    });
    openInPlace(next.id, "", true);
    revealSticky(next);
    setLiveMessage(`Added ${styleForKind(current.kind).name} ${direction === "below" ? "below" : `to the ${direction}`}.`);
  }

  /** The edit menu's Duplicate: a copy a grid step down and to the right, which takes the selection. */
  function duplicateSticky(id: string): void {
    commitInPlace();
    const sticky = getSticky(session.doc, id);
    if (!sticky || readOnly || exceedsCanvasCap(session.doc)) return;
    const copy = addSticky(session.doc, {
      ...authorField,
      text: sticky.text,
      kind: sticky.kind,
      ...(sticky.note === undefined ? {} : { note: sticky.note }),
      x: clampCoordinate(sticky.x + NEXT_STICKY_OFFSET),
      y: clampCoordinate(sticky.y + NEXT_STICKY_OFFSET),
    });
    setSelection(new Set([copy.id]));
    revealSticky(copy);
    setLiveMessage(`Duplicated ${stickyLabel(sticky)}`);
  }

  /** The edit menu's Delete. Undo delete and Ctrl+Z bring it back, as for the list (ADR-0056). */
  function deleteSelected(id: string): void {
    if (refuseHeld(id)) return;
    commitInPlace();
    const sticky = getSticky(session.doc, id);
    if (deletes.remove(id) && sticky) setLiveMessage(`Deleted ${stickyLabel(sticky)}`);
    setSelection(NO_SELECTION);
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
      ...authorField,
      text: "",
      kind: chosen,
      x: clampCoordinate(Math.round(centre.x - style.width / 2)),
      y: clampCoordinate(Math.round(centre.y - style.height / 2)),
    });
    if (controls) {
      openInPlace(sticky.id, "", true);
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
    const added = addSticky(session.doc, { ...authorField, text, kind: paletteKind, ...nextPosition(stickies.length) });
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
    if (refuseHeld(id)) return;
    const index = stickies.findIndex((sticky) => sticky.id === id);
    const sticky = stickies[index];
    const next = stickies[index + 1];
    if (deletes.remove(id) && sticky) setLiveMessage(`Deleted ${stickyLabel(sticky)}`);
    const nextButton = next ? editButtons.current.get(next.id) : undefined;
    (nextButton ?? textInput.current)?.focus();
  }

  /**
   * Reverts the latest step of this page and names it (ADR-0056, ADR-0189). A restored single sticky takes
   * focus. A group step selects the stickies it brought back or changed.
   */
  function handleUndo(): void {
    if (full) return;
    const step = deletes.undo();
    if (!step) return;
    if (step.items) {
      setLiveMessage(`Undid ${step.name}`);
      return;
    }
    if (step.name === "tidy up") {
      setLiveMessage("Undid tidy up");
      return;
    }
    const [first] = step.ids;
    if (step.name === "delete" && step.ids.length === 1 && first !== undefined) {
      const sticky = getSticky(session.doc, first);
      if (!sticky) return;
      setLiveMessage(`Restored ${stickyLabel(sticky)}`);
      focusAfterUndo.current = sticky.id;
      return;
    }
    const present = step.ids.filter((id) => getSticky(session.doc, id) !== undefined);
    if (step.name !== "duplicate") setSelection(new Set(present));
    setLiveMessage(`Undid ${step.name} of ${countLabel(step.ids.length)}`);
  }
  /** Tidy up places the board on the batch grid as one undo step (ADR-0197). */
  function tidyUp(): void {
    if (readOnly) return;
    let changed = 0;
    deletes.step("tidy up", [], () => {
      const counts = arrangeBoard(session.doc);
      changed = counts.moved + counts.lanes + counts.frames;
    });
    setLiveMessage(changed > 0 ? "Board tidied" : "Board already tidy");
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

  /** Writes the axes a move changes and returns the position the sticky ends up at. A frame moves as one undo step. */
  function handleMove(id: string, position: Point): Point {
    if (isFrame(id)) {
      const [move] = frameMoves([{ id, ...position }]);
      if (move) deletes.step("move", [id], () => updateFrame(session.doc, id, { x: move.x, y: move.y }));
      return move ?? position;
    }
    const current = getSticky(session.doc, id);
    if (!current) return position;
    if (refuseHeld(id)) return { x: current.x, y: current.y };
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
    toggleMove: (id) => {
      if (movingId !== id && refuseHeld(id)) return;
      setMovingId((current) => (current === id ? null : id));
    },
    moveKey: (sticky, event) => handleMoveKey(sticky, event),
    blurMove: (id) => setMovingId((current) => (current === id ? null : current)),
    edit: (id) => {
      if (!refuseHeld(id)) setEditingId(id);
    },
    remove: (id) => handleDelete(id),
    save: (id, patch) => handleSave(id, patch),
    cancel: (id) => closeEditForm(id),
    editButton: (id, button) => {
      if (button) editButtons.current.set(id, button);
      else editButtons.current.delete(id);
    },
    check: (id, range) => handleCheck(id, range),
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
      check: (id, range) => rowActionsRef.current?.check(id, range),
    }),
    [],
  );
  /** A row checkbox: a click adds its sticky or takes it out, and Shift with a click adds the range (ADR-0189). */
  function handleCheck(id: string, range: boolean): void {
    commitInPlace();
    if (range) {
      const order = stickies.map((sticky) => sticky.id);
      addToSelection(rangeBetween(order, rangeAnchor.current, id));
    } else {
      setSelection(toggled(selectedRef.current, id));
    }
    rangeAnchor.current = id;
  }

  /** Ctrl+A or Cmd+A on the sticky list selects every sticky, as on the Canvas view. */
  function handleListKeyDown(event: ReactKeyboardEvent<HTMLElement>): void {
    if (isTextField(event.target) || !(event.ctrlKey || event.metaKey) || event.altKey) return;
    if (event.key.toLowerCase() !== "a") return;
    event.preventDefault();
    selectAll();
  }

  const centreOnHotspot = useCallback((id: string) => controlsRef.current?.centreOnSticky(id), []);

  /** The name of an author subject: the people list first, then an agent's presence by its token id (ADR-0194). */
  function authorName(author: string | undefined): string | null {
    if (author === undefined) return null;
    const named = workshop.people.get(author);
    if (named !== undefined) return named;
    const tokenId = author.startsWith("agent:") ? author.slice("agent:".length) : null;
    return presence.find((actor) => actor.kind === "agent" && actor.id === tokenId)?.name ?? null;
  }

  /** Removes a whole agent batch as one undo step, so one Ctrl+Z brings it all back (ADR-0197). */
  function undoAgentBatch(info: AgentBatchInfo, label: string): void {
    const moved = (info.moved?.stickies ?? 0) + (info.moved?.lanes ?? 0) + (info.moved?.frames ?? 0);
    const added = info.stickies + info.lanes + info.frames + info.connectors;
    // Ctrl+Z after undoing a tidy reapplies the tidy, so the step takes that name.
    deletes.step(added === 0 && moved > 0 ? "tidy up" : "delete", info.stickyIds, () => {
      undoBatch(session.doc, info.batch);
    });
    // A batch that moved objects, such as an agent's tidy, also puts them back (ADR-0202).
    setLiveMessage(moved > 0 ? `Undid ${label}` : `Removed ${label}`);
  }

  /**
   * Fits the view to a batch's stickies with some padding (ADR-0195). The fit stops at 100%, so a small
   * batch shows at its normal size. A scene without the fit centres on the batch instead (ADR-0194).
   */
  function showBatch(batch: readonly Sticky[]): void {
    let left = Infinity;
    let top = Infinity;
    let right = -Infinity;
    let bottom = -Infinity;
    for (const sticky of batch) {
      const box = boundingBox(styleForKind(sticky.kind));
      left = Math.min(left, sticky.x);
      top = Math.min(top, sticky.y);
      right = Math.max(right, sticky.x + box.width);
      bottom = Math.max(bottom, sticky.y + box.height);
    }
    if (batch.length === 0) return;
    const controls = controlsRef.current;
    if (controls?.fitTo) {
      controls.fitTo({
        x: left - BATCH_FIT_PADDING,
        y: top - BATCH_FIT_PADDING,
        width: right - left + 2 * BATCH_FIT_PADDING,
        height: bottom - top + 2 * BATCH_FIT_PADDING,
      });
      return;
    }
    controls?.centreOnPoint({ x: (left + right) / 2, y: (top + bottom) / 2 });
  }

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
  useTemplateSeed(session.doc, template, !readOnly);
  pasteRef.current = {
        ...(filesApi ? { api: filesApi } : {}),
        canEdit: () => !readOnly,
        centre: () => centrePoint(),
        addItems: (inputs: readonly ItemInput[]) => {
          const ids: string[] = [];
          try {
            deletes.itemStep("add", ids, () => {
              for (const input of inputs) ids.push(addItem(session.doc, input).id);
            });
          } catch (error) {
            if (!(error instanceof ItemsFullError)) throw error;
            setLiveMessage("This board holds its most items.");
          }
          if (ids.length > 0) itemTools.select(ids);
        },
        addLines: (text: string, at: Point) => {
          const ids: string[] = [];
          try {
            deletes.itemStep("add", ids, () => {
              for (const item of addLineStickies(session.doc, text, at)) ids.push(item.id);
            });
          } catch (error) {
            if (!(error instanceof ItemsFullError)) throw error;
            setLiveMessage("This board holds its most items.");
            return 0;
          }
          if (ids.length > 0) itemTools.select(ids);
          return ids.length;
        },
        announce: setLiveMessage,
      };
  itemPage.current = {
    canEdit: () => !readOnly,
    step: deletes.itemStep,
    onSelectItems: () => {
      commitInPlace();
      setSelection(NO_SELECTION);
    },
  };
  // A viewer gets no draw tool and no item selection.
  useEffect(() => {
    if (!readOnly) return;
    itemTools.setTool("select");
    itemTools.clearSelection();
  }, [readOnly, itemTools]);
  // A selected connector that leaves, here or in another client, leaves the selection (ADR-0243).
  useEffect(() => {
    if (itemState.connector === null) return;
    const present = new Set(connectors.map((connector) => connector.id));
    itemTools.pruneConnector((id) => present.has(id));
  }, [connectors, itemState.connector, itemTools]);
  // A selected item that leaves, here or in another client, leaves the selection and closes its text.
  useEffect(() => {
    if (itemState.selected.size === 0 && itemState.editing === null) return;
    const present = new Set(items.map((item) => item.id));
    itemTools.prune((id) => present.has(id));
  }, [items, itemState, itemTools]);
  // A browser spec reads the items with ?hooks=1 (0000233). The page adds nothing without it.
  useEffect(() => {
    if (new URLSearchParams(window.location.search).get("hooks") !== "1") return;
    const hooks = window as unknown as { __boardItems?: () => Item[]; __boardConnectors?: () => Connector[]; __boardStickies?: () => Sticky[] };
    hooks.__boardItems = () => listItems(session.doc);
    hooks.__boardConnectors = () => listConnectors(session.doc);
    hooks.__boardStickies = () => listStickies(session.doc);
    return () => {
      delete hooks.__boardItems;
      delete hooks.__boardConnectors;
      delete hooks.__boardStickies;
    };
  }, [session.doc]);

  // What this page holds goes to the others: a drag, the open text, the edit form, or move mode (ADR-0209).
  const inPlaceId = inPlace?.id ?? null;
  const inPlaceAdding = inPlace?.adding === true;
  useEffect(() => {
    if (readOnly) {
      session.setEditing?.(null);
      return;
    }
    const held: string | null = inPlaceId ?? editingId ?? movingId;
    if (dragIds) session.setEditing?.({ ids: dragIds, mode: "drag" });
    else if (held === null) session.setEditing?.(null);
    else if (held === inPlaceId) session.setEditing?.({ ids: [held], mode: inPlaceAdding ? "add" : "edit" });
    else session.setEditing?.({ ids: [held], mode: held === editingId ? "edit" : "drag" });
  }, [session, readOnly, dragIds, inPlaceId, inPlaceAdding, editingId, movingId]);
  useEffect(() => () => session.setEditing?.(null), [session]);

  // A screen reader hears when the selected sticky is locked, and by whom, as the selection or the hold changes.
  // It runs before the check below, so a page that lets go says why instead.
  const announcedHold = useRef("");
  useEffect(() => {
    const only = selectedIds.size === 1 ? (selectedIds.values().next().value ?? null) : null;
    const hold = only === null ? undefined : holds.get(only.toLowerCase());
    const key = hold && only !== null ? `${only}:${hold.name}:${hold.mode}` : "";
    if (hold && key !== announcedHold.current) setLiveMessage(`${holdMessage(hold)}.`);
    announcedHold.current = key;
  }, [selectedIds, holds]);

  // Two people took one sticky at once: the earlier edit keeps it, and this page lets go (ADR-0209).
  useEffect(() => {
    if (holds.size === 0) return;
    const open = inPlaceRef.current;
    const lost = (id: string | null) => (id === null ? undefined : holds.get(id.toLowerCase()));
    const textHold = lost(open?.id ?? null);
    if (open && textHold) {
      inPlaceRef.current = null;
      setInPlace(null);
      setLiveMessage(`${textHold.name} started on this sticky first, so your text was not saved.`);
    }
    const formHold = lost(editingId);
    if (formHold) {
      setEditingId(null);
      setLiveMessage(`${formHold.name} started on this sticky first, so the edit form closed.`);
    }
    if (lost(movingId)) setMovingId(null);
  }, [holds, editingId, movingId]);


  // Follow-me (ADR-0191): every page but the narrator's follows the narrator's view until its person stops.
  const narrator = workshop.state.narrator;
  const isNarrator = narrator !== null && self?.id === narrator;
  const [followStopped, setFollowStopped] = useState(false);
  useEffect(() => setFollowStopped(false), [narrator]);
  const following = narrator !== null && !isNarrator && !followStopped;
  const narratorName =
    narrator === null || isNarrator
      ? null
      : (workshop.people.get(narrator) ?? presence.find((actor) => actor.id === narrator)?.name ?? "The facilitator");
  useEffect(() => {
    if (!following) return;
    return session.onFollowView?.((view) => controlsRef.current?.showView?.({ x: view.x, y: view.y }, view.scale));
  }, [following, session]);
  const followSender = useMemo(() => createFollowSender((view) => session.sendFollowView?.(view)), [session]);
  useEffect(() => {
    if (!isNarrator) return;
    const view = controls?.currentView?.();
    if (view) followSender.push(view);
    return () => followSender.stop();
  }, [isNarrator, controls, followSender]);
  const handleViewChange = useCallback(() => {
    const view = controlsRef.current?.currentView?.();
    if (view) followSender.push(view);
  }, [followSender]);
  const follow: FollowState = useMemo(
    () => ({ narratorName, following, stop: () => setFollowStopped(true), resume: () => setFollowStopped(false) }),
    [narratorName, following],
  );
  const sectionProps: WorkshopSectionProps = {
    doc: session.doc,
    data: workshop,
    self,
    stickies,
    readOnly,
    announce: setLiveMessage,
    follow,
    showAuthors,
    onShowAuthors: setShowAuthors,
  };
  const voteParts = { doc: session.doc, data: workshop, self, readOnly, announce: setLiveMessage };
  const painHeader = (
    <>
      <VoteSummary {...voteParts} />
      <OpenCount stickies={stickies} />
    </>
  );
  const painExtras = (sticky: Sticky) => (
    <>
      <VoteButtons {...voteParts} sticky={sticky} />
      <ResolveButton doc={session.doc} sticky={sticky} readOnly={readOnly} announce={setLiveMessage} />
    </>
  );
  const painOrder = (list: readonly Sticky[]) => rankPainPoints(list, workshop);

  // Ctrl+F or Cmd+F opens the Find panel in place of the browser's find, which cannot read the canvas (ADR-0249).
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (!(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== "f") return;
      event.preventDefault();
      setFindOpen(true);
      document.querySelector<HTMLInputElement>(".find-panel .find-field")?.focus();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  /** Moves the view to a search match and selects it, so the mark shows where it is. A lane keeps the view's x. */
  function showMatch(match: SearchMatch): void {
    const view = controlsRef.current;
    if (!view) return;
    const { box } = match;
    const centre = { x: box.width === 0 ? view.viewCentre().x : box.x + box.width / 2, y: box.y + box.height / 2 };
    view.centreOnPoint(centre);
    if (readOnly) return;
    if (match.kind === "sticky" || match.kind === "frame") setSelection(new Set([match.id]));
    else if (match.kind === "item") itemTools.select([match.id]);
    else if (match.kind === "connector") itemTools.selectConnector(match.id);
  }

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

  // A selected sticky that leaves, here or in another client, takes its place in the selection and any
  // open text with it. A viewer has no selection at all. The check reads each selected sticky alone.
  useEffect(() => {
    if (selectedIds.size > 0) {
      const kept = readOnly ? [] : [...selectedIds].filter((id) => getSticky(session.doc, id) !== undefined || isFrame(id));
      if (kept.length !== selectedIds.size) setSelection(new Set(kept));
    }
    const open = inPlaceRef.current;
    if (open && (readOnly || !stickies.some((sticky) => sticky.id === open.id))) {
      inPlaceRef.current = null;
      setInPlace(null);
    }
  }, [stickies, frames, selectedIds, readOnly, session.doc]);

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
        <header ref={setTopBar} className="board-top-bar board-float">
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
  const empty = stickies.length === 0 && items.length === 0;
  const selectedId = selectedIds.size === 1 ? (selectedIds.values().next().value ?? null) : null;
  const selected = readOnly || selectedId === null ? undefined : stickies.find((sticky) => sticky.id === selectedId);
  const selectedHold = selected ? holds.get(selected.id.toLowerCase()) : undefined;
  // The reaction picker belongs to one selected sticky, so a new selection starts with it closed (ADR-0206).
  const pickerOpen = reactionPickerFor !== null && reactionPickerFor === selected?.id;
  const setPickerOpen = (open: boolean) => setReactionPickerFor(open && selected ? selected.id : null);
  const reactionsShown = !reactionsHidden(workshop.state);
  /** The name a subject shows on a pill's hover: the person's own, the people list, or the agent's. */
  const reactorName = (subject: string): string =>
    subject === self?.id ? self.name : (authorName(subject) ?? "Someone");
  const group = readOnly || selectedIds.size < 2 ? [] : stickies.filter((sticky) => selectedIds.has(sticky.id));

  /** What Export image draws from: the board as it stands, the selection, and the view (ADR-0203). */
  function imageSource(): ExportSource {
    return {
      input: { name: canvasName, stickies, lanes, frames, connectors, authorNames, reactions: imageReactions(decorations) },
      selection: readOnly ? [] : stickies.filter((sticky) => selectedIds.has(sticky.id)).map((sticky) => sticky.id),
      view: controlsRef.current?.visibleArea?.() ?? null,
    };
  }

  /** The connector choice of the selection bar: only for two stickies, in the order the person picked them. */
  function connectionOf(chosen: readonly Sticky[]) {
    const ids = [...selectedIds];
    if (chosen.length !== 2 || ids.length !== 2) return undefined;
    const from = chosen.find((sticky) => sticky.id === ids[0]);
    const to = chosen.find((sticky) => sticky.id === ids[1]);
    if (!from || !to) return undefined;
    const joined = connectors.some(
      (connector) => (connector.from === from.id && connector.to === to.id) || (connector.from === to.id && connector.to === from.id),
    );
    return { state: joined ? ("joined" as const) : ("none" as const), from, to, onConnect: connectPair, onDisconnect: disconnectPair };
  }

  return (
    <SidePanelHost.Provider value={sideHost}>
      <main className="canvas-page board">
        <header ref={setTopBar} className="board-top-bar board-float">
          <BoardHome />
          <CanvasName doc={session.doc} readOnly={readOnly} />
          <FormatSelect
            id="canvas-format"
            value={format}
            disabled={readOnly}
            onChange={(next) => setFormat(session.doc, next)}
          />
          <WorkshopStrip doc={session.doc} data={workshop} self={self} follow={follow} announce={setLiveMessage} />
          <div className="board-spacer" />
          <PresenceList actors={presence} fullNameOf={(subject) => fullNames.get(subject)} />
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
          {voice && voiceBoard && proximitySpace && (
            <VoiceCueRunner voice={voice} switcher={voiceSwitch} space={proximitySpace} position={voiceBoard.position} nameOf={presenceName} announce={setLiveMessage} />
          )}
          {voice && voiceBoard && (
            <BoardMic board={voiceBoard} voice={voice} switcher={voiceSwitch} speaking={speaking} selfId={self?.id} announce={setLiveMessage} />
          )}
          {shareApi && granted && <SharePanel api={shareApi} canvasName={canvasName} canvasId={canvasId} onInvite={recordInvite} teamApi={teamApi} {...(conversationApi ? { groupsApi: conversationApi } : {})} me={self ? { id: self.id, name: self.name } : null} />}
          <IconButton icon="search" label="Find" className="board-find" aria-expanded={findOpen} onClick={() => setFindOpen(!findOpen)} />
          <BoardMenu
            doc={session.doc}
            canvasId={canvasId}
            readOnly={readOnly}
            session={account}
            teamApi={teamApi}
            imageSource={imageSource}
          />
        </header>
        {readOnly ? (
          // A viewer gets the kinds as a legend, with no tool to add one.
          <div className="tool-rail tool-rail-legend board-float">
            <KindLegend kinds={formatKinds} />
          </div>
        ) : (
          <ToolRail
            kinds={formatKinds}
            disabled={full}
            highlight={empty ? "domain-event" : undefined}
            onAdd={createAtCentre}
            structure={{ onLane: addLaneAtCentre, onFrame: addFrameAtCentre, onLabel: () => createAtCentre("label") }}
            drawTools={{
              active: itemState.tool,
              onPick: itemTools.setTool,
              snapGrid: { on: itemState.snapGrid, onToggle: () => itemTools.setSnapGrid(!itemState.snapGrid) },
              ...(filesApi ? { onUpload: () => uploadInput.current?.click() } : {}),
              onPaste: () => setPasteOpen(true),
            }}
          />
        )}
        <StickyScene
          stickies={stickies}
          onMove={readOnly ? undefined : handleMove}
          onMoveGroup={readOnly ? undefined : moveGroup}
          onViewReady={setControls}
          onScaleChange={scale.set}
          onCreateAt={readOnly || full ? undefined : (point, chosen) => createAt(point, chosen)}
          onDropFiles={
            readOnly || !filesApi
              ? undefined
              : (files, point) => {
                  const target = pasteRef.current;
                  if (target) void placeFiles(target, files, point);
                }
          }
          boardImages={boardImages}
          selectedIds={readOnly ? NO_SELECTION : selectedIds}
          editingId={inPlace?.id ?? null}
          onSelect={readOnly ? undefined : selectSticky}
          onToggleSelect={readOnly ? undefined : toggleSelect}
          onSelectArea={readOnly ? undefined : addToSelection}
          onSelectAll={readOnly ? undefined : selectAll}
          onEdit={readOnly ? undefined : editInPlace}
          onDelete={readOnly ? undefined : deleteGroup}
          regionRef={regionRef}
          lanes={lanes}
          frames={frames}
          connectors={connectors}
          onMoveLane={readOnly ? undefined : moveLane}
          onResizeLane={readOnly ? undefined : resizeLane}
          onResizeFrame={readOnly ? undefined : resizeFrame}
          decorations={decorations}
          showAuthors={showAuthors}
          authorNames={authorNames}
          onViewChange={() => {
            viewArea.set(controlsRef.current?.visibleArea?.() ?? null);
            if (isNarrator) handleViewChange();
          }}
          cursorSource={cursorSource}
          {...(voiceBoard ? { voice: voiceBoard } : {})}
          holds={holds}
          onPointer={(point) => session.setCursor?.(point)}
          onDragChange={readOnly ? undefined : setDragIds}
          onHeldPress={(id) => refuseHeld(id)}
          items={items}
          itemTools={readOnly ? undefined : itemTools}
          filterTag={filterTag}
          overlay={
            selected && (
              <StickyOverlay
                sticky={selected}
                formatKinds={formatKinds}
                outsideFormat={kindInFormat(selected.kind, format) ? undefined : FORMAT_LABELS[format]}
                draft={inPlace?.id === selected.id ? inPlace.draft : null}
                locked={selectedHold ? holdMessage(selectedHold) : undefined}
                onDraft={(draft) => {
                  const open = { ...(inPlaceRef.current?.id === selected.id ? inPlaceRef.current : {}), id: selected.id, draft };
                  inPlaceRef.current = open;
                  setInPlace(open);
                }}
                onDone={finishInPlace}
                onLeave={() => {
                  if (inPlaceRef.current?.id === selected.id) commitInPlace();
                }}
                onNext={nextInPlace}
                onKind={(next) => updateSticky(session.doc, selected.id, { kind: next })}
                onPivotal={(next) => {
                  updateSticky(session.doc, selected.id, { pivotal: next });
                  setLiveMessage(next ? `Marked ${stickyLabel(selected)} as pivotal` : `Cleared the pivotal mark of ${stickyLabel(selected)}`);
                }}
                onDuplicate={() => duplicateSticky(selected.id)}
                onDelete={() => deleteSelected(selected.id)}
                actions={
                  <>
                    <TagButton tags={selected.tags ?? []} onChange={(tags) => updateSticky(session.doc, selected.id, { tags })} />
                    <WalkthroughActions doc={session.doc} sticky={selected} announce={setLiveMessage} />
                    <PinToggle doc={session.doc} sticky={selected} self={self} data={workshop} announce={setLiveMessage} />
                    {reactionsShown && (
                      <ReactionPicker
                        doc={session.doc}
                        sticky={selected}
                        self={self}
                        open={pickerOpen}
                        onOpenChange={setPickerOpen}
                        announce={setLiveMessage}
                        buttonRef={reactionButton}
                      />
                    )}
                    <RephraseToggle doc={session.doc} sticky={selected} announce={setLiveMessage} />
                  </>
                }
                marks={
                  <>
                  <AuthorTag
                    sticky={selected}
                    name={showAuthors ? shownAuthor(selected.author, authorNames) : null}
                    decoration={decorations.get(selected.id)}
                  />
                  <ReactionPills
                    doc={session.doc}
                    sticky={selected}
                    self={self}
                    decoration={decorations.get(selected.id)}
                    named={showAuthors && shownAuthor(selected.author, authorNames) !== null}
                    nameOf={reactorName}
                    announce={setLiveMessage}
                    onMore={() => setPickerOpen(true)}
                  />
                  </>
                }
              />
            )
          }
        />
        {!readOnly && (
          <ItemToolbar
            controller={itemTools}
            items={items}
            connectors={connectors}
            {...(filesApi
              ? {
                  onDownload: (item: Item) => {
                    if (item.file) void downloadFile(filesApi, item.file, item.name ?? "file").catch(() => setLiveMessage("The file did not download. Try again."));
                  },
                }
              : {})}
          />
        )}
        {pasteOpen && pasteRef.current && (
          <PastePanel
            onClose={() => setPasteOpen(false)}
            onAdd={(text) => {
              const target = pasteRef.current;
              if (target) void pasteContent(target, classifyPaste([], text), target.centre());
            }}
          />
        )}
        {filesApi && !readOnly && (
          <input
            ref={uploadInput}
            type="file"
            multiple
            hidden
            aria-hidden="true"
            tabIndex={-1}
            data-testid="board-upload"
            onChange={(event) => {
              const files = Array.from(event.target.files ?? []);
              event.target.value = "";
              const target = pasteRef.current;
              if (target && files.length > 0) void placeFiles(target, files, target.centre());
            }}
          />
        )}
        {group.length > 1 && (
          <SelectionBar
            stickies={group}
            formatKinds={formatKinds}
            onKind={changeGroupKind}
            onDuplicate={duplicateGroup}
            onDelete={deleteGroup}
            connection={connectionOf(group)}
            {...(readOnly ? {} : { onArrange: (action: LayoutAction) => arrangeGroup(group, action) })}
            onClear={() => {
              clearSelection();
              regionRef.current?.focus();
            }}
          />
        )}
        <AgentNotice batches={agentBatches} nameOf={authorName} announce={setLiveMessage} />
        <RestoredNotice canvasId={canvasId} announce={setLiveMessage} />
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
        <nav ref={setDock} aria-label="Panels" className="panel-dock board-float">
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
                      <KindPicker id="sticky-kind" label="Sticky kind" value={paletteKind} kinds={formatKinds} onChange={setKind} />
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
                  {!readOnly && deletes.next !== null && (
                    <button type="button" className="undo-delete" onClick={handleUndo}>
                      {undoLabel(deletes.next)}
                    </button>
                  )}
                  {!readOnly && stickies.length > 0 && (
                    <label className="select-all">
                      <input
                        type="checkbox"
                        checked={selectedIds.size > 0 && selectedIds.size >= stickies.length}
                        ref={(box) => {
                          if (box) box.indeterminate = selectedIds.size > 0 && selectedIds.size < stickies.length;
                        }}
                        onChange={() => (selectedIds.size >= stickies.length ? clearSelection() : selectAll())}
                      />
                      Select all
                    </label>
                  )}
                  {stickies.length === 0 && <p className="stickies-empty">No stickies yet</p>}
                  {renderStickyList()}
                </section>
              </SidePanel>
            )}
          </div>
          <PainPointsPanel
            stickies={stickies}
            onSelect={centreOnHotspot}
            header={painHeader}
            itemExtras={painExtras}
            order={painOrder}
          />
          <PivotalPanel stickies={stickies} onSelect={centreOnHotspot} />
          <StructurePanel
            lanes={lanes}
            frames={frames}
            readOnly={readOnly}
            onRenameLane={(id, name) => updateLane(session.doc, id, { name })}
            onRenameFrame={(id, name) => updateFrame(session.doc, id, { name })}
            onGoToLane={(lane: Lane) => controls?.centreOnPoint({ x: controls.viewCentre().x, y: lane.y + lane.height / 2 })}
            onGoToFrame={(frame: Frame) => controls?.centreOnPoint({ x: frame.x + frame.width / 2, y: frame.y + frame.height / 2 })}
            onDeleteLane={(id) => deleteStructure("lane", id)}
            onDeleteFrame={(id) => deleteStructure("frame", id)}
            onTidyUp={tidyUp}
          />
          <GuidePanel
            doc={session.doc}
            guide={guide}
            readOnly={readOnly}
            facilitator={self?.role === "owner"}
            onFormat={(next) => setFormat(session.doc, next)}
            announce={setLiveMessage}
          />
          <WorkshopPanel {...sectionProps} />
          {historyApi && granted && (
            <HistoryPanel
              api={historyApi}
              nameOf={(subject) => workshop.people.get(subject)}
              onHistory={session.onHistory}
              onStatus={session.onStatus}
              onOpen={recordHistoryOpen}
              snapshots={
                snapshotApi && (
                  <SnapshotSection
                    api={snapshotApi}
                    canvasId={canvasId}
                    canSave={!readOnly}
                    onSnapshot={session.onSnapshot}
                    announce={setLiveMessage}
                  />
                )
              }
              agentBatches={
                <AgentBatchList
                  batches={agentBatches}
                  nameOf={authorName}
                  canEdit={!readOnly}
                  onShow={(info) => showBatch(info.stickyIds.flatMap((id) => getSticky(session.doc, id) ?? []))}
                  onUndo={undoAgentBatch}
                />
              }
            />
          )}
          {proximitySpace && granted && (
            <ChatPanel
              space={proximitySpace}
              position={voicePosition}
              nameOf={(userId) => workshop.people.get(userId) ?? session.presence?.find((actor) => actor.kind === "human" && actor.id === userId)?.name}
              onSend={recordChat}
              {...(conversations ? { hub: conversations } : {})}
              me={() => self?.id ?? null}
            />
          )}
          {voice && granted && (
            <VoicePanel
              manager={voice}
              {...(voiceSwitch ? { switcher: voiceSwitch } : {})}
              {...(voiceBoard ? { board: voiceBoard } : {})}
              conversations={(conversationState?.list ?? []).map(({ id, name, kind }) => ({ id, name: kind === "group" ? name : `${name} (direct)` }))}
            />
          )}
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
          minimapShown={minimapShown}
          onToggleMinimap={() => {
            writeMinimapShown(!minimapShown);
            setMinimapShown(!minimapShown);
          }}
        />
        {findOpen && (
          <FindPanel
            doc={session.doc}
            revision={boardRevision}
            onShow={showMatch}
            filterTag={filterTag}
            onFilter={setFilterTag}
            onClose={() => {
              setFindOpen(false);
              setFilterTag(null);
              regionRef.current?.focus();
            }}
          />
        )}
        {minimapShown && controls && (
          <Minimap content={boardContent} view={viewArea} onCentre={(point) => controls.centreOnPoint(point)} />
        )}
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
      <ul aria-label="Stickies" className="sticky-list" onKeyDown={handleListKeyDown}>
        {stickies.map((sticky) => (
          <StickyRow
            key={sticky.id}
            sticky={sticky}
            readOnly={readOnly}
            checked={selectedIds.has(sticky.id)}
            editing={editing?.id === sticky.id}
            moving={movingId === sticky.id}
            formatKinds={formatKinds}
            actions={rowActions}
            reactions={reactionsText(decorations.get(sticky.id)?.reactions)}
            author={authorText(sticky, showAuthors, authorNames)}
            held={heldText(holds, sticky.id)}
          />
        ))}
      </ul>
    );
  }
}

/**
 * The reactions a board image draws, from the page's decorations, which leave them out while they are
 * hidden. An image has no reader, so no pill keeps the person's own mark (ADR-0206).
 */
function imageReactions(decorations: ReadonlyMap<string, StickyDecoration>): Map<string, PillInput[]> {
  const out = new Map<string, PillInput[]>();
  for (const [id, decoration] of decorations) {
    if (decoration.reactions && decoration.reactions.length > 0) {
      out.set(id, decoration.reactions.map(({ reaction, emoji, count }) => ({ reaction, emoji, count })));
    }
  }
  return out;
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
  /** Adds the sticky to the selection or takes it out. With `range`, adds every row from the last one. */
  check(id: string, range: boolean): void;
};

type StickyRowProps = {
  sticky: Sticky;
  readOnly: boolean;
  /** Whether the sticky is in the selection, which its checkbox shows (ADR-0189). */
  checked: boolean;
  editing: boolean;
  moving: boolean;
  formatKinds: readonly StickyKind[];
  actions: RowActions;
  /** The sticky's reactions as text, so a viewer and a screen reader can read them (ADR-0206). */
  reactions?: string;
  /** The whole author line, such as "By Agent: Planner", which the sticky may clip (ADR-0215). */
  author?: string;
  /** The words for a sticky another person holds, so the list names them in text (ADR-0209). */
  held?: string;
};

/**
 * The whole author line of a sticky in the list, such as "By Agent: Planner", or undefined while names
 * hide. A sticky clips a long name, so the list keeps the full one for screen readers (ADR-0215).
 */
export function authorText(sticky: Sticky, showAuthors: boolean, names: ReadonlyMap<string, string>): string | undefined {
  if (!showAuthors) return undefined;
  const name = shownAuthor(sticky.author, names);
  return name === null ? undefined : `By ${fullAuthorLine(name, isAgentAuthor(sticky.author))}`;
}

/** The lock words of a sticky in the list, or undefined when nobody else holds it. */
function heldText(holds: ReadonlyMap<string, RemoteHold>, id: string): string | undefined {
  const hold = holds.size === 0 ? undefined : holds.get(id.toLowerCase());
  return hold ? holdMessage(hold) : undefined;
}

/**
 * One row of the Stickies list. It renders again only when its sticky or its own state changes, so a
 * remote edit of one sticky renders one row and not the whole list (ADR-0186).
 */
const StickyRow = memo(function StickyRow({ sticky, readOnly, checked, editing, moving, formatKinds, actions, reactions, author, held }: StickyRowProps) {
  const style = styleForKind(sticky.kind);
  const label = `${style.name}: ${sticky.text}`;
  const { id } = sticky;
  const heldId = `held-${id}`;
  const describedBy = held === undefined ? undefined : heldId;
  return (
    <li style={{ borderLeftColor: style.fill }}>
      {!readOnly && (
        <input
          type="checkbox"
          className="sticky-check"
          aria-label={`Select ${label}`}
          checked={checked}
          // A checkbox changes on a click, so the click event carries Shift (ADR-0189).
          onChange={(event) => actions.check(id, (event.nativeEvent as MouseEvent).shiftKey === true)}
        />
      )}
      <span className="sticky-label">
        <span className="sticky-kind">{style.name}:</span> {sticky.text}
      </span>
      {sticky.note && (
        <span className="sticky-note">Technology note: {sticky.note}</span>
      )}
      {author && <span className="sticky-author">{author}</span>}
      {reactions && <span className="sticky-reactions">{reactions}</span>}
      {!readOnly && (
        <>
          <IconButton
            icon="move"
            label={`Move ${label}`}
            aria-describedby={describedBy}
            aria-pressed={moving}
            onClick={() => actions.toggleMove(id)}
            onKeyDown={(event) => actions.moveKey(sticky, event)}
            onBlur={() => actions.blurMove(id)}
          />
          <IconButton
            icon="pencil"
            label={`Edit ${label}`}
            aria-describedby={describedBy}
            aria-expanded={editing}
            ref={(button) => actions.editButton(id, button)}
            onClick={() => actions.edit(id)}
          />
          <IconButton
            icon="bin"
            tone="danger"
            label={`Delete ${label}`}
            aria-describedby={describedBy}
            onClick={() => actions.remove(id)}
          />
        </>
      )}
      {held !== undefined && (
        <span id={heldId} className="sticky-held">
          <Icon name="lock" size={14} />
          {held}
        </span>
      )}
      {editing && !readOnly && (
        <StickyEditForm
          sticky={sticky}
          formatKinds={formatKinds}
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

/** The microphone indicator in the header, in the colour of the own voice icon on this screen (0000221). */
function BoardMic({ board, ...props }: { board: VoiceBoard } & Omit<MicIndicatorProps, "colour">) {
  const state = useSyncExternalStore(board.subscribe, board.state);
  return <MicIndicator {...props} colour={state.colour ?? state.chosen} />;
}
