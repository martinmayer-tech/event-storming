import { randomUUID } from "node:crypto";
import type { IncomingMessage, ServerResponse } from "node:http";
import * as Y from "yjs";
import {
  BatchInputError,
  BoardObjectsFullError,
  applyStickyBatch,
  addPivotalEvent,
  arrangeBoard,
  parsePivotalInput,
  PivotalPlaceError,
  parseStickyBatch,
  type StickyBatch,
  CANVAS_ROOT,
  CONNECTORS_ROOT,
  FRAMES_ROOT,
  ITEMS_ROOT,
  ItemsFullError,
  LANES_ROOT,
  MOVES_ROOT,
  addConnector,
  addFrame,
  addItem,
  addLane,
  deleteConnector,
  deleteFrame,
  deleteItems,
  deleteLane,
  listConnectors,
  listFrames,
  getItem,
  listItems,
  listLanes,
  parseConnectorInput,
  parseConnectorPatch,
  updateConnector,
  applyLayout,
  isLayoutAction,
  layoutMinimum,
  LAYOUT_ACTIONS,
  MAX_LAYOUT_BOXES,
  type LayoutAction,
  parseFrameInput,
  parseFramePatch,
  parseItemInput,
  parseItemPatch,
  searchBoard,
  listTags,
  MAX_SEARCH_QUERY,
  MAX_SEARCH_LIMIT,
  parseLaneInput,
  parseLanePatch,
  updateFrame,
  updateItem,
  updateLane,
  CanvasFullError,
  CanvasJsonError,
  STICKIES_ROOT,
  StickyInputError,
  addSticky,
  deleteSticky,
  exportCanvas,
  importCanvas,
  isChatPoint,
  isFormat,
  isStickyKind,
  listStickies,
  nameOf,
  normaliseCanvasName,
  parseCanvasJson,
  parseStickyInput,
  WORKSHOP_ROOTS,
  readWorkshop,
  reactionCounts,
  reactionsHidden,
  tallyVotes,
  buildBoardReport,
  reportCsv,
  reportMarkdown,
  voterCount,
  workshopProgress,
  parseStickyPatch,
  formatOf,
  serialiseCanvas,
  setCanvasName,
  setPersonName,
  setFormat,
  updateSticky,
  boardImageInputOf,
  diffStickies,
  loadSnapshot,
  MAX_SNAPSHOT_BYTES,
  normaliseSnapshotName,
  stepName,
  type ChatPoint,
  type Format,
  type Sticky,
  type StickyKind,
  MAX_FILE_BYTES,
  MAX_PASTE_LINES,
  addLineStickies,
  isItemColour,
  isWebAddress,
  type ItemColour,
} from "@event-storming/board-model";
import { ImageAreaError, type BoardImageInput } from "@event-storming/board-model/image";
import type { AccessStore, Role } from "./access";
import {
  ApiError,
  UUID_PATTERN,
  bearerToken,
  MAX_STICKY_BODY_BYTES,
  readJsonBody,
  type Caller,
  type CallerResolver,
} from "./api";
import { InvalidTokenError } from "./auth";
import { parseImageQuery, renderServerImage, type ServerImageRequest } from "./boardImage";
import { ChatFault, type ChatInput, type ProximityChat } from "./proximityChat";
import { ProximityFault, spaceOf, type ProximityClient, type ProximityTicket } from "./proximity";
import type { CallLimiter, RateLimiter } from "./rateLimit";
import {
  MAX_PROGRESS_BODY_BYTES,
  isProgressRecord,
  type ProgressRecord,
  type TutorialProgressStore,
} from "./tutorialProgress";
import type { HistoryStore } from "./history";
import { snapshotOf, type SnapshotMeta, type SnapshotStore, type StoredSnapshot } from "./snapshots";
import type { Logger, RequestHandler } from "./index";
import { callerName, type PresenceEntry } from "./presence";
import { peopleName } from "./workshopRelay";
import type { UpdateCheck } from "./updateCheck";
import { refuseUpload } from "./uploadDrain";
import type { BoardFileMeta, BoardFileStore, FileKind, NewBoardFile } from "./boardFiles";
import { UnsupportedImage, checkImage, cleanFileName, contentDisposition } from "./fileTypes";
import { LinkFetchError, fetchLinkPreview, type LinkPreview } from "./linkFetch";

/**
 * The sticky, export, and import routes under `/api/v1` (REQ-002, ADR-0021). Each route reads or
 * writes the live canvas through a Hocuspocus direct connection. Each write runs the update
 * check (ADR-0020) on its change before the live document applies it.
 *
 * The format routes read and write the `canvas` root (ADR-0024, ADR-0198). The phase routes are deprecated aliases. `GET /stickies` takes an optional
 * `kind` filter, and the sticky bodies carry the optional technology note.
 *
 * The presence and history routes (REQ-004, ADR-0023) read the presence registry and the
 * history store. They never open the canvas document.
 */

/** An import body holds at most 5 MiB (ADR-0021). */
export const MAX_IMPORT_BODY_BYTES = 5 * 1024 * 1024;

const CANVAS_ID_PATTERN = /^[a-z0-9-]{1,64}$/;
/**
 * Routes that refuse an agent with 403 `forbidden`. Agents hold no audio device and never join voice
 * (ADR-0036), and they follow no tutorial (ADR-0045).
 */
const PERSON_ONLY_OPERATIONS: ReadonlySet<string> = new Set([
  "getProximityTicket",
  "getTutorialProgress",
  "putTutorialProgress",
  "getSnapshotState",
]);
/**
 * Routes that refuse a person with 403 `forbidden`. People send chat from the page, through the
 * proximity service, which takes posts from agents only (ADR-0213).
 */
const AGENT_ONLY_OPERATIONS: ReadonlySet<string> = new Set(["sendChat"]);
const STICKIES = "/api/v1/canvases/{canvasId}/stickies";
const STICKY = "/api/v1/canvases/{canvasId}/stickies/{stickyId}";
const STICKY_BATCHES = "/api/v1/canvases/{canvasId}/sticky-batches";
const ARRANGE = "/api/v1/canvases/{canvasId}/arrange";
/** Align, distribute, or tidy a set of stickies and items in one write (ADR-0246). */
const LAYOUT = "/api/v1/canvases/{canvasId}/layout";
const PIVOTAL_EVENTS = "/api/v1/canvases/{canvasId}/pivotal-events";
const EXPORT = "/api/v1/canvases/{canvasId}/export";
const IMAGE = "/api/v1/canvases/{canvasId}/image";
const REPORT = "/api/v1/canvases/{canvasId}/report";
const IMPORT = "/api/v1/canvases/{canvasId}/import";
const PRESENCE = "/api/v1/canvases/{canvasId}/presence";
const HISTORY = "/api/v1/canvases/{canvasId}/history";
const FORMAT = "/api/v1/canvases/{canvasId}/format";
/** The deprecated alias of FORMAT (ADR-0198). Connected agents still call it. */
const PHASE = "/api/v1/canvases/{canvasId}/phase";
const NAME = "/api/v1/canvases/{canvasId}/name";
const CHAT = "/api/v1/canvases/{canvasId}/chat";
const PROXIMITY_TICKET = "/api/v1/canvases/{canvasId}/proximity/ticket";
const TUTORIAL_PROGRESS = "/api/v1/canvases/{canvasId}/tutorial-progress";
const LANES = "/api/v1/canvases/{canvasId}/lanes";
const LANE = "/api/v1/canvases/{canvasId}/lanes/{laneId}";
const FRAMES = "/api/v1/canvases/{canvasId}/frames";
const FRAME = "/api/v1/canvases/{canvasId}/frames/{frameId}";
const CONNECTORS = "/api/v1/canvases/{canvasId}/connectors";
const ITEMS = "/api/v1/canvases/{canvasId}/items";
/** Search across the board (ADR-0249) and the tags of the board (ADR-0250). */
const SEARCH = "/api/v1/canvases/{canvasId}/search";
const TAGS = "/api/v1/canvases/{canvasId}/tags";
const ITEM = "/api/v1/canvases/{canvasId}/items/{itemId}";
// Rich content (ADR-0252 to ADR-0255): stored files, link cards, and pasted lines.
const FILES = "/api/v1/canvases/{canvasId}/files";
const FILE = "/api/v1/canvases/{canvasId}/files/{fileId}";
const LINKS = "/api/v1/canvases/{canvasId}/links";
const ITEM_LINES = "/api/v1/canvases/{canvasId}/items/lines";
const WORKSHOP = "/api/v1/canvases/{canvasId}/workshop";
const CONNECTOR = "/api/v1/canvases/{canvasId}/connectors/{connectorId}";
const SNAPSHOTS = "/api/v1/canvases/{canvasId}/snapshots";
const SNAPSHOT_COMPARE = "/api/v1/canvases/{canvasId}/snapshots/compare";
const SNAPSHOT = "/api/v1/canvases/{canvasId}/snapshots/{snapshotId}";
const SNAPSHOT_IMAGE = "/api/v1/canvases/{canvasId}/snapshots/{snapshotId}/image";
const SNAPSHOT_REPORT = "/api/v1/canvases/{canvasId}/snapshots/{snapshotId}/report";
const SNAPSHOT_EXPORT = "/api/v1/canvases/{canvasId}/snapshots/{snapshotId}/export";
const SNAPSHOT_STATE = "/api/v1/canvases/{canvasId}/snapshots/{snapshotId}/state";
/** The parts under one snapshot, with the template of each (ADR-0210). */
const SNAPSHOT_PARTS: Readonly<Record<string, string>> = {
  image: SNAPSHOT_IMAGE,
  report: SNAPSHOT_REPORT,
  export: SNAPSHOT_EXPORT,
  state: SNAPSHOT_STATE,
};
/** A snapshot save body holds at most this many bytes. */
export const MAX_SNAPSHOT_BODY_BYTES = 1024;
/** The board object collections of ADR-0190, with the template of each list and each entry. */
const OBJECT_COLLECTIONS: Readonly<Record<string, { list: string; item: string }>> = {
  lanes: { list: LANES, item: LANE },
  frames: { list: FRAMES, item: FRAME },
  connectors: { list: CONNECTORS, item: CONNECTOR },
  // The items of ADR-0240.
  items: { list: ITEMS, item: ITEM },
};

