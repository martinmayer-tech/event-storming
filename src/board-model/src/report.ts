/**
 * The wrap-up report of a board (ADR-0208): the timeline, the pivotal events and the stretches between
 * them, the hotspots and opportunities with their events, the vote results, the reactions, the glossary,
 * the format guide, and the wrap-up check. It writes Markdown for people and CSV for spreadsheets and
 * trackers. The app and the server both build it from the board document, so both read the same.
 */
import type * as Y from "yjs";
import { listFrames, listLanes, listStickyConnectors, type Frame, type Lane } from "./boardObjects";
import { eventLinkHolds } from "./denseLayout";
import { formatGuideOf, type FormatGuide } from "./formatGuide";
import { STICKY_STYLES } from "./image/stickyStyles";
import { isAgentAuthor, shownAuthor, AGENT_NAME_PREFIX } from "./image/badgeLook";
import { FORMAT_LABELS, STICKY_KINDS, formatOf, listStickies, nameOf, type Format, type Sticky, type StickyKind } from "./index";
import { reactionCounts } from "./reactions";
import { peopleOf, reactionsHidden, readWorkshop, tallyVotes, voterCount, wrapUpChecks, type WrapUpChecks } from "./workshop";

/** One sticky as the report lists it, with the names of its lane, frame, author, and event. */
export type ReportSticky = {
  id: string;
  kind: StickyKind;
  text: string;
  note: string | null;
  lane: string | null;
  frame: string | null;
  author: string | null;
  /** The text of the event a hotspot, opportunity, or other sticky belongs to, when it has one. */
  event: string | null;
  pivotal: boolean;
  validated: boolean;
  resolved: boolean;
  rephrase: boolean;
  /** The votes of a revealed vote. Null while no vote shows its results. */
  votes: number | null;
  /** The emoji counts, most first. Empty while the facilitator hides the reactions. */
  reactions: { emoji: string; count: number }[];
  x: number;
  y: number;
};

export type ReportVote =
  | { state: "none" }
  | { state: "open"; voters: number; votesEach: number }
  | { state: "revealed"; voters: number; votesEach: number; results: { sticky: ReportSticky; votes: number }[] };

export type BoardReport = {
  name: string;
  format: Format;
  formatLabel: string;
  exportedAt: string;
  counts: Partial<Record<StickyKind, number>>;
  total: number;
  /** The domain events of each lane, top to bottom, left to right. A null name holds the events outside every lane. */
  timeline: { lane: string | null; events: ReportSticky[] }[];
  pivotal: ReportSticky[];
  /** The stretches of the flow between pivotal events, left to right. Empty with no pivotal event. */
  stretches: { from: string | null; to: string | null; events: ReportSticky[] }[];
  hotspots: ReportSticky[];
  opportunities: ReportSticky[];
  vote: ReportVote;
  /** The stickies with reactions, most reacted first. Null while the facilitator hides them. */
  reactions: ReportSticky[] | null;
  glossary: { term: string; definition: string; note: string | null }[];
  guide: FormatGuide;
  wrapUp: WrapUpChecks;
  /** Every sticky in reading order: top to bottom by lane, then left to right. */
  stickies: ReportSticky[];
};

const byPosition = (a: Sticky, b: Sticky) => a.x - b.x || a.y - b.y || a.createdAt - b.createdAt;

/** The first lane, top to bottom, whose band holds a sticky's top edge, as the board summary reads it. */
function laneFinder(lanes: readonly Lane[]): (sticky: Sticky) => Lane | undefined {
  const sorted = [...lanes].sort((a, b) => a.y - b.y || a.createdAt - b.createdAt);
  return (sticky) => sorted.find((lane) => sticky.y >= lane.y && sticky.y < lane.y + lane.height);
}

function frameFinder(frames: readonly Frame[]): (sticky: Sticky) => Frame | undefined {
  return (sticky) =>
    frames.find((frame) => sticky.x >= frame.x && sticky.x <= frame.x + frame.width && sticky.y >= frame.y && sticky.y <= frame.y + frame.height);
}

/** The name a report shows for an author: a person's name, or "Agent: " and the token name. */
function authorName(author: string | undefined, names: ReadonlyMap<string, string>): string | null {
  const shown = shownAuthor(author, names);
  if (shown === null) return null;
  return isAgentAuthor(author) && !/^Agent(\s|$)/.test(shown) ? `${AGENT_NAME_PREFIX}${shown}` : shown;
}

