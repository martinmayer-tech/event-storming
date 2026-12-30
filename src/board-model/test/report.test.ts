import * as Y from "yjs";
import { describe, expect, it } from "vitest";
import {
  REPORT_CSV_COLUMNS,
  addConnector,
  addFrame,
  addLane,
  addSticky,
  buildBoardReport,
  castVote,
  csvField,
  markdownText,
  reportCsv,
  reportMarkdown,
  revealVote,
  setCanvasName,
  setHideReactions,
  setPersonName,
  splitTerm,
  startVote,
  toggleReaction,
} from "../src/index";

const at = new Date("2026-12-30T10:00:00.000Z");

/** A small Big Picture board: two lanes, two pivotal events, hotspots, a vote, reactions, and a glossary. */
function board() {
  const doc = new Y.Doc();
  setCanvasName(doc, "Returns");
  setPersonName(doc, "alice", "Alice");
  setPersonName(doc, "agent:t1", "Planner");
  const customer = addLane(doc, { name: "Customer", y: 0, height: 400 });
  addLane(doc, { name: "Warehouse", y: 400, height: 400 });
  const placed = addSticky(doc, { text: "Order placed", x: 0, y: 0, author: "alice", validated: true });
  const paid = addSticky(doc, { text: "Payment taken", x: 300, y: 0, pivotal: true });
  const asked = addSticky(doc, { text: "Return asked for", x: 600, y: 0 });
  const shipped = addSticky(doc, { text: "Parcel shipped", x: 900, y: 0, pivotal: true });
  const packed = addSticky(doc, { text: "Parcel packed", x: 800, y: 420, author: "agent:t1" });
  const late = addSticky(doc, { kind: "hotspot", text: "Why are refunds late?", x: 620, y: 200 });
  const fixed = addSticky(doc, { kind: "hotspot", text: "Who pays postage?", x: 20, y: 200, resolved: true });
  const linked = addSticky(doc, { kind: "opportunity", text: "Prepaid labels", x: 50, y: 500 });
  addConnector(doc, { from: linked.id, to: asked.id });
  addSticky(doc, { kind: "glossary", text: "Refund: money back to the card", x: 0, y: 900, note: "within 14 days" });
  addSticky(doc, { kind: "actor", text: "=HYPERLINK(\"x\")", x: 40, y: 120 });
  addFrame(doc, { name: "Refunds", x: 550, y: -50, width: 400, height: 400 });
  toggleReaction(doc, "alice", late.id, "fire");
  toggleReaction(doc, "bob", late.id, "fire");
  toggleReaction(doc, "bob", placed.id, "heart");
  return { doc, customer, placed, paid, asked, shipped, packed, late, fixed, linked };
}