/** A sticky batch body holds at most 256 KiB, room for 200 stickies with full text and notes (ADR-0194). */
export const MAX_BATCH_BODY_BYTES = 256 * 1024;
/** A batch takes one write from the limiter for each this many objects: stickies, lanes, frames, and connectors (ADR-0194, ADR-0197). */
export const BATCH_STICKIES_PER_WRITE = 20;

/** A history page holds this many entries when the query names no limit. */
export const DEFAULT_HISTORY_LIMIT = 50;
/** A history page holds at most this many entries. */
export const MAX_HISTORY_LIMIT = 100;
const BEFORE_PATTERN = /^[0-9]{1,19}$/;
/** The largest PostgreSQL bigint. A larger cursor names no entry. */
const MAX_ENTRY_ID = 9223372036854775807n;
const LIMIT_PATTERN = /^[0-9]{1,3}$/;
/** A chat cursor: 1 to 15 digits, safe as a JavaScript number. */
const AFTER_PATTERN = /^[0-9]{1,15}$/;
/** A decimal number, as a chat point coordinate in a query. */
const NUMBER_PATTERN = /^-?(?:[0-9]+(?:\.[0-9]+)?|\.[0-9]+)(?:[eE][+-]?[0-9]+)?$/;
/** A chat body holds at most this many bytes, so 500 emoji fit as escaped JSON (ADR-0098). */
export const MAX_CHAT_BODY_BYTES = 8192;

/**
 * The workshop as agents read it (ADR-0191): the step, the hold, the timer, whether follow-me runs,
 * the vote, the walk-through progress, and the guide steps the owner ticked done (ADR-0207). The ranked results appear only after the reveal, so no
 * reader learns the votes while they stay hidden in the app.
 */
function workshopView(doc: Y.Doc) {
  const state = readWorkshop(doc);
  const vote = state.vote && {
    state: state.vote.state,
    votesEach: state.vote.votesEach,
    voters: voterCount(doc),
    ...(state.vote.state === "revealed" ? { results: tallyVotes(doc) } : {}),
  };
  return {
    step: state.step,
    holdHotspots: state.holdHotspots,
    timer: state.timer,
    narrator: state.narrator !== null,
    vote,
    progress: workshopProgress(doc),
    reactionsHidden: reactionsHidden(state),
    guideDone: state.guideDone,
  };
}

/**
 * The stickies as agents read them, each with its reaction counts by emoji when it has any (ADR-0206).
 * The counts stay out while the facilitator hides the reactions during a vote.
 */
function withReactions(doc: Y.Doc, stickies: readonly Sticky[]): (Sticky & { reactions?: Record<string, number> })[] {
  const counts = reactionCounts(doc);
  return stickies.map((sticky) => {
    const reactions = counts.get(sticky.id);
    return reactions ? { ...sticky, reactions } : sticky;
  });
}

/** The route table of this handler. The OpenAPI file lists each method and path. */
export const CANVAS_API_ROUTES = [
  { method: "GET", path: STICKIES, operation: "listStickies", write: false },
  { method: "POST", path: STICKIES, operation: "addSticky", write: true },
  // A batch of n stickies takes ceil(n / BATCH_STICKIES_PER_WRITE) writes from the limiter (ADR-0194).
  { method: "POST", path: STICKY_BATCHES, operation: "addStickyBatch", write: true },
  // Tidy up places the whole board on the grid in one write (ADR-0197).
  { method: "POST", path: ARRANGE, operation: "arrangeBoard", write: true },
  // A layout action over a set of stickies and items, with every move in one transaction (ADR-0246).
  { method: "POST", path: LAYOUT, operation: "layoutItems", write: true },
  // A pivotal event in a free column, with the moves that make room, in one write (ADR-0202).
  { method: "POST", path: PIVOTAL_EVENTS, operation: "addPivotalEvent", write: true },
  { method: "GET", path: STICKY, operation: "getSticky", write: false },
  { method: "PATCH", path: STICKY, operation: "updateSticky", write: true },
  { method: "DELETE", path: STICKY, operation: "deleteSticky", write: true },
  { method: "GET", path: EXPORT, operation: "exportCanvas", write: false },
  // The board picture from the shared renderer, for agents (ADR-0203). It has its own limit as well.
  { method: "GET", path: IMAGE, operation: "getBoardImage", write: false },
  // The wrap-up report as Markdown or CSV, from the same builder as the app (ADR-0208).
  { method: "GET", path: REPORT, operation: "getBoardReport", write: false },
  { method: "POST", path: IMPORT, operation: "importCanvas", write: true },
  { method: "GET", path: PRESENCE, operation: "listPresence", write: false },
  { method: "GET", path: HISTORY, operation: "listHistory", write: false },
  { method: "GET", path: FORMAT, operation: "getFormat", write: false },
  { method: "PUT", path: FORMAT, operation: "setFormat", write: true },
  { method: "GET", path: PHASE, operation: "getPhase", write: false },
  { method: "PUT", path: PHASE, operation: "setPhase", write: true },
  { method: "GET", path: NAME, operation: "getName", write: false },
  { method: "PUT", path: NAME, operation: "setName", write: true },
  // Chat does not change the canvas, so viewers may send (ADR-0035).
  { method: "POST", path: CHAT, operation: "sendChat", write: false },
  { method: "GET", path: CHAT, operation: "listChat", write: false },
  // A ticket into the space of the canvas, for voice and chat (ADR-0213). Viewers may talk too.
  { method: "POST", path: PROXIMITY_TICKET, operation: "getProximityTicket", write: false },
  // Progress never changes the canvas, so viewers may keep their own (ADR-0045).
  { method: "GET", path: TUTORIAL_PROGRESS, operation: "getTutorialProgress", write: false },
  { method: "PUT", path: TUTORIAL_PROGRESS, operation: "putTutorialProgress", write: false },
  // The board objects of ADR-0190.
  { method: "GET", path: LANES, operation: "listLanes", write: false },
  { method: "POST", path: LANES, operation: "addLane", write: true },
  { method: "PATCH", path: LANE, operation: "updateLane", write: true },
  { method: "DELETE", path: LANE, operation: "deleteLane", write: true },
  { method: "GET", path: FRAMES, operation: "listFrames", write: false },
  { method: "POST", path: FRAMES, operation: "addFrame", write: true },
  { method: "PATCH", path: FRAME, operation: "updateFrame", write: true },
  { method: "DELETE", path: FRAME, operation: "deleteFrame", write: true },
  { method: "GET", path: CONNECTORS, operation: "listConnectors", write: false },
  { method: "POST", path: CONNECTORS, operation: "addConnector", write: true },
  // A style, an arrow head, or a label changes in place (ADR-0243).
  { method: "PATCH", path: CONNECTOR, operation: "updateConnector", write: true },
  { method: "DELETE", path: CONNECTOR, operation: "deleteConnector", write: true },
  // The items of ADR-0240: shapes, strokes, free text, and plain stickies.
  { method: "GET", path: ITEMS, operation: "listItems", write: false },
  { method: "POST", path: ITEMS, operation: "addItem", write: true },
  { method: "PATCH", path: ITEM, operation: "updateItem", write: true },
  { method: "DELETE", path: ITEM, operation: "deleteItem", write: true },
  // One search over the board text, and each tag with its count (ADR-0249, ADR-0250).
  { method: "GET", path: SEARCH, operation: "searchBoard", write: false },
  { method: "GET", path: TAGS, operation: "listTags", write: false },
  // A checked upload, the stored bytes with safe headers, a link card from a guarded fetch, and pasted lines (ADR-0252 to ADR-0255).
  { method: "POST", path: FILES, operation: "uploadFile", write: true },
  { method: "GET", path: FILE, operation: "getFile", write: false },
  { method: "POST", path: LINKS, operation: "addLink", write: true },
  { method: "POST", path: ITEM_LINES, operation: "addLineStickies", write: true },
  // The workshop state of ADR-0191. Agents read it. Only a live connection changes it.
  { method: "GET", path: WORKSHOP, operation: "getWorkshop", write: false },
  // Board snapshots (ADR-0210). A save stores a copy and leaves the board as it is, but a viewer can't save one.
  { method: "GET", path: SNAPSHOTS, operation: "listSnapshots", write: false },
  { method: "POST", path: SNAPSHOTS, operation: "saveSnapshot", write: true },
  { method: "GET", path: SNAPSHOT_COMPARE, operation: "compareSnapshots", write: false },
  { method: "GET", path: SNAPSHOT, operation: "getSnapshot", write: false },
  { method: "DELETE", path: SNAPSHOT, operation: "deleteSnapshot", write: true },
  { method: "GET", path: SNAPSHOT_IMAGE, operation: "getSnapshotImage", write: false },
  { method: "GET", path: SNAPSHOT_REPORT, operation: "getSnapshotReport", write: false },
  { method: "GET", path: SNAPSHOT_EXPORT, operation: "exportSnapshot", write: false },
  // The stored state for the app, which opens the snapshot with the live board's own readers.
  { method: "GET", path: SNAPSHOT_STATE, operation: "getSnapshotState", write: false },
] as const;

type CanvasRoute = (typeof CANVAS_API_ROUTES)[number];
type Operation = CanvasRoute["operation"];

/** The writer of a change, as the event stream reports it (ADR-0021). */
export interface RestActor {
  kind: "human" | "agent";
  /** The OIDC subject, or the agent token id. */
  id: string;
}

/**
 * The context of a REST direct connection. Hocuspocus sets the transaction origin of each write
 * to `{ source: "local", context }`, so a document listener reads the actor from it.
 */
export interface RestContext {
  source: "rest";
  kind: "human" | "agent";
  /** The OIDC subject, or `agent:{tokenId}`. */
  subject: string;
  /** The display name, from verified data only (ADR-0023). Never an email. */
  name: string;
  role: Role;
  actor: RestActor;
}