/** Builds the report of a board document. It reads the board and never changes it. */
export function buildBoardReport(doc: Y.Doc, options: { exportedAt?: Date } = {}): BoardReport {
  const stickies = listStickies(doc);
  const lanes = listLanes(doc);
  const frames = listFrames(doc);
  const connectors = listStickyConnectors(doc);
  const names = peopleOf(doc);
  const workshop = readWorkshop(doc);
  const format = formatOf(doc);
  const laneOf = laneFinder(lanes);
  const frameOf = frameFinder(frames);
  const byId = new Map(stickies.map((sticky) => [sticky.id, sticky]));
  const events = stickies.filter((sticky) => sticky.kind === "domain-event").sort(byPosition);
  const revealed = workshop.vote?.state === "revealed";
  const votes = new Map(revealed ? tallyVotes(doc).map((result) => [result.id, result.votes] as const) : []);
  const reactions = reactionCounts(doc);
  const hidden = reactionsHidden(workshop);

  // A sticky belongs to the event a connector joins it to, else the event its batch linked it to while
  // it stays in that column (ADR-0202), else the nearest event by x in its lane band.
  const eventOf = (sticky: Sticky): Sticky | null => {
    if (sticky.kind === "domain-event") return null;
    for (const connector of connectors) {
      const other = connector.from === sticky.id ? connector.to : connector.to === sticky.id ? connector.from : undefined;
      const target = other === undefined ? undefined : byId.get(other);
      if (target?.kind === "domain-event") return target;
    }
    const linked = sticky.event === undefined ? undefined : byId.get(sticky.event);
    if (linked?.kind === "domain-event" && eventLinkHolds(sticky, linked)) return linked;
    if (sticky.kind === "glossary" || sticky.kind === "label") return null;
    const band = laneOf(sticky);
    let best: Sticky | null = null;
    for (const event of events) {
      if (laneOf(event) !== band) continue;
      if (!best || Math.abs(event.x - sticky.x) < Math.abs(best.x - sticky.x)) best = event;
    }
    return best;
  };

  const rows = new Map<string, ReportSticky>();
  for (const sticky of stickies) {
    const counts = reactions.get(sticky.id) ?? {};
    rows.set(sticky.id, {
      id: sticky.id,
      kind: sticky.kind,
      text: sticky.text,
      note: sticky.note ?? null,
      lane: laneOf(sticky)?.name ?? null,
      frame: frameOf(sticky)?.name ?? null,
      author: authorName(sticky.author, names),
      event: eventOf(sticky)?.text ?? null,
      pivotal: sticky.kind === "domain-event" && sticky.pivotal === true,
      validated: sticky.validated === true,
      resolved: sticky.resolved === true,
      rephrase: sticky.rephrase === true,
      votes: revealed ? (votes.get(sticky.id) ?? 0) : null,
      reactions: Object.entries(counts)
        .map(([emoji, count]) => ({ emoji, count }))
        .sort((a, b) => b.count - a.count),
      x: sticky.x,
      y: sticky.y,
    });
  }
  const row = (sticky: Sticky) => rows.get(sticky.id)!;

  const sortedLanes = [...lanes].sort((a, b) => a.y - b.y || a.createdAt - b.createdAt);
  const timeline: BoardReport["timeline"] = sortedLanes.map((lane) => ({
    lane: lane.name,
    events: events.filter((event) => laneOf(event) === lane).map(row),
  }));
  const outside = events.filter((event) => laneOf(event) === undefined).map(row);
  if (outside.length > 0 || timeline.length === 0) timeline.push({ lane: null, events: outside });

  const pivotal = events.filter((event) => event.pivotal === true);
  const stretches: BoardReport["stretches"] = [];
  if (pivotal.length > 0) {
    const plain = events.filter((event) => event.pivotal !== true);
    const edges = [-Infinity, ...pivotal.map((event) => event.x), Infinity];
    for (let index = 0; index < edges.length - 1; index += 1) {
      const start = edges[index]!;
      const end = edges[index + 1]!;
      stretches.push({
        from: index === 0 ? null : pivotal[index - 1]!.text,
        to: index === pivotal.length ? null : pivotal[index]!.text,
        events: plain.filter((event) => event.x >= start && event.x < end).map(row),
      });
    }
  }

  const of = (kind: StickyKind) => stickies.filter((sticky) => sticky.kind === kind).sort(byPosition).map(row);
  const hotspots = of("hotspot").sort((a, b) => Number(a.resolved) - Number(b.resolved));

  let vote: ReportVote = { state: "none" };
  if (workshop.vote) {
    const voters = voterCount(doc);
    vote =
      workshop.vote.state === "open"
        ? { state: "open", voters, votesEach: workshop.vote.votesEach }
        : {
            state: "revealed",
            voters,
            votesEach: workshop.vote.votesEach,
            results: tallyVotes(doc).map((result) => ({ sticky: rows.get(result.id)!, votes: result.votes })),
          };
  }

  const total = (entry: ReportSticky) => entry.reactions.reduce((sum, reaction) => sum + reaction.count, 0);
  const reacted = hidden
    ? null
    : [...rows.values()].filter((entry) => total(entry) > 0).sort((a, b) => total(b) - total(a) || a.x - b.x || a.y - b.y);

  const glossary = stickies
    .filter((sticky) => sticky.kind === "glossary")
    .sort((a, b) => a.text.localeCompare(b.text, "en-GB"))
    .map((sticky) => ({ ...splitTerm(sticky.text), note: sticky.note ?? null }));

  const counts: Partial<Record<StickyKind, number>> = {};
  for (const sticky of stickies) counts[sticky.kind] = (counts[sticky.kind] ?? 0) + 1;

  // Reading order: by lane top to bottom, the stickies outside lanes last, then left to right.
  const laneRank = (sticky: Sticky) => {
    const lane = laneOf(sticky);
    return lane === undefined ? sortedLanes.length : sortedLanes.indexOf(lane);
  };
  const ordered = [...stickies].sort((a, b) => laneRank(a) - laneRank(b) || byPosition(a, b)).map(row);

  return {
    name: nameOf(doc),
    format,
    formatLabel: FORMAT_LABELS[format],
    exportedAt: (options.exportedAt ?? new Date()).toISOString(),
    counts,
    total: stickies.length,
    timeline,
    pivotal: pivotal.map(row),
    stretches,
    hotspots,
    opportunities: of("opportunity"),
    vote,
    reactions: reacted,
    glossary,
    guide: formatGuideOf(doc),
    wrapUp: wrapUpChecks(doc),
    stickies: ordered,
  };
}