describe("wrap-up report (ADR-0208)", () => {
  it("lists the events per lane in timeline order", () => {
    const { doc } = board();
    const report = buildBoardReport(doc, { exportedAt: at });
    expect(report.name).toBe("Returns");
    expect(report.formatLabel).toBe("Big Picture");
    expect(report.timeline.map((group) => group.lane)).toEqual(["Customer", "Warehouse"]);
    expect(report.timeline[0]!.events.map((event) => event.text)).toEqual(["Order placed", "Payment taken", "Return asked for", "Parcel shipped"]);
    expect(report.timeline[1]!.events.map((event) => event.text)).toEqual(["Parcel packed"]);
    expect(report.stickies[0]!.author).toBe("Alice");
    expect(report.stickies.find((entry) => entry.text === "Parcel packed")!.author).toBe("Agent: Planner");
  });

  it("splits the flow into stretches between pivotal events", () => {
    const report = buildBoardReport(board().doc, { exportedAt: at });
    expect(report.pivotal.map((event) => event.text)).toEqual(["Payment taken", "Parcel shipped"]);
    expect(report.stretches).toEqual([
      expect.objectContaining({ from: null, to: "Payment taken", events: [expect.objectContaining({ text: "Order placed" })] }),
      expect.objectContaining({
        from: "Payment taken",
        to: "Parcel shipped",
        events: [expect.objectContaining({ text: "Return asked for" }), expect.objectContaining({ text: "Parcel packed" })],
      }),
      expect.objectContaining({ from: "Parcel shipped", to: null, events: [] }),
    ]);
  });

  it("pairs each hotspot and opportunity with its event, open hotspots first", () => {
    const report = buildBoardReport(board().doc, { exportedAt: at });
    expect(report.hotspots.map((entry) => [entry.text, entry.resolved, entry.event])).toEqual([
      ["Why are refunds late?", false, "Return asked for"],
      ["Who pays postage?", true, "Order placed"],
    ]);
    // A connector beats the nearest event in the band.
    expect(report.opportunities[0]!.event).toBe("Return asked for");
    expect(report.opportunities[0]!.lane).toBe("Warehouse");
    expect(report.stickies.find((entry) => entry.text === "Why are refunds late?")!.frame).toBe("Refunds");
  });

  it("ranks the vote results only after the reveal", () => {
    const { doc, late, fixed } = board();
    expect(buildBoardReport(doc).vote).toEqual({ state: "none" });
    startVote(doc, 3);
    castVote(doc, "alice", late.id);
    castVote(doc, "bob", late.id);
    castVote(doc, "bob", fixed.id);
    const open = buildBoardReport(doc);
    expect(open.vote).toEqual({ state: "open", voters: 2, votesEach: 3 });
    expect(open.stickies.every((entry) => entry.votes === null)).toBe(true);
    revealVote(doc);
    const revealed = buildBoardReport(doc);
    expect(revealed.vote.state).toBe("revealed");
    if (revealed.vote.state !== "revealed") return;
    expect(revealed.vote.results.map((result) => [result.sticky.text, result.votes])).toEqual([
      ["Why are refunds late?", 2],
      ["Who pays postage?", 1],
    ]);
    expect(revealed.stickies.find((entry) => entry.id === late.id)!.votes).toBe(2);
  });

  it("hides the reactions while the facilitator hides them for a vote", () => {
    const { doc } = board();
    expect(buildBoardReport(doc).reactions!.map((entry) => [entry.text, entry.reactions])).toEqual([
      ["Why are refunds late?", [{ emoji: "🔥", count: 2 }]],
      ["Order placed", [{ emoji: "❤️", count: 1 }]],
    ]);
    startVote(doc);
    setHideReactions(doc, true);
    const hidden = buildBoardReport(doc);
    expect(hidden.reactions).toBeNull();
    expect(hidden.stickies.every((entry) => entry.reactions.length === 0)).toBe(true);
  });

  it("writes the Markdown report with every section", () => {
    const markdown = reportMarkdown(buildBoardReport(board().doc, { exportedAt: at }), { image: { src: "returns.png" } });
    expect(markdown.startsWith("# Returns\n\nA Big Picture board, exported 30 December 2026. It holds 10 stickies: 5 domain events, 1 actor, 2 hotspots, 1 opportunity, 1 glossary term.")).toBe(true);
    for (const heading of [
      "## Wrap-up check",
      "## Format guide: Big Picture",
      "## Timeline",
      "### Lane: Customer (4 events)",
      "## Pivotal events and phases",
      '### From "Payment taken" to "Parcel shipped" (2 events)',
      "## Hotspots (1 open, 1 resolved)",
      "## Opportunities (1)",
      "## Vote results",
      "## Reactions",
      "## Glossary",
      "## Board image",
    ]) {
      expect(markdown).toContain(`${heading}\n`);
    }
    expect(markdown).toContain("1. Order placed (validated)");
    expect(markdown).toContain('- [ ] "Why are refunds late?", at event "Return asked for"');
    expect(markdown).toContain("- **Refund**: money back to the card (within 14 days)");
    expect(markdown).toContain("- 🔥 2: Hotspot \"Why are refunds late?\"");
    expect(markdown).toContain("![Returns](returns.png)");
  });

  it("keeps sticky text from turning into Markdown", () => {
    expect(markdownText("[click](javascript:x) <b>*bold*</b>\n# head & `code`")).toBe(
      "\\[click\\](javascript:x) \\<b\\>\\*bold\\*\\</b\\> \\# head &amp; \\`code\\`",
    );
    const doc = new Y.Doc();
    addSticky(doc, { text: "![x](http://evil)", x: 0, y: 0 });
    expect(reportMarkdown(buildBoardReport(doc))).not.toContain("![x]");
  });

  it("writes every sticky as a CSV row, with formulas defused", () => {
    const csv = reportCsv(buildBoardReport(board().doc, { exportedAt: at }));
    const lines = csv.split("\r\n");
    expect(lines[0]).toBe(REPORT_CSV_COLUMNS.join(","));
    expect(lines.at(-1)).toBe("");
    expect(lines).toHaveLength(10 + 2);
    expect(csv).toContain(",Domain event,Order placed,,Customer,,Alice,,,yes,,,,❤️ 1,0,0");
    expect(csv).toContain(`,Actor,"'=HYPERLINK(""x"")",`);
    expect(csv).toContain(",Glossary,Refund: money back to the card,within 14 days,,,,,,,,,,,0,900");
  });

  it("quotes and defuses single CSV fields, and splits glossary terms", () => {
    expect(csvField("plain")).toBe("plain");
    expect(csvField("a,b")).toBe('"a,b"');
    expect(csvField("say \"hi\"")).toBe('"say ""hi"""');
    expect(csvField("two\nlines")).toBe('"two\nlines"');
    expect(csvField("+1 call")).toBe("'+1 call");
    expect(csvField("@sum")).toBe("'@sum");
    expect(csvField("-120")).toBe("-120");
    expect(splitTerm("Order\nWhat a customer buys")).toEqual({ term: "Order", definition: "What a customer buys" });
    expect(splitTerm("Order: what a customer buys")).toEqual({ term: "Order", definition: "what a customer buys" });
    expect(splitTerm("Order")).toEqual({ term: "Order", definition: "" });
  });

  it("reads an empty board", () => {
    const report = buildBoardReport(new Y.Doc(), { exportedAt: at });
    expect(report.timeline).toEqual([{ lane: null, events: [] }]);
    const markdown = reportMarkdown(report);
    expect(markdown).toContain("No domain events yet.");
    expect(markdown).toContain("No pivotal event marks a phase yet.");
    expect(markdown).not.toContain("## Board image");
    expect(reportCsv(report)).toBe(`${REPORT_CSV_COLUMNS.join(",")}\r\n`);
  });
});