/** The part of a Hocuspocus direct connection that the routes use. */
export interface CanvasConnection {
  document: Y.Doc | null;
  transact: (change: (document: Y.Doc) => void) => Promise<void>;
  disconnect: (options?: { unloadImmediately?: boolean }) => Promise<void>;
}

export type OpenDirectConnection = (
  canvasId: string,
  context: RestContext,
) => Promise<CanvasConnection>;

export interface CanvasApiHandlerOptions {
  /** Limits the REST calls of each caller (ADR-0151). */
  callLimiter: CallLimiter;
  accessStore: AccessStore;
  resolveCaller: CallerResolver;
  allowedOrigins: readonly string[];
  isAllowedOrigin: (origin: string | undefined, allowed: readonly string[]) => boolean;
  updateCheck: Pick<UpdateCheck, "checkUpdate">;
  openDirectConnection: OpenDirectConnection;
  /** Hears each authorised call, so the presence registry keeps its caller for 60 s. */
  onCall?: (canvasId: string, caller: Caller) => void;
  /**
   * The person who holds a sticky in a live edit, or null (ADR-0209). A write on a sticky that
   * someone else holds answers 423.
   */
  lockOf?: (canvasId: string, stickyId: string) => { id: string; name: string } | null;
  /** Lists the present actors of a canvas for `GET /presence`. */
  listPresence?: (canvasId: string) => PresenceEntry[];
  /** Serves `GET /history`. */
  historyStore?: Pick<HistoryStore, "page">;
  /** Serves the snapshot routes (ADR-0210). */
  snapshotStore?: SnapshotStore;
  /** Hears each saved snapshot, so the server tells the pages of the canvas. */
  onSnapshot?: (canvasId: string, snapshot: SnapshotMeta) => void;
  /** Serves the chat routes through the proximity service (ADR-0035, ADR-0213). Without it they answer 503. */
  chat?: ProximityChat;
  /** The proximity service for `POST /proximity/ticket` (ADR-0213). Without it the route answers 503. */
  proximity?: Pick<ProximityClient, "publicUrl" | "ticket">;
  /** Serves the tutorial progress routes (ADR-0045). */
  tutorialProgressStore?: TutorialProgressStore;
  /** Limits progress writes per canvas and person (ADR-0049). */
  progressLimiter?: RateLimiter;
  /** Limits board images per caller, since each one costs a render (ADR-0203). */
  imageLimiter?: RateLimiter;
  /** Serves the file routes (ADR-0252). Without it they answer 503. */
  fileStore?: BoardFileStore;
  /** Fetches a link preview through the guard (ADR-0253). Tests swap it. */
  fetchLinkPreview?: (url: string) => Promise<{ preview: LinkPreview; image?: Uint8Array }>;
  /** The server clock, for limits and stores. Defaults to `Date.now`. */
  now?: () => number;
  log: Logger;
}

/** A write that the update check refused. The check has logged it already. */
class RefusedWrite extends ApiError {}

/** A bad body or field. The answer names the broken rule, which holds no body text (ADR-0240, ADR-0243). */
class BrokenRule extends ApiError {
  constructor(
    code: string,
    readonly reason: string,
  ) {
    super(400, code);
  }
}

/** A bad item body or field (ADR-0240). */
class InvalidItem extends BrokenRule {
  constructor(reason: string) {
    super("invalid-item", reason);
  }
}

/** A write on a sticky that another person holds in a live edit (ADR-0209). The answer names them. */
class LockedSticky extends ApiError {
  constructor(readonly heldBy: string) {
    super(423, "sticky-locked");
  }
}

interface MatchedRoute {
  route: CanvasRoute;
  rawCanvasId: string;
  rawStickyId?: string;
}

/** Matches a path and method against the route table. Returns null for any other request. */
function matchCanvasRoute(method: string, path: string): MatchedRoute | null {
  const parts = path.split("/").slice(1);
  if (parts.length < 5 || parts.length > 7) return null;
  const [api, version, canvases, rawCanvasId, collection, rawStickyId, part] = parts;
  if (api !== "api" || version !== "v1" || canvases !== "canvases") return null;
  if (part !== undefined && collection !== "snapshots") return null;
  let template: string;
  if (collection === "snapshots") {
    if (rawStickyId === undefined) template = SNAPSHOTS;
    else if (rawStickyId === "compare" && part === undefined) template = SNAPSHOT_COMPARE;
    else if (part === undefined) template = SNAPSHOT;
    else if (part in SNAPSHOT_PARTS) template = SNAPSHOT_PARTS[part]!;
    else return null;
  } else if (collection === "stickies") template = rawStickyId === undefined ? STICKIES : STICKY;
  else if (collection === "sticky-batches" && rawStickyId === undefined) template = STICKY_BATCHES;
  else if (collection === "arrange" && rawStickyId === undefined) template = ARRANGE;
  else if (collection === "layout" && rawStickyId === undefined) template = LAYOUT;
  else if (collection === "pivotal-events" && rawStickyId === undefined) template = PIVOTAL_EVENTS;
  else if (collection === "export" && rawStickyId === undefined) template = EXPORT;
  else if (collection === "image" && rawStickyId === undefined) template = IMAGE;
  else if (collection === "report" && rawStickyId === undefined) template = REPORT;
  else if (collection === "import" && rawStickyId === undefined) template = IMPORT;
  else if (collection === "presence" && rawStickyId === undefined) template = PRESENCE;
  else if (collection === "history" && rawStickyId === undefined) template = HISTORY;
  else if (collection === "format" && rawStickyId === undefined) template = FORMAT;
  else if (collection === "phase" && rawStickyId === undefined) template = PHASE;
  else if (collection === "name" && rawStickyId === undefined) template = NAME;
  else if (collection === "chat" && rawStickyId === undefined) template = CHAT;
  else if (collection === "proximity" && rawStickyId === "ticket") template = PROXIMITY_TICKET;
  else if (collection === "tutorial-progress" && rawStickyId === undefined) template = TUTORIAL_PROGRESS;
  else if (collection === "workshop" && rawStickyId === undefined) template = WORKSHOP;
  else if (collection === "search" && rawStickyId === undefined) template = SEARCH;
  else if (collection === "tags" && rawStickyId === undefined) template = TAGS;
  else if (collection === "files") template = rawStickyId === undefined ? FILES : FILE;
  else if (collection === "links" && rawStickyId === undefined) template = LINKS;
  else if (collection === "items" && rawStickyId === "lines") template = ITEM_LINES;
  else if (collection !== undefined && collection in OBJECT_COLLECTIONS) {
    const templates = OBJECT_COLLECTIONS[collection]!;
    template = rawStickyId === undefined ? templates.list : templates.item;
  } else return null;
  const route = CANVAS_API_ROUTES.find((r) => r.method === method && r.path === template);
  if (!route) return null;
  const isItem =
    template === STICKY ||
    template === LANE ||
    template === FRAME ||
    template === CONNECTOR ||
    template === ITEM ||
    template === FILE ||
    template === SNAPSHOT ||
    Object.values(SNAPSHOT_PARTS).includes(template);
  const stickyPart = isItem ? rawStickyId : undefined;
  return { route, rawCanvasId: rawCanvasId ?? "", ...(stickyPart !== undefined ? { rawStickyId: stickyPart } : {}) };
}

/** The formats of `GET /report` (ADR-0208). */
export type ReportFormat = "markdown" | "csv";

/** Reads `format`, markdown by default. A bad or repeated value gets 400 `invalid-query`. */
export function parseReportQuery(url: string): ReportFormat {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  const formats = params.getAll("format");
  if (formats.length > 1) throw new ApiError(400, "invalid-query");
  const format = formats[0] ?? "markdown";
  if (format !== "markdown" && format !== "csv") throw new ApiError(400, "invalid-query");
  return format;
}

/** Reads `from` and `to` of `GET /snapshots/compare`: one snapshot id each, else 400 `invalid-query`. */
/** A search query: `q` and `tag`, each at most once, and a `limit` of 1 to MAX_SEARCH_LIMIT (ADR-0249). */
export type SearchQuery = { query?: string; tag?: string; limit?: number };

/** Reads `GET /search`, else 400 `invalid-query`. No log holds the query. */
export function parseSearchQuery(url: string): SearchQuery {
  const params = new URLSearchParams(url.includes("?") ? url.slice(url.indexOf("?") + 1) : "");
  const out: SearchQuery = {};
  for (const key of params.keys()) if (key !== "q" && key !== "tag" && key !== "limit") throw new ApiError(400, "invalid-query");
  const one = (key: string): string | undefined => {
    const all = params.getAll(key);
    if (all.length > 1) throw new ApiError(400, "invalid-query");
    return all[0];
  };
  const query = one("q");
  const tag = one("tag");
  const limit = one("limit");
  if (query !== undefined) {
    if (query.length > MAX_SEARCH_QUERY) throw new ApiError(400, "invalid-query");
    out.query = query;
  }
  if (tag !== undefined) {
    if (tag.length > MAX_SEARCH_QUERY) throw new ApiError(400, "invalid-query");
    out.tag = tag;
  }
  if (limit !== undefined) {
    if (!LIMIT_PATTERN.test(limit) || Number(limit) < 1 || Number(limit) > MAX_SEARCH_LIMIT) throw new ApiError(400, "invalid-query");
    out.limit = Number(limit);
  }
  return out;
}

export function parseCompareQuery(url: string): { from: string; to: string } {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  const froms = params.getAll("from");
  const tos = params.getAll("to");
  if (froms.length !== 1 || tos.length !== 1) throw new ApiError(400, "invalid-query");
  const [from, to] = [froms[0]!.toLowerCase(), tos[0]!.toLowerCase()];
  if (!UUID_PATTERN.test(from) || !UUID_PATTERN.test(to)) throw new ApiError(400, "invalid-query");
  return { from, to };
}

/** Reads a `POST /snapshots` body: an empty object or `{ name }`, else 400 `invalid-body` or `invalid-name`. */
async function readSnapshotBody(request: IncomingMessage): Promise<string | undefined> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_SNAPSHOT_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-body");
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "invalid-body");
  const keys = Object.keys(body);
  if (keys.some((key) => key !== "name")) throw new ApiError(400, "invalid-body");
  const { name } = body as { name?: unknown };
  if (name === undefined) return undefined;
  const trimmed = normaliseSnapshotName(name);
  if (trimmed === null) throw new ApiError(400, "invalid-name");
  return trimmed;
}