/** Splits a glossary sticky into its term and definition: at its first line end, else its first colon. */
export function splitTerm(text: string): { term: string; definition: string } {
  const trimmed = text.trim();
  const line = trimmed.indexOf("\n");
  if (line > 0) return { term: trimmed.slice(0, line).trim(), definition: trimmed.slice(line + 1).trim() };
  const colon = trimmed.indexOf(":");
  if (colon > 0) return { term: trimmed.slice(0, colon).trim(), definition: trimmed.slice(colon + 1).trim() };
  return { term: trimmed, definition: "" };
}

/**
 * Writes sticky text as one line of plain Markdown. Line ends become spaces, and each mark that could
 * start a link, an image, HTML, code, or emphasis gets a backslash, so people's text never turns into
 * markup in the report.
 */
export function markdownText(text: string): string {
  return text
    .replace(/[\p{Cc}\u2028\u2029]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/&/g, "&amp;")
    .replace(/[\\`*_[\]<>|~#]/g, (mark) => `\\${mark}`);
}

const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

/** The count words of each kind, one and many, for the opening line. */
const KIND_COUNTS: Readonly<Record<StickyKind, readonly [string, string]>> = {
  "domain-event": ["domain event", "domain events"],
  command: ["command", "commands"],
  actor: ["actor", "actors"],
  policy: ["policy", "policies"],
  "read-model": ["read model", "read models"],
  "external-system": ["external system", "external systems"],
  aggregate: ["aggregate", "aggregates"],
  hotspot: ["hotspot", "hotspots"],
  opportunity: ["opportunity", "opportunities"],
  "value-created": ["value created sticky", "value created stickies"],
  "value-destroyed": ["value destroyed sticky", "value destroyed stickies"],
  label: ["label", "labels"],
  glossary: ["glossary term", "glossary terms"],
};

function kindName(kind: StickyKind): string {
  return STICKY_STYLES[kind].name;
}

/** The marks of one sticky in a list line, such as "(pivotal, validated)". */
function marks(entry: ReportSticky): string {
  const list: string[] = [];
  if (entry.pivotal) list.push("pivotal");
  if (entry.validated) list.push("validated");
  if (entry.rephrase) list.push("to rephrase");
  return list.length === 0 ? "" : ` (${list.join(", ")})`;
}

export type ReportImage = { src: string; alt?: string };

/**
 * Writes the report as Markdown. An image, when given, goes under its own heading. The app passes the
 * board picture as a data URL, so the report stays one file.
 */
export function reportMarkdown(report: BoardReport, options: { image?: ReportImage } = {}): string {
  const lines: string[] = [];
  const quote = (entry: ReportSticky) => `"${markdownText(entry.text)}"`;
  const title = markdownText(report.name) || "Board";
  lines.push(`# ${title}`, "");
  const kinds = STICKY_KINDS.filter((kind) => (report.counts[kind] ?? 0) > 0).map((kind) => plural(report.counts[kind] ?? 0, ...KIND_COUNTS[kind]));
  lines.push(
    `A ${report.formatLabel} board, exported ${dates.format(new Date(report.exportedAt))}. It holds ${plural(report.total, "sticky", "stickies")}${kinds.length > 0 ? `: ${kinds.join(", ")}` : ""}.`,
    "",
  );

  const check = report.wrapUp;
  const validated = report.stickies.filter((entry) => entry.kind === "domain-event" && entry.validated).length;
  const open = report.hotspots.filter((entry) => !entry.resolved).length;
  lines.push("## Wrap-up check", "");
  lines.push(
    `- ${check.eventsMet ? "[x]" : "[ ]"} ${plural(check.events, "domain event")}. A two-hour Big Picture session often reaches 100 to 200.`,
    `- ${check.hotspotsMet ? "[x]" : "[ ]"} ${plural(check.hotspots, "hotspot")}, ${open} still open.`,
    `- ${check.systemsMet ? "[x]" : "[ ]"} ${plural(check.systems, "external system")}.`,
    `- ${check.askedMissing ? "[x]" : "[ ]"} Someone asked what is missing.`,
    `- ${validated} of ${plural(check.events, "event")} validated in the walk-through.`,
    "",
  );

  const guide = report.guide;
  lines.push(`## Format guide: ${guide.label}`, "", `${guide.done} of ${plural(guide.steps.length, "step")} done.`, "");
  for (const step of guide.steps) lines.push(`- ${step.done ? "[x]" : "[ ]"} ${step.name}${step.ticked && !step.met ? " (ticked by the owner)" : ""}`);
  if (guide.hints.length > 0) {
    lines.push("", "What the board still lacks:", "");
    for (const hint of guide.hints) lines.push(`- ${hint.text}`);
  }
  lines.push("");

  lines.push("## Timeline", "");
  const anyEvents = report.timeline.some((group) => group.events.length > 0);
  if (!anyEvents) lines.push("No domain events yet.", "");
  for (const group of report.timeline) {
    if (report.timeline.length > 1 || group.lane !== null) {
      lines.push(`### ${group.lane === null ? "Outside lanes" : `Lane: ${markdownText(group.lane)}`} (${plural(group.events.length, "event")})`, "");
    }
    if (group.events.length === 0) {
      if (anyEvents) lines.push("No domain events in this lane.", "");
      continue;
    }
    group.events.forEach((entry, index) => lines.push(`${index + 1}. ${markdownText(entry.text)}${marks(entry)}`));
    lines.push("");
  }

  lines.push("## Pivotal events and phases", "");
  if (report.pivotal.length === 0) {
    lines.push("No pivotal event marks a phase yet.", "");
  } else {
    report.pivotal.forEach((entry, index) => lines.push(`${index + 1}. ${markdownText(entry.text)}`));
    lines.push("");
    for (const stretch of report.stretches) {
      const from = stretch.from === null ? null : `"${markdownText(stretch.from)}"`;
      const to = stretch.to === null ? null : `"${markdownText(stretch.to)}"`;
      const heading = from === null ? `Before ${to}` : to === null ? `After ${from}` : `From ${from} to ${to}`;
      lines.push(`### ${heading} (${plural(stretch.events.length, "event")})`, "");
      if (stretch.events.length === 0) lines.push("No events in this stretch.");
      for (const entry of stretch.events) lines.push(`- ${markdownText(entry.text)}`);
      lines.push("");
    }
  }

  const withEvent = (entry: ReportSticky) => (entry.event === null ? "" : `, at event "${markdownText(entry.event)}"`);
  lines.push(`## Hotspots (${open} open, ${report.hotspots.length - open} resolved)`, "");
  if (report.hotspots.length === 0) lines.push("No hotspots.");
  for (const entry of report.hotspots) lines.push(`- ${entry.resolved ? "[x]" : "[ ]"} ${quote(entry)}${withEvent(entry)}`);
  lines.push("");

  lines.push(`## Opportunities (${report.opportunities.length})`, "");
  if (report.opportunities.length === 0) lines.push("No opportunities.");
  for (const entry of report.opportunities) lines.push(`- ${quote(entry)}${withEvent(entry)}`);
  lines.push("");

  lines.push("## Vote results", "");
  const vote = report.vote;
  if (vote.state === "none") lines.push("No vote shows results now. Results show from the reveal until the facilitator ends the vote.");
  else if (vote.state === "open") lines.push(`A vote is open, with ${plural(vote.voters, "voter")} so far. Its results show once the facilitator reveals them.`);
  else {
    lines.push(`${plural(vote.voters, "person", "people")} voted, with ${plural(vote.votesEach, "vote")} each.`, "");
    if (vote.results.length === 0) lines.push("No hotspot or opportunity got a vote.");
    vote.results.forEach((result, index) =>
      lines.push(`${index + 1}. ${plural(result.votes, "vote")}: ${kindName(result.sticky.kind)} ${quote(result.sticky)}`),
    );
  }
  lines.push("");

  lines.push("## Reactions", "");
  if (report.reactions === null) lines.push("The facilitator hides reactions while the vote runs.");
  else if (report.reactions.length === 0) lines.push("No reactions.");
  else {
    for (const entry of report.reactions) {
      lines.push(`- ${entry.reactions.map((reaction) => `${reaction.emoji} ${reaction.count}`).join(", ")}: ${kindName(entry.kind)} ${quote(entry)}`);
    }
  }
  lines.push("");

  lines.push("## Glossary", "");
  if (report.glossary.length === 0) lines.push("No glossary stickies.");
  for (const entry of report.glossary) {
    const definition = entry.definition === "" ? "" : `: ${markdownText(entry.definition)}`;
    const note = entry.note === null ? "" : ` (${markdownText(entry.note)})`;
    lines.push(`- **${markdownText(entry.term)}**${definition}${note}`);
  }
  lines.push("");

  if (options.image) {
    lines.push("## Board image", "", `![${markdownText(options.image.alt ?? report.name) || "Board"}](${options.image.src})`, "");
  }
  return lines.join("\n");
}

/** The columns of the sticky CSV, in order. */
export const REPORT_CSV_COLUMNS = [
  "id",
  "kind",
  "text",
  "note",
  "lane",
  "frame",
  "author",
  "event",
  "pivotal",
  "validated",
  "resolved",
  "rephrase",
  "votes",
  "reactions",
  "x",
  "y",
] as const;

/**
 * Writes one CSV field. A field that a spreadsheet would read as a formula gets a leading apostrophe,
 * so opening the file runs nothing. A plain number is no formula, so it keeps its sign. A field with a comma, a quote, or a line end goes in quotes.
 */
export function csvField(value: string): string {
  const number = /^-?[0-9]+(?:\.[0-9]+)?$/.test(value);
  const safe = !number && /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return /[",\r\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
}

/** Writes every sticky as one CSV row, in reading order, with CRLF line ends as RFC 4180 asks. */
export function reportCsv(report: BoardReport): string {
  const flag = (on: boolean) => (on ? "yes" : "");
  const lines = [REPORT_CSV_COLUMNS.join(",")];
  for (const entry of report.stickies) {
    const cells = [
      entry.id,
      kindName(entry.kind),
      entry.text,
      entry.note ?? "",
      entry.lane ?? "",
      entry.frame ?? "",
      entry.author ?? "",
      entry.event ?? "",
      flag(entry.pivotal),
      flag(entry.validated),
      flag(entry.resolved),
      flag(entry.rephrase),
      entry.votes === null ? "" : String(entry.votes),
      entry.reactions.map((reaction) => `${reaction.emoji} ${reaction.count}`).join("; "),
      String(Math.round(entry.x)),
      String(Math.round(entry.y)),
    ];
    lines.push(cells.map(csvField).join(","));
  }
  return `${lines.join("\r\n")}\r\n`;
}