/** A snapshot as a caller reads it: no subject, and whether this caller may delete it (ADR-0210). */
function snapshotView(snapshot: SnapshotMeta, context: RestContext) {
  const { subject, ...createdBy } = snapshot.createdBy;
  const canDelete = context.role === "owner" || (context.role !== "viewer" && subject === context.subject);
  return { ...snapshot, createdBy, canDelete };
}

/** The checked query of `GET /history`. */
interface HistoryQuery {
  before: string | undefined;
  limit: number;
}

/** Reads `before` and `limit`. A bad or repeated value gets 400 `invalid-query`. */
function parseHistoryQuery(url: string): HistoryQuery {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  const befores = params.getAll("before");
  const limits = params.getAll("limit");
  if (befores.length > 1 || limits.length > 1) throw new ApiError(400, "invalid-query");
  const [before] = befores;
  const [rawLimit] = limits;
  if (before !== undefined && (!BEFORE_PATTERN.test(before) || BigInt(before) > MAX_ENTRY_ID)) {
    throw new ApiError(400, "invalid-query");
  }
  if (rawLimit === undefined) return { before, limit: DEFAULT_HISTORY_LIMIT };
  const limit = LIMIT_PATTERN.test(rawLimit) ? Number(rawLimit) : NaN;
  if (!(limit >= 1 && limit <= MAX_HISTORY_LIMIT)) throw new ApiError(400, "invalid-query");
  return { before, limit };
}

/** The checked query of `GET /chat`. */
interface ChatQuery {
  after: number;
  near: ChatPoint | undefined;
}

/** Reads `after`, `x`, and `y`. A bad or repeated value, or a lone coordinate, gets 400 `invalid-query`. */
function parseChatQuery(url: string): ChatQuery {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const params = new URLSearchParams(query);
  const afters = params.getAll("after");
  const xs = params.getAll("x");
  const ys = params.getAll("y");
  if (afters.length > 1 || xs.length > 1 || ys.length > 1 || xs.length !== ys.length) {
    throw new ApiError(400, "invalid-query");
  }
  const [rawAfter] = afters;
  if (rawAfter !== undefined && !AFTER_PATTERN.test(rawAfter)) throw new ApiError(400, "invalid-query");
  const after = rawAfter === undefined ? 0 : Number(rawAfter);
  const [rawX] = xs;
  const [rawY] = ys;
  if (rawX === undefined || rawY === undefined) return { after, near: undefined };
  const x = NUMBER_PATTERN.test(rawX) ? Number(rawX) : NaN;
  const y = NUMBER_PATTERN.test(rawY) ? Number(rawY) : NaN;
  if (!isChatPoint(x, y)) throw new ApiError(400, "invalid-query");
  return { after, near: { x, y } };
}

/** Reads a `POST /chat` body: `{ text, x, y }` and no other key. Any other body gets 400 `invalid-body`. */
async function readChatBody(request: IncomingMessage): Promise<ChatInput> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_CHAT_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") {
      throw new ApiError(400, "invalid-body");
    }
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid-body");
  }
  const keys = Object.keys(body);
  if (keys.length !== 3 || !["text", "x", "y"].every((key) => keys.includes(key))) {
    throw new ApiError(400, "invalid-body");
  }
  const { text, x, y } = body as ChatInput;
  return { text, x, y };
}

/** Runs a chat call, and turns its fault into the answer of the route (ADR-0213). */
async function chatCall<T>(run: () => Promise<T>): Promise<T> {
  try {
    return await run();
  } catch (error) {
    if (!(error instanceof ChatFault)) throw error;
    throw new ApiError(error.code === "rate-limited" ? 429 : error.code === "invalid-body" ? 400 : 503, error.code);
  }
}

/** Reads the one optional `kind` of `GET /stickies`. A bad or repeated kind gets 400 `invalid-query`. */
function parseKindQuery(url: string): StickyKind | undefined {
  const query = url.includes("?") ? url.slice(url.indexOf("?") + 1) : "";
  const kinds = new URLSearchParams(query).getAll("kind");
  if (kinds.length === 0) return undefined;
  const [kind] = kinds;
  if (kinds.length > 1 || !isStickyKind(kind)) throw new ApiError(400, "invalid-query");
  return kind;
}

/**
 * Reads a `PUT /format` body, `{ format }`, or the deprecated `PUT /phase` body, `{ phase }`, with no
 * other key. Any other body gets 400 `invalid-body`.
 */
async function readFormatBody(request: IncomingMessage, key: "format" | "phase"): Promise<Format> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") {
      throw new ApiError(400, "invalid-body");
    }
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid-body");
  }
  const keys = Object.keys(body);
  const value = (body as Record<string, unknown>)[key];
  if (keys.length !== 1 || !isFormat(value)) throw new ApiError(400, "invalid-body");
  return value;
}

/**
 * Reads a `PUT /name` body: `{ name }` and no other key, else 400 `invalid-body`. The server trims
 * the name. A name that is then empty, too long, or holds a control character gets 400 `invalid-name`
 * (ADR-0181).
 */
async function readNameBody(request: IncomingMessage): Promise<string> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") {
      throw new ApiError(400, "invalid-body");
    }
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) {
    throw new ApiError(400, "invalid-body");
  }
  const keys = Object.keys(body);
  const { name } = body as { name?: unknown };
  if (keys.length !== 1 || typeof name !== "string") throw new ApiError(400, "invalid-body");
  const trimmed = normaliseCanvasName(name);
  if (trimmed === null) throw new ApiError(400, "invalid-name");
  return trimmed;
}

/** Reads a `POST /arrange` body: an empty object, else 400 `invalid-body` (ADR-0197). */
async function readArrangeBody(request: IncomingMessage): Promise<void> {
  let body: unknown;
  try {
    body = await readJsonBody(request);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") {
      throw new ApiError(400, "invalid-body");
    }
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body) || Object.keys(body).length > 0) {
    throw new ApiError(400, "invalid-body");
  }
}

function decode(segment: string): string {
  try {
    return decodeURIComponent(segment);
  } catch {
    throw new ApiError(400, "invalid-body");
  }
}

/** Reads a canvas file body of at most MAX_IMPORT_BODY_BYTES. */
async function readCanvasFile(request: IncomingMessage): Promise<string> {
  const contentType = (request.headers["content-type"] ?? "").split(";")[0]?.trim().toLowerCase();
  if (contentType !== "application/json") throw new ApiError(400, "invalid-canvas-file");
  const declared = Number(request.headers["content-length"]);
  if (Number.isFinite(declared) && declared > MAX_IMPORT_BODY_BYTES) {
    throw new ApiError(400, "body-too-large");
  }
  const chunks: Buffer[] = [];
  let size = 0;
  // A break must not destroy the request, or the client never gets the answer (ADR-0159).
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_IMPORT_BODY_BYTES) throw new ApiError(400, "body-too-large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks).toString("utf8");
}

/**
 * Reads a `PUT /tutorial-progress` body of at most MAX_PROGRESS_BODY_BYTES (ADR-0045).
 * Any body that fails the record check gets 400 `invalid-body`.
 */
async function readProgressBody(request: IncomingMessage): Promise<ProgressRecord> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_PROGRESS_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") {
      throw new ApiError(400, "invalid-body");
    }
    throw error;
  }
  if (!isProgressRecord(body)) throw new ApiError(400, "invalid-body");
  return body;
}

/**
 * Reads a sticky body of at most MAX_STICKY_BODY_BYTES (ADR-0029).
 * The spec names only `invalid-sticky` and `body-too-large` here.
 */
async function readStickyBody(request: IncomingMessage): Promise<unknown> {
  try {
    return await readJsonBody(request, MAX_STICKY_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") {
      throw new ApiError(400, "invalid-sticky");
    }
    throw error;
  }
}

/** Reads and parses a sticky batch body. Any failure but `body-too-large` gets 400 `invalid-batch` (ADR-0194). */
async function readBatchBody(request: IncomingMessage): Promise<StickyBatch> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_BATCH_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, "invalid-batch");
    throw error;
  }
  try {
    return parseStickyBatch(body);
  } catch (error) {
    if (error instanceof BatchInputError) throw new ApiError(400, "invalid-batch");
    throw error;
  }
}

/** Reads a board object body, as a sticky body, and maps a bad one to the collection's own code. */
async function readObjectBody<T>(request: IncomingMessage, code: string, parse: (body: unknown) => T): Promise<T> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_STICKY_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new ApiError(400, code);
    throw error;
  }
  try {
    return parse(body);
  } catch (error) {
    if (error instanceof StickyInputError) throw new ApiError(400, code);
    throw error;
  }
}

/** Runs a board-model write and maps a RangeError to 400 with the collection's own code. */
function objectWrite<T>(code: string, change: () => T): T {
  try {
    return change();
  } catch (error) {
    if (error instanceof RangeError) throw new ApiError(400, code);
    throw error;
  }
}

/** Reads an item body, as a sticky body, and answers 400 `invalid-item` with the reason for a bad one. */
async function readItemBody<T>(request: IncomingMessage, parse: (body: unknown) => T): Promise<T> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_STICKY_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new InvalidItem("body is not JSON");
    throw error;
  }
  try {
    return parse(body);
  } catch (error) {
    if (error instanceof StickyInputError) throw new InvalidItem(error.message);
    throw error;
  }
}

/** Runs an item write and maps a RangeError to 400 `invalid-item` with its reason. */
function itemWrite<T>(change: () => T): T {
  try {
    return change();
  } catch (error) {
    if (error instanceof RangeError) throw new InvalidItem(error.message);
    throw error;
  }
}

/** Reads a connector body and answers 400 `invalid-connector` with the rule a bad one breaks (ADR-0243). */
async function readConnectorBody<T>(request: IncomingMessage, parse: (body: unknown) => T): Promise<T> {
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_STICKY_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw new BrokenRule("invalid-connector", "body is not JSON");
    throw error;
  }
  try {
    return parse(body);
  } catch (error) {
    if (error instanceof StickyInputError) throw new BrokenRule("invalid-connector", error.message);
    throw error;
  }
}

/** Runs a connector write and maps a RangeError to 400 `invalid-connector` with its rule. */
function connectorWrite<T>(change: () => T): T {
  try {
    return change();
  } catch (error) {
    if (error instanceof RangeError) throw new BrokenRule("invalid-connector", error.message);
    throw error;
  }
}

/** A layout body holds 500 ids with room to spare. */
export const MAX_LAYOUT_BODY_BYTES = 32 * 1024;

/**
 * Reads a `POST /layout` body: `ids`, 2 to 500 UUIDs, and `action`, one of the nine layout actions.
 * A bad body answers 400 `invalid-layout` with the rule it breaks (ADR-0246). The ids come back lower case.
 */
async function readLayoutBody(request: IncomingMessage): Promise<{ ids: string[]; action: LayoutAction }> {
  const refuse = (reason: string) => new BrokenRule("invalid-layout", reason);
  let body: unknown;
  try {
    body = await readJsonBody(request, MAX_LAYOUT_BODY_BYTES);
  } catch (error) {
    if (error instanceof ApiError && error.code !== "body-too-large") throw refuse("body is not JSON");
    throw error;
  }
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw refuse("body must be an object");
  const unknown = Object.keys(body).find((key) => key !== "ids" && key !== "action");
  if (unknown !== undefined) throw refuse(`unknown field ${unknown}`);
  const { ids, action } = body as { ids?: unknown; action?: unknown };
  if (!isLayoutAction(action)) throw refuse(`action must be one of ${LAYOUT_ACTIONS.join(", ")}`);
  if (!Array.isArray(ids) || ids.length > MAX_LAYOUT_BOXES) throw refuse(`ids must be an array of at most ${MAX_LAYOUT_BOXES} ids`);
  if (!ids.every((id) => typeof id === "string" && UUID_PATTERN.test(id))) throw refuse("each id must be a UUID");
  const minimum = layoutMinimum(action);
  if (ids.length < minimum) throw refuse(`${action} needs at least ${minimum} ids`);
  return { ids: (ids as string[]).map((id) => id.toLowerCase()), action };
}

function parseSticky<T>(parse: (body: unknown) => T, body: unknown): T {
  try {
    return parse(body);
  } catch (error) {
    if (error instanceof StickyInputError) throw new ApiError(400, "invalid-sticky");
    throw error;
  }
}

/**
 * Finds a sticky by its lower-case path id. An import before ADR-0077 may have stored the key in
 * upper case, so the match ignores case. The answer carries the stored key.
 */
function findSticky(doc: Y.Doc, id: string): Sticky | undefined {
  return listStickies(doc).find((sticky) => sticky.id.toLowerCase() === id);
}

interface Reply {
  status: number;
  /** A JSON value, or a string sent as it stands. */
  body?: unknown;
  /** The type of a body that is not JSON, such as an image. */
  contentType?: string;
  /** Headers that replace the defaults, such as the safe headers of a stored file (ADR-0252). */
  headers?: Record<string, string>;
}

/** The headers of a stored file: never sniffed, never run, and cached as a file never changes (ADR-0252). */
function fileHeaders(file: BoardFileMeta): Record<string, string> {
  return {
    "X-Content-Type-Options": "nosniff",
    "Content-Security-Policy": "default-src 'none'; sandbox",
    "Content-Disposition": contentDisposition(file.kind === "image" ? "inline" : "attachment", file.name),
    "Cache-Control": "private, max-age=31536000, immutable",
    "Cross-Origin-Resource-Policy": "same-site",
  };
}

/** The `name` and `kind` of an upload. Throws a BrokenRule for a missing or bad value. */
function parseUploadQuery(url: string): { name: string; kind: FileKind } {
  const query = new URL(url, "http://localhost").searchParams;
  const kind = query.get("kind");
  const name = query.get("name");
  if (kind !== "image" && kind !== "file") throw new BrokenRule("invalid-body", "kind is not image or file");
  if (name === null || name.trim() === "" || name.length > 1024) throw new BrokenRule("invalid-body", "name is missing");
  return { name: cleanFileName(name), kind };
}

/** Reads raw upload bytes up to MAX_FILE_BYTES. Stops at the first byte over the cap. */
async function readUpload(request: IncomingMessage): Promise<Uint8Array> {
  const declared = Number(request.headers["content-length"]);
  if (Number.isFinite(declared) && declared > MAX_FILE_BYTES) throw new ApiError(413, "file-too-large");
  const chunks: Buffer[] = [];
  let size = 0;
  // A break must not destroy the request, or the client never gets the answer (ADR-0159).
  for await (const chunk of request.iterator({ destroyOnReturn: false }) as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_FILE_BYTES) throw new ApiError(413, "file-too-large");
    chunks.push(chunk);
  }
  return Buffer.concat(chunks);
}

/** The body of `POST /links`: an http or https address and a place. */
function parseLinkBody(body: unknown): { url: string; x: number; y: number; width?: number } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new BrokenRule("invalid-body", "body is not an object");
  const record = body as Record<string, unknown>;
  for (const key of Object.keys(record)) if (!["url", "x", "y", "width"].includes(key)) throw new BrokenRule("invalid-body", `unknown field ${key}`);
  const { url, x, y, width } = record;
  if (typeof url !== "string" || !isWebAddress(url)) throw new BrokenRule("invalid-body", "url is not an http or https address");
  if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) throw new BrokenRule("invalid-body", "x and y are required");
  if (width !== undefined && (typeof width !== "number" || width < 120 || width > 1200)) throw new BrokenRule("invalid-body", "width is outside 120 to 1200");
  return { url: url.trim(), x, y, ...(width !== undefined ? { width } : {}) };
}

/** The body of `POST /items/lines`: the pasted text, a centre, and an optional colour (ADR-0255). */
function parseLinesBody(body: unknown): { text: string; x: number; y: number; color?: ItemColour } {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new BrokenRule("invalid-body", "body is not an object");
  const record = body as Record<string, unknown>;
  for (const key of Object.keys(record)) if (!["text", "x", "y", "color"].includes(key)) throw new BrokenRule("invalid-body", `unknown field ${key}`);
  const { text, x, y, color } = record;
  if (typeof text !== "string") throw new BrokenRule("invalid-body", "text is not a string");
  const count = text.split(/\r\n|\r|\n/).filter((line) => line.trim() !== "").length;
  if (count === 0) throw new BrokenRule("invalid-body", "text holds no line");
  if (count > MAX_PASTE_LINES) throw new BrokenRule("invalid-body", `text holds more than ${MAX_PASTE_LINES} lines`);
  if (typeof x !== "number" || typeof y !== "number" || !Number.isFinite(x) || !Number.isFinite(y)) throw new BrokenRule("invalid-body", "x and y are required");
  if (color !== undefined && !isItemColour(color)) throw new BrokenRule("invalid-body", "color is not one of ITEM_COLOURS");
  return { text, x, y, ...(color !== undefined ? { color: color as ItemColour } : {}) };
}

/** Renders a board picture. An area that names a missing frame, lane, or sticky gets 404. */
async function imageReply(input: BoardImageInput, query: ServerImageRequest): Promise<Reply> {
  try {
    const image = await renderServerImage(input, query);
    return { status: 200, body: image.body, contentType: image.contentType };
  } catch (error) {
    if (error instanceof ImageAreaError) throw new ApiError(404, error.code);
    throw error;
  }
}

/** Writes a wrap-up report as Markdown or CSV (ADR-0208). */
function reportReply(report: ReturnType<typeof buildBoardReport>, format: ReportFormat): Reply {
  return format === "csv"
    ? { status: 200, body: reportCsv(report), contentType: "text/csv; charset=utf-8" }
    : { status: 200, body: reportMarkdown(report), contentType: "text/markdown; charset=utf-8" };
}

/** Serves the sticky, export, and import routes (REQ-002, ADR-0021). */
export function createCanvasApiHandler(options: CanvasApiHandlerOptions): RequestHandler {
  const { accessStore, resolveCaller, allowedOrigins, updateCheck, openDirectConnection, log } =
    options;
  // REST writes share one Yjs client id, so the state vector grows by one entry, not one per write.
  const restClientId = new Y.Doc().clientID;

  async function authenticate(request: IncomingMessage, canvasId: string): Promise<Caller> {
    try {
      return await resolveCaller(bearerToken(request), canvasId);
    } catch (error) {
      // A store failure ends as a 500 in the request handler.
      if (!(error instanceof InvalidTokenError)) throw error;
      throw new ApiError(401, "invalid-token");
    }
  }

  /** The caller's role. The API only reads membership and never claims a canvas. */
  async function roleOf(caller: Caller, canvasId: string): Promise<Role> {
    if (!(await accessStore.canvasExists(canvasId))) throw new ApiError(404, "canvas-not-found");
    if (caller.kind === "agent") return caller.role;
    const access = await accessStore.listAccess(canvasId);
    const role = access.members.find((member) => member.subject === caller.subject)?.role;
    if (!role) throw new ApiError(403, "forbidden");
    return role;
  }

  /**
   * Checks the token, the canvas, and the role. Throws the refusal. A `counted` check also counts
   * the call. The limit runs before any store read of the canvas.
   */
  async function requireAccess(
    request: IncomingMessage,
    route: CanvasRoute,
    canvasId: string,
    counted: boolean,
  ): Promise<{ caller: Caller; role: Role }> {
    const caller = await authenticate(request, canvasId);
    if (counted && !options.callLimiter.take(caller.subject, route.write)) throw new ApiError(429, "rate-limited");
    const role = await roleOf(caller, canvasId);
    if (route.write && role === "viewer") throw new ApiError(403, "read-only");
    if (caller.kind !== "human" && PERSON_ONLY_OPERATIONS.has(route.operation)) throw new ApiError(403, "forbidden");
    if (caller.kind !== "agent" && AGENT_ONLY_OPERATIONS.has(route.operation)) throw new ApiError(403, "forbidden");
    return { caller, role };
  }

  /** Reads the live canvas through a direct connection that keeps the storage debounce. */
  async function read<T>(canvasId: string, context: RestContext, view: (doc: Y.Doc) => T): Promise<T> {
    const connection = await openDirectConnection(canvasId, context);
    try {
      if (!connection.document) throw new Error("direct connection closed");
      return view(connection.document);
    } finally {
      await connection.disconnect({ unloadImmediately: false });
    }
  }

  /**
   * Builds the change on a replica of the live state at this moment, checks the diff, and only
   * then applies it to the live document in one transaction. No await sits between the check
   * and the apply, so no other change can slip in.
   */
  async function write<T>(
    canvasId: string,
    context: RestContext,
    recheck: () => Promise<void>,
    refusal: string,
    change: (replica: Y.Doc) => T,
  ): Promise<T> {
    const connection = await openDirectConnection(canvasId, context);
    const replica = new Y.Doc();
    try {
      // The last await before the change, so nobody who lost access meanwhile can write (ADR-0149).
      await recheck();
      const live = connection.document;
      if (!live) throw new Error("direct connection closed");
      // Define the root types before any update applies (quirk Q1).
      replica.getMap(STICKIES_ROOT);
      replica.getMap(CANVAS_ROOT);
      replica.getMap(LANES_ROOT);
      replica.getMap(FRAMES_ROOT);
      replica.getMap(CONNECTORS_ROOT);
      replica.getMap(ITEMS_ROOT);
      replica.getMap(MOVES_ROOT);
      for (const root of WORKSHOP_ROOTS) replica.getMap(root);
      Y.applyUpdate(replica, Y.encodeStateAsUpdate(live));
      // Set the id after the load. A remote update that holds the doc's own id makes Yjs pick a new one.
      replica.clientID = restClientId;
      const result = change(replica);
      const diff = Y.encodeStateAsUpdate(replica, Y.encodeStateVector(live));
      if (updateCheck.checkUpdate(canvasId, diff, context.subject) !== null) {
        throw new RefusedWrite(400, refusal);
      }
      // The nested applyUpdate joins the direct connection's transaction, whose origin holds the context.
      // An agent's write also records its token name, so every page names its stickies after it leaves (ADR-0197).
      // The server writes the people root itself, after the check, as the socket path does (ADR-0191).
      await connection.transact((doc) => {
        Y.applyUpdate(doc, diff);
        if (context.kind === "agent") setPersonName(doc, context.subject, peopleName(context.name));
      });
      return result;
    } catch (error) {
      if (error instanceof CanvasFullError || error instanceof BoardObjectsFullError || error instanceof ItemsFullError) {
        throw new ApiError(409, "canvas-full");
      }
      throw error;
    } finally {
      replica.destroy();
      await connection.disconnect({ unloadImmediately: false });
    }
  }

  /** Refuses a change to a sticky that another person holds. It runs after the last await of a write. */
  function refuseHeld(canvasId: string, stickyId: string, context: RestContext): void {
    const holder = options.lockOf?.(canvasId, stickyId);
    if (holder && holder.id !== context.subject) throw new LockedSticky(holder.name);
  }

  async function run(
    request: IncomingMessage,
    operation: Operation,
    canvasId: string,
    stickyId: string | undefined,
    context: RestContext,
    recheck: () => Promise<void>,
    historyQuery: HistoryQuery | undefined,
    kind: StickyKind | undefined,
    chatQuery: ChatQuery | undefined,
    imageQuery: ServerImageRequest | undefined,
    reportFormat: ReportFormat | undefined,
    compareQuery: { from: string; to: string } | undefined,
    searchQuery?: SearchQuery,
  ): Promise<Reply> {
    const id = stickyId ?? "";
    /** Reads a stored snapshot of this canvas, or answers 404. */
    async function storedSnapshot(snapshotId: string): Promise<StoredSnapshot> {
      if (!options.snapshotStore) throw new Error("snapshot store missing");
      const found = await options.snapshotStore.get(canvasId, snapshotId);
      if (!found) throw new ApiError(404, "snapshot-not-found");
      return found;
    }
    /** Opens a stored snapshot as a board document for one view, then lets it go. */
    async function withSnapshot<T>(snapshot: StoredSnapshot, view: (doc: Y.Doc) => T | Promise<T>): Promise<T> {
      const doc = loadSnapshot(snapshot.state);
      try {
        return await view(doc);
      } finally {
        doc.destroy();
      }
    }
    switch (operation) {
      case "listSnapshots": {
        if (!options.snapshotStore) throw new Error("snapshot store missing");
        const snapshots = await options.snapshotStore.list(canvasId);
        return { status: 200, body: { snapshots: snapshots.map((snapshot) => snapshotView(snapshot, context)) } };
      }
      case "saveSnapshot": {
        const store = options.snapshotStore;
        if (!store) throw new Error("snapshot store missing");
        const named = await readSnapshotBody(request);
        await recheck();
        const saver = { kind: context.kind, subject: context.subject, name: context.name };
        const snapshot = await read(canvasId, context, (doc) => {
          const step = readWorkshop(doc).step;
          const name = named ?? (step === null ? "Snapshot" : stepName(step));
          return snapshotOf(doc, { canvasId, name, automatic: false, createdBy: saver });
        });
        if (snapshot.state.length > MAX_SNAPSHOT_BYTES) throw new ApiError(409, "snapshot-too-large");
        const result = await store.create(snapshot);
        if (!result.ok) throw new ApiError(409, "snapshot-limit");
        options.onSnapshot?.(canvasId, result.snapshot);
        return { status: 201, body: snapshotView(result.snapshot, context) };
      }
      case "getSnapshot": {
        const snapshot = await storedSnapshot(id);
        const board = await withSnapshot(snapshot, (doc) => ({
          name: nameOf(doc),
          stickies: withReactions(doc, listStickies(doc)),
          lanes: listLanes(doc),
          frames: listFrames(doc),
          connectors: listConnectors(doc),
        }));
        return { status: 200, body: { snapshot: snapshotView(snapshot, context), board } };
      }
      case "deleteSnapshot": {
        if (!options.snapshotStore) throw new Error("snapshot store missing");
        const snapshot = await storedSnapshot(id);
        if (!snapshotView(snapshot, context).canDelete) throw new ApiError(403, "forbidden");
        await recheck();
        await options.snapshotStore.remove(canvasId, id);
        return { status: 204 };
      }
      case "compareSnapshots": {
        if (!compareQuery) throw new Error("compare query missing");
        const from = await storedSnapshot(compareQuery.from);
        const to = await storedSnapshot(compareQuery.to);
        const before = await withSnapshot(from, listStickies);
        const after = await withSnapshot(to, listStickies);
        return {
          status: 200,
          body: { from: snapshotView(from, context), to: snapshotView(to, context), changes: diffStickies(before, after) },
        };
      }
      case "getSnapshotImage": {
        if (!imageQuery) throw new Error("image query missing");
        if (options.imageLimiter && !options.imageLimiter.take(context.subject)) throw new ApiError(429, "rate-limited");
        const snapshot = await storedSnapshot(id);
        const input = await withSnapshot(snapshot, boardImageInputOf);
        return await imageReply(input, imageQuery);
      }
      case "getSnapshotReport": {
        if (!reportFormat) throw new Error("report format missing");
        const snapshot = await storedSnapshot(id);
        const report = await withSnapshot(snapshot, (doc) => buildBoardReport(doc, { exportedAt: new Date(snapshot.createdAt) }));
        return reportReply(report, reportFormat);
      }
      case "exportSnapshot": {
        const snapshot = await storedSnapshot(id);
        return { status: 200, body: await withSnapshot(snapshot, (doc) => serialiseCanvas(exportCanvas(doc, canvasId))) };
      }
      case "getSnapshotState": {
        const snapshot = await storedSnapshot(id);
        return { status: 200, body: snapshot.state, contentType: "application/octet-stream" };
      }
      case "listPresence": {
        if (!options.listPresence) throw new Error("presence registry missing");
        return { status: 200, body: { actors: options.listPresence(canvasId) } };
      }
      case "listHistory": {
        if (!options.historyStore || !historyQuery) throw new Error("history store missing");
        const { before, limit } = historyQuery;
        return { status: 200, body: await options.historyStore.page(canvasId, before, limit) };
      }
      case "sendChat": {
        const input = await readChatBody(request);
        if (!options.chat) throw new ApiError(503, "proximity-unavailable");
        const { chat } = options;
        await recheck();
        const actor = { kind: context.kind, id: context.actor.id, name: context.name };
        return { status: 201, body: await chatCall(() => chat.send(canvasId, actor, input)) };
      }
      case "getProximityTicket": {
        if (!options.proximity) throw new ApiError(503, "proximity-unavailable");
        const space = spaceOf(canvasId);
        let ticket: ProximityTicket;
        try {
          // The person's id comes from the checked token, never from the request.
          ticket = await options.proximity.ticket(space, context.subject);
        } catch (error) {
          if (!(error instanceof ProximityFault)) throw error;
          throw new ApiError(error.code === "rate-limited" ? 429 : 503, error.code);
        }
        // Access may have ended while the ticket came, after its removal ran. Then nobody gets the ticket.
        await recheck();
        return { status: 201, body: { url: options.proximity.publicUrl, space, ...ticket } };
      }
      case "getTutorialProgress": {
        if (!options.tutorialProgressStore) throw new Error("tutorial progress store missing");
        const record = await options.tutorialProgressStore.get(canvasId, context.subject);
        return record === null ? { status: 204 } : { status: 200, body: record };
      }
      case "putTutorialProgress": {
        if (!options.tutorialProgressStore) throw new Error("tutorial progress store missing");
        // The check runs before the body read, so a refused write costs no parse and no query (ADR-0049).
        if (options.progressLimiter && !options.progressLimiter.take(`${canvasId}\n${context.subject}`)) {
          throw new ApiError(429, "rate-limited");
        }
        const record = await readProgressBody(request);
        await recheck();
        // The subject comes from the verified token. No path or body names one.
        await options.tutorialProgressStore.put(canvasId, context.subject, record);
        return { status: 204 };
      }
      case "listChat": {
        if (!chatQuery) throw new Error("chat query missing");
        if (!options.chat) throw new ApiError(503, "proximity-unavailable");
        const { chat } = options;
        return { status: 200, body: await chatCall(() => chat.list(canvasId, chatQuery.after, chatQuery.near)) };
      }
      case "listStickies": {
        const stickies = await read(canvasId, context, (doc) => withReactions(doc, listStickies(doc)));
        return { status: 200, body: kind === undefined ? stickies : stickies.filter((s) => s.kind === kind) };
      }
      case "getWorkshop":
        return { status: 200, body: await read(canvasId, context, workshopView) };
      case "getFormat":
        return { status: 200, body: { format: await read(canvasId, context, formatOf) } };
      case "getPhase":
        return { status: 200, body: { phase: await read(canvasId, context, formatOf) } };
      case "setFormat":
      case "setPhase": {
        const key = operation === "setFormat" ? "format" : "phase";
        const format = await readFormatBody(request, key);
        // setFormat writes nothing when the format matches, so the diff is then empty and passes.
        await write(canvasId, context, recheck, "invalid-body", (doc) => setFormat(doc, format));
        return { status: 200, body: { [key]: format } };
      }
      case "getName":
        return { status: 200, body: { name: await read(canvasId, context, nameOf) } };
      case "setName": {
        const name = await readNameBody(request);
        // setCanvasName writes nothing when the name matches, so the diff is then empty and passes.
        await write(canvasId, context, recheck, "invalid-name", (doc) => setCanvasName(doc, name));
        return { status: 200, body: { name } };
      }
      case "getSticky": {
        const sticky = await read(canvasId, context, (doc) => {
          const found = findSticky(doc, id);
          return found && withReactions(doc, [found])[0];
        });
        if (!sticky) throw new ApiError(404, "sticky-not-found");
        return { status: 200, body: sticky };
      }
      case "addSticky": {
        const input = parseSticky(parseStickyInput, await readStickyBody(request));
        // addSticky writes the whole sticky map at once and sets the id and createdAt.
        // The caller is the author, so an agent's sticky names its token (ADR-0191).
        const sticky = await write(canvasId, context, recheck, "invalid-sticky", (doc) =>
          addSticky(doc, { ...input, author: context.subject }),
        );
        return { status: 201, body: sticky };
      }
      case "addStickyBatch": {
        const batch = await readBatchBody(request);
        // The route check took one write. The rest of the batch takes its share now, before any write.
        const objects = batch.stickies.length + batch.lanes.length + batch.frames.length + batch.connectors.length;
        const writes = Math.ceil(objects / BATCH_STICKIES_PER_WRITE);
        for (let taken = 1; taken < writes; taken += 1) {
          if (!options.callLimiter.take(context.subject, true)) throw new ApiError(429, "rate-limited");
        }
        const id = randomUUID();
        // The layout reads the replica, so the batch lands right of the live board's events and below its lanes.
        // One replica change gives one diff, so every client gets the whole batch in one update (ADR-0197).
        const added = await write(canvasId, context, recheck, "invalid-batch", (doc) =>
          objectWrite("invalid-batch", () => applyStickyBatch(doc, batch, { author: context.subject, batch: id })),
        );
        return { status: 201, body: { batch: id, ...added } };
      }
      case "addPivotalEvent": {
        const input = parseSticky(parsePivotalInput, await readStickyBody(request));
        const id = randomUUID();
        const added = await write(canvasId, context, recheck, "invalid-sticky", (doc) => {
          try {
            return addPivotalEvent(doc, input, { author: context.subject, batch: id });
          } catch (error) {
            if (error instanceof PivotalPlaceError) throw new ApiError(error.code === "sticky-not-found" ? 404 : 400, error.code);
            throw error;
          }
        });
        return { status: 201, body: { batch: id, ...added } };
      }
      case "arrangeBoard": {
        await readArrangeBody(request);
        // The tidy runs on the replica, so every client gets the whole layout in one update (ADR-0197).
        // Its moves join one batch, so a person undoes the tidy as one step (ADR-0202).
        const id = randomUUID();
        const counts = await write(canvasId, context, recheck, "invalid-body", (doc) =>
          arrangeBoard(doc, { author: context.subject, batch: id }),
        );
        return { status: 200, body: counts };
      }
      case "layoutItems": {
        const { ids, action } = await readLayoutBody(request);
        // The moves run on the replica in one transaction, so every client gets them in one update.
        // An id the canvas does not hold is skipped.
        const moved = await write(canvasId, context, recheck, "invalid-layout", (doc) => applyLayout(doc, ids, action));
        return { status: 200, body: { moved } };
      }
      case "updateSticky": {
        const patch = parseSticky(parseStickyPatch, await readStickyBody(request));
        const sticky = await write(canvasId, context, recheck, "invalid-sticky", (doc) => {
          const key = findSticky(doc, id)?.id;
          if (key !== undefined) refuseHeld(canvasId, key, context);
          if (key === undefined || !updateSticky(doc, key, patch)) throw new ApiError(404, "sticky-not-found");
          return findSticky(doc, id);
        });
        return { status: 200, body: sticky };
      }
      case "deleteSticky":
        await write(canvasId, context, recheck, "invalid-sticky", (doc) => {
          const key = findSticky(doc, id)?.id;
          if (key !== undefined) refuseHeld(canvasId, key, context);
          if (key === undefined || !deleteSticky(doc, key)) throw new ApiError(404, "sticky-not-found");
        });
        return { status: 204 };
      case "listLanes":
        return { status: 200, body: await read(canvasId, context, listLanes) };
      case "addLane": {
        const input = await readObjectBody(request, "invalid-lane", parseLaneInput);
        const lane = await write(canvasId, context, recheck, "invalid-lane", (doc) =>
          objectWrite("invalid-lane", () => addLane(doc, input)),
        );
        return { status: 201, body: lane };
      }
      case "updateLane": {
        const patch = await readObjectBody(request, "invalid-lane", parseLanePatch);
        const lane = await write(canvasId, context, recheck, "invalid-lane", (doc) => {
          if (!objectWrite("invalid-lane", () => updateLane(doc, id, patch))) throw new ApiError(404, "lane-not-found");
          return listLanes(doc).find((entry) => entry.id === id);
        });
        return { status: 200, body: lane };
      }
      case "deleteLane":
        await write(canvasId, context, recheck, "invalid-lane", (doc) => {
          if (!deleteLane(doc, id)) throw new ApiError(404, "lane-not-found");
        });
        return { status: 204 };
      case "listFrames":
        return { status: 200, body: await read(canvasId, context, listFrames) };
      case "addFrame": {
        const input = await readObjectBody(request, "invalid-frame", parseFrameInput);
        const frame = await write(canvasId, context, recheck, "invalid-frame", (doc) =>
          objectWrite("invalid-frame", () => addFrame(doc, input)),
        );
        return { status: 201, body: frame };
      }
      case "updateFrame": {
        const patch = await readObjectBody(request, "invalid-frame", parseFramePatch);
        const frame = await write(canvasId, context, recheck, "invalid-frame", (doc) => {
          if (!objectWrite("invalid-frame", () => updateFrame(doc, id, patch))) throw new ApiError(404, "frame-not-found");
          return listFrames(doc).find((entry) => entry.id === id);
        });
        return { status: 200, body: frame };
      }
      case "deleteFrame":
        await write(canvasId, context, recheck, "invalid-frame", (doc) => {
          if (!deleteFrame(doc, id)) throw new ApiError(404, "frame-not-found");
        });
        return { status: 204 };
      case "listConnectors":
        return { status: 200, body: await read(canvasId, context, listConnectors) };
      case "addConnector": {
        const input = await readConnectorBody(request, parseConnectorInput);
        const connector = await write(canvasId, context, recheck, "invalid-connector", (doc) => {
          // A path id is lower case. An import before ADR-0077 may hold an upper-case key.
          // An end that names no sticky may name an item (ADR-0243).
          const from = findSticky(doc, input.from)?.id ?? input.from;
          const to = findSticky(doc, input.to)?.id ?? input.to;
          return connectorWrite(() => addConnector(doc, { ...input, from, to }));
        });
        return { status: 201, body: connector };
      }
      case "updateConnector": {
        const patch = await readConnectorBody(request, parseConnectorPatch);
        const connector = await write(canvasId, context, recheck, "invalid-connector", (doc) => {
          if (!connectorWrite(() => updateConnector(doc, id, patch))) throw new ApiError(404, "connector-not-found");
          return listConnectors(doc).find((entry) => entry.id === id);
        });
        return { status: 200, body: connector };
      }
      case "deleteConnector":
        await write(canvasId, context, recheck, "invalid-connector", (doc) => {
          if (!deleteConnector(doc, id)) throw new ApiError(404, "connector-not-found");
        });
        return { status: 204 };
      case "listItems":
        return { status: 200, body: await read(canvasId, context, listItems) };
      case "addItem": {
        const input = await readItemBody(request, parseItemInput);
        // The caller is the author, so an agent's item names its token, as a sticky does (ADR-0191).
        const item = await write(canvasId, context, recheck, "invalid-item", (doc) =>
          itemWrite(() => addItem(doc, input, { author: context.subject })),
        );
        return { status: 201, body: item };
      }
      case "updateItem": {
        const patch = await readItemBody(request, parseItemPatch);
        const item = await write(canvasId, context, recheck, "invalid-item", (doc) => {
          if (!itemWrite(() => updateItem(doc, id, patch))) throw new ApiError(404, "item-not-found");
          return getItem(doc, id);
        });
        return { status: 200, body: item };
      }
      case "deleteItem":
        await write(canvasId, context, recheck, "invalid-item", (doc) => {
          if (deleteItems(doc, [id]) === 0) throw new ApiError(404, "item-not-found");
        });
        return { status: 204 };
      case "searchBoard": {
        if (!searchQuery) throw new Error("search query missing");
        return { status: 200, body: await read(canvasId, context, (doc) => searchBoard(doc, searchQuery)) };
      }
      case "listTags":
        return { status: 200, body: { tags: await read(canvasId, context, listTags) } };
      case "uploadFile": {
        if (!options.fileStore) throw new ApiError(503, "files-unavailable");
        const { name, kind } = parseUploadQuery(request.url ?? "");
        const bytes = await readUpload(request);
        let stored: Omit<NewBoardFile, "canvasId" | "createdBy" | "name" | "kind">;
        if (kind === "image") {
          try {
            const image = checkImage(bytes);
            stored = { mediaType: image.type, width: image.width, height: image.height, bytes: image.bytes };
          } catch (error) {
            if (error instanceof UnsupportedImage) throw new ApiError(415, "unsupported-type");
            throw error;
          }
        } else {
          stored = { mediaType: "application/octet-stream", width: null, height: null, bytes };
        }
        await recheck();
        const created = await options.fileStore.create({ ...stored, canvasId, name, kind, createdBy: { kind: context.kind, subject: context.subject } });
        if (!created.ok) throw new ApiError(409, "files-full");
        return { status: 201, body: created.file };
      }
      case "getFile": {
        if (!options.fileStore) throw new ApiError(503, "files-unavailable");
        const file = await options.fileStore.get(canvasId, id);
        if (!file) throw new ApiError(404, "file-not-found");
        const { bytes, ...meta } = file;
        return { status: 200, body: bytes, contentType: meta.mediaType, headers: fileHeaders(meta) };
      }
      case "addLink": {
        let body: unknown;
        try {
          body = await readJsonBody(request, MAX_STICKY_BODY_BYTES);
        } catch (error) {
          if (error instanceof ApiError && error.code !== "body-too-large") throw new BrokenRule("invalid-body", "body is not JSON");
          throw error;
        }
        const link = parseLinkBody(body);
        let preview: LinkPreview = {};
        let imageId: string | undefined;
        try {
          const found = await (options.fetchLinkPreview ?? ((url: string) => fetchLinkPreview(url)))(link.url);
          preview = found.preview;
          // The preview image lands as a checked board file, so no viewer contacts the site (ADR-0253).
          if (found.image && options.fileStore) {
            const image = checkImage(found.image);
            const created = await options.fileStore.create({
              canvasId,
              kind: "image",
              mediaType: image.type,
              name: "preview",
              width: image.width,
              height: image.height,
              createdBy: { kind: context.kind, subject: context.subject },
              bytes: image.bytes,
            });
            if (created.ok) imageId = created.file.id;
          }
        } catch (error) {
          // A refused or failed fetch still adds the card, with the host as its title. The log holds the code only.
          log({ event: "link-preview", canvasId, reason: error instanceof LinkFetchError ? error.code : error instanceof UnsupportedImage ? "bad-image" : "failed" });
        }
        const input = {
          type: "link" as const,
          url: link.url,
          x: link.x,
          y: link.y,
          ...(link.width !== undefined ? { width: link.width } : {}),
          ...(preview.title ? { title: preview.title } : {}),
          ...(preview.description ? { description: preview.description } : {}),
          ...(preview.site ? { site: preview.site } : {}),
          ...(imageId ? { image: imageId } : {}),
        };
        const item = await write(canvasId, context, recheck, "invalid-item", (doc) => itemWrite(() => addItem(doc, input, { author: context.subject })));
        return { status: 201, body: item };
      }
      case "addLineStickies": {
        let body: unknown;
        try {
          body = await readJsonBody(request, MAX_BATCH_BODY_BYTES);
        } catch (error) {
          if (error instanceof ApiError && error.code !== "body-too-large") throw new BrokenRule("invalid-body", "body is not JSON");
          throw error;
        }
        const lines = parseLinesBody(body);
        const items = await write(canvasId, context, recheck, "invalid-item", (doc) =>
          itemWrite(() => {
            try {
              return addLineStickies(doc, lines.text, { x: lines.x, y: lines.y }, { ...(lines.color ? { color: lines.color } : {}), marks: { author: context.subject } });
            } catch (error) {
              if (error instanceof ItemsFullError) throw new ApiError(409, "items-full");
              throw error;
            }
          }),
        );
        return { status: 201, body: { items } };
      }
      case "getBoardImage": {
        if (!imageQuery) throw new Error("image query missing");
        if (options.imageLimiter && !options.imageLimiter.take(context.subject)) throw new ApiError(429, "rate-limited");
        // The live board and a snapshot share one input builder, so both draw alike (ADR-0210).
        const input = await read(canvasId, context, boardImageInputOf);
        return await imageReply(input, imageQuery);
      }
      case "getBoardReport": {
        if (!reportFormat) throw new Error("report format missing");
        const report = await read(canvasId, context, (doc) => buildBoardReport(doc));
        return reportReply(report, reportFormat);
      }
      case "exportCanvas":
        return {
          status: 200,
          body: await read(canvasId, context, (doc) => serialiseCanvas(exportCanvas(doc, canvasId))),
        };
      case "importCanvas": {
        let file;
        try {
          file = parseCanvasJson(await readCanvasFile(request));
        } catch (error) {
          if (error instanceof CanvasJsonError) throw new ApiError(400, "invalid-canvas-file");
          throw error;
        }
        const { added, skipped } = await write(canvasId, context, recheck, "invalid-canvas-file", (doc) =>
          importCanvas(doc, file),
        );
        return { status: 200, body: { imported: added, skipped } };
      }
    }
  }

  function send(
    response: ServerResponse,
    reply: Reply,
    headers: Record<string, string>,
  ): void {
    if (reply.body === undefined) {
      response.writeHead(reply.status, headers);
      response.end();
      return;
    }
    if (reply.body instanceof Uint8Array) {
      response.writeHead(reply.status, {
        ...headers,
        "Content-Type": reply.contentType ?? "application/octet-stream",
        "Cache-Control": "no-store",
        ...reply.headers,
      });
      response.end(reply.body);
      return;
    }
    const text = typeof reply.body === "string" ? reply.body : JSON.stringify(reply.body);
    response.writeHead(reply.status, { ...headers, "Content-Type": reply.contentType ?? "application/json" });
    response.end(text);
  }

  return async (request, response) => {
    const path = (request.url ?? "").split("?")[0] ?? "";
    // A preflight or an unknown method passes on to the sharing API, which answers both.
    const matched = matchCanvasRoute(request.method ?? "", path);
    if (!matched) return false;
    const { route } = matched;

    const origin = request.headers.origin;
    if (!options.isAllowedOrigin(origin, allowedOrigins)) {
      // Never log the header value: a foreign page chose it.
      log({ event: "rejected", route: route.operation, reason: "origin" });
      send(response, { status: 403, body: { error: "origin" } }, {});
      return true;
    }
    const cors: Record<string, string> =
      origin === undefined ? {} : { "Access-Control-Allow-Origin": origin, Vary: "Origin" };

    let canvasId: string | undefined;
    try {
      const rawCanvasId = decode(matched.rawCanvasId);
      if (!CANVAS_ID_PATTERN.test(rawCanvasId)) throw new ApiError(400, "invalid-body");
      canvasId = rawCanvasId;
      let stickyId: string | undefined;
      if (matched.rawStickyId !== undefined) {
        stickyId = decode(matched.rawStickyId);
        if (!UUID_PATTERN.test(stickyId)) throw new ApiError(400, "invalid-body");
        stickyId = stickyId.toLowerCase();
      }
      // A bad query gets its answer before any store read.
      const historyQuery =
        route.operation === "listHistory" ? parseHistoryQuery(request.url ?? "") : undefined;
      const kind = route.operation === "listStickies" ? parseKindQuery(request.url ?? "") : undefined;
      const chatQuery = route.operation === "listChat" ? parseChatQuery(request.url ?? "") : undefined;
      const imageQuery =
        route.operation === "getBoardImage" || route.operation === "getSnapshotImage" ? parseImageQuery(request.url ?? "") : undefined;
      const reportFormat =
        route.operation === "getBoardReport" || route.operation === "getSnapshotReport" ? parseReportQuery(request.url ?? "") : undefined;
      const compareQuery = route.operation === "compareSnapshots" ? parseCompareQuery(request.url ?? "") : undefined;
      const searchQuery = route.operation === "searchBoard" ? parseSearchQuery(request.url ?? "") : undefined;

      const checkedId = canvasId;
      // Every 403 check runs before presence, so a refused call marks no presence (ADR-0134).
      const { caller, role } = await requireAccess(request, route, checkedId, true);
      // Access can change while the body arrives, so each write checks again (ADR-0149).
      const recheck = async (): Promise<void> => {
        await requireAccess(request, route, checkedId, false);
      };
      options.onCall?.(canvasId, caller);
      const context: RestContext = {
        source: "rest",
        kind: caller.kind,
        subject: caller.subject,
        name: callerName(caller),
        role,
        actor: { kind: caller.kind, id: caller.kind === "agent" ? caller.tokenId : caller.subject },
      };
      send(
        response,
        await run(request, route.operation, canvasId, stickyId, context, recheck, historyQuery, kind, chatQuery, imageQuery, reportFormat, compareQuery, searchQuery),
        cors,
      );
    } catch (error) {
      if (error instanceof ApiError) {
        if (!(error instanceof RefusedWrite)) {
          // The route, the canvas, and the code only. Never the body or the token.
          log({
            event: "rejected",
            route: route.operation,
            ...(canvasId !== undefined ? { canvasId } : {}),
            reason: error.code,
          });
        }
        const answer =
          error instanceof LockedSticky
            ? { error: error.code, heldBy: error.heldBy }
            : error instanceof BrokenRule
              ? { error: error.code, reason: error.reason }
              : { error: error.code };
        if (error.code === "body-too-large" || error.code === "file-too-large") await refuseUpload(request, response, error.status, answer, cors);
        else send(response, { status: error.status, body: answer }, cors);
      } else {
        // A store has logged its own storage-error code.
        log({ event: "api-error", route: route.operation, ...(canvasId !== undefined ? { canvasId } : {}) });
        send(response, { status: 500, body: { error: "server-error" } }, cors);
      }
    }
    return true;
  };
}
