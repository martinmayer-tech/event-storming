import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { MAX_BATCH_STICKIES, type Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, createApiClient } from "../src/apiClient";
import { ConfigError, parseConfig } from "../src/config";
import type { ChangePage } from "../src/changeFeed";
import type { LogEvent } from "../src/log";
import {
  childEnv,
  MAIN_PATH,
  RecordingStdioTransport,
  resultText,
  startHarness,
  type Harness,
  type McpLink,
} from "./harness";

/** Agent stickies move by seeded offsets of up to 12 across and 10 down (ADR-0200), so two lined-up stickies differ by 24 at most. */
function expectNear(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(24);
}

/**
 * Board-building tools for team tokens and bulk adds (ADR-0194). A team token starts with no
 * open board, creates or opens one, and adds a whole timeline in one batch.
 */

const TOKEN = "esa_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

interface BoardResult {
  canvasId: string;
  name: string;
  role: string;
}

interface BatchSticky {
  id: string;
  kind: string;
  text: string;
  x: number;
  y: number;
}

interface BatchResult {
  batch: string;
  count: number;
  stickies: BatchSticky[];
}

function configError(env: Record<string, string | undefined>): ConfigError {
  try {
    parseConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error("parseConfig accepted the env");
}

/** Waits until the change feed of the link opened its stream on this canvas. */
async function streamOpenOn(link: McpLink, canvas: string): Promise<void> {
  await expect
    .poll(() => link.logs.some((event: LogEvent) => event.event === "stream-open" && event.canvas === canvas), {
      timeout: 5000,
    })
    .toBe(true);
}

/** Reads get_changes until an event for this sticky arrives, and returns every event read. */
async function changesUntil(link: McpLink, stickyId: string): Promise<ChangePage["events"]> {
  const seen: ChangePage["events"] = [];
  let after = 0;
  const deadline = Date.now() + 5000;
  while (Date.now() < deadline) {
    const result = await link.call("get_changes", { after, waitMs: 1000 });
    expect(result.isError, resultText(result)).toBeFalsy();
    const page = result.structuredContent as unknown as ChangePage;
    seen.push(...page.events);
    after = page.cursor;
    if (seen.some((event) => event.stickyId === stickyId)) return seen;
  }
  throw new Error(`no change for sticky ${stickyId}`);
}

describe("ADR-0194: config with an optional canvas", () => {
  it("parses a config with no canvas", () => {
    const config = parseConfig({ EVENT_STORMING_TOKEN: TOKEN });
    expect(config).toEqual({ url: "http://localhost:1234", token: TOKEN });
    expect(config.canvas).toBeUndefined();
  });

  it("still refuses a bad canvas, naming the variable only", () => {
    const error = configError({ EVENT_STORMING_CANVAS: "Bad_Id", EVENT_STORMING_TOKEN: TOKEN });
    expect(error.message).toBe("EVENT_STORMING_CANVAS is invalid");
    expect(error.message).not.toContain("Bad_Id");
  });

  it("keeps a single-canvas config as it was", () => {
    expect(parseConfig({ EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: TOKEN })).toEqual({
      url: "http://localhost:1234",
      canvas: "team-board",
      token: TOKEN,
    });
  });
});

describe("ADR-0194: the API client reads the open board per request", () => {
  it("answers 400 no-board with no open board and sends nothing", async () => {
    let sent = 0;
    const client = createApiClient({
      url: "http://127.0.0.1:1",
      token: TOKEN,
      board: { current: null },
      fetch: async () => {
        sent += 1;
        return new Response("[]", { status: 200 });
      },
    });
    const failure = await client.request("GET", "/stickies").catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(ApiError);
    expect((failure as ApiError).message).toBe("400 no-board");
    expect(sent).toBe(0);
  });

  it("follows the board reference from one request to the next", async () => {
    const urls: string[] = [];
    const board: { current: string | null } = { current: "board-a" };
    const client = createApiClient({
      url: "http://127.0.0.1:1",
      token: TOKEN,
      board,
      fetch: async (input) => {
        urls.push(String(input));
        return new Response("[]", { status: 200 });
      },
    });
    await client.request("GET", "/stickies");
    board.current = "board-b";
    await client.request("GET", "/stickies");
    expect(urls).toEqual([
      "http://127.0.0.1:1/api/v1/canvases/board-a/stickies",
      "http://127.0.0.1:1/api/v1/canvases/board-b/stickies",
    ]);
  });
});

describe("ADR-0194: board tools on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("with no board, the board tools answer 400 no-board and the log reads canvas none", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    expect(resultText(await mcp.call("add_sticky", { text: "Order placed", x: 0, y: 0 }))).toBe("400 no-board");
    expect(resultText(await mcp.call("list_stickies"))).toBe("400 no-board");
    expect(resultText(await mcp.call("get_changes"))).toBe("400 no-board");
    expect(resultText(await mcp.call("add_stickies", { stickies: [{ text: "Order placed" }] }))).toBe("400 no-board");
    expect(mcp.logs).toContainEqual(expect.objectContaining({ event: "tool-error", canvas: "none", code: "no-board" }));
  });

  it("create_board with a team token creates, names, and opens a board, then add_sticky lands there", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    const created = await mcp.call("create_board", { name: "Checkout flow" });
    expect(created.isError, resultText(created)).toBeFalsy();
    const board = created.structuredContent as unknown as BoardResult;
    expect(board).toEqual({ canvasId: expect.stringMatching(UUID), name: "Checkout flow", role: "editor" });
    expect(JSON.parse(resultText(created))).toEqual(board);

    expect((await mcp.call("get_canvas_name")).structuredContent).toMatchObject({ name: "Checkout flow" });
    const added = await mcp.call("add_sticky", { text: "Order placed", x: 10, y: 20 });
    expect(added.isError, resultText(added)).toBeFalsy();
    const listed = (await mcp.call("list_stickies")).structuredContent as { stickies: Sticky[] };
    expect(listed.stickies.map((sticky) => sticky.text)).toEqual(["Order placed"]);

    // The board shows up for its owner, the person who issued the token.
    const browser = await h.claim(board.canvasId);
    expect(browser.document).toBeDefined();
  });

  it("create_board with no name keeps the default name", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    const created = await mcp.call("create_board");
    expect(created.isError, resultText(created)).toBeFalsy();
    const board = created.structuredContent as unknown as BoardResult;
    expect(board.canvasId).toMatch(UUID);
    expect(board.name.length).toBeGreaterThan(0);
    expect((await mcp.call("get_canvas_name")).structuredContent).toMatchObject({ name: board.name });
  });

  it("list_boards lists the boards the team token created", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    const first = (await mcp.call("create_board", { name: "First board" })).structuredContent as unknown as BoardResult;
    const second = (await mcp.call("create_board", { name: "Second board" })).structuredContent as unknown as BoardResult;
    const boards = async () => {
      const listed = await mcp.call("list_boards");
      expect(listed.isError, resultText(listed)).toBeFalsy();
      return (listed.structuredContent as { boards: { canvasId: string; name: string; role: string }[] }).boards;
    };
    expect(await boards()).toHaveLength(2);
    // The list reads names from the stored summary, which the server writes up to 2 s after a change.
    await expect
      .poll(boards, { timeout: 5000, interval: 250 })
      .toEqual(
        expect.arrayContaining([
          expect.objectContaining({ canvasId: first.canvasId, name: "First board", role: "editor" }),
          expect.objectContaining({ canvasId: second.canvasId, name: "Second board", role: "editor" }),
        ]),
      );
  });

  it("open_board switches the open board, and get_changes follows the new board", async () => {
    const team = await h.issueTeam("editor");
    const reader = await h.link({ token: team });
    const a = (await reader.call("create_board", { name: "Board A" })).structuredContent as unknown as BoardResult;
    await streamOpenOn(reader, a.canvasId);
    const b = (await reader.call("create_board", { name: "Board B" })).structuredContent as unknown as BoardResult;
    await streamOpenOn(reader, b.canvasId);

    // Another agent with the same team token writes to each board through a fixed canvas.
    const writerA = await h.link({ token: team, canvas: a.canvasId });
    const writerB = await h.link({ token: team, canvas: b.canvasId });

    const onB = (await writerB.call("add_sticky", { text: "On board B", x: 0, y: 0 })).structuredContent as Sticky;
    const seenOnB = await changesUntil(reader, onB.id);
    expect(seenOnB.map((event) => event.stickyId)).toContain(onB.id);

    const opened = await reader.call("open_board", { canvasId: a.canvasId });
    expect(opened.isError, resultText(opened)).toBeFalsy();
    expect(opened.structuredContent).toEqual({ canvasId: a.canvasId, name: "Board A" });
    // The feed opens a second stream on board A, after the first one before board B.
    await expect
      .poll(() => reader.logs.filter((event) => event.event === "stream-open" && event.canvas === a.canvasId).length, {
        timeout: 5000,
      })
      .toBe(2);

    await writerB.call("add_sticky", { text: "Later on board B", x: 0, y: 0 });
    const onA = (await writerA.call("add_sticky", { text: "On board A", x: 0, y: 0 })).structuredContent as Sticky;
    const seenOnA = await changesUntil(reader, onA.id);
    const texts = seenOnA.map((event) => event.sticky?.text);
    expect(texts).toContain("On board A");
    expect(texts).not.toContain("Later on board B");

    // The sticky tools follow the open board too.
    const listed = (await reader.call("list_stickies")).structuredContent as { stickies: Sticky[] };
    expect(listed.stickies.map((sticky) => sticky.text)).toEqual(["On board A"]);
    const missing = await reader.call("get_sticky", { id: onB.id });
    expect(resultText(missing)).toBe("404 sticky-not-found");
    expect(reader.logs).toContainEqual(expect.objectContaining({ event: "tool-error", canvas: a.canvasId, tool: "get_sticky" }));
  });

  it("open_board refuses a board the token cannot reach and keeps the open board", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    const mine = (await mcp.call("create_board", { name: "Mine" })).structuredContent as unknown as BoardResult;
    const other = h.fresh("not-mine");
    await h.claim(other);
    const refused = await mcp.call("open_board", { canvasId: other });
    expect(refused.isError).toBe(true);
    // The server refuses a team token on a board outside its list as it refuses a canvas token: 401 invalid-token.
    expect(resultText(refused)).toMatch(/^40[134] /);
    expect((await mcp.call("get_canvas_name")).structuredContent).toMatchObject({ name: "Mine" });
    expect(mine.canvasId).toMatch(UUID);
  });

  it("0000191 REQ-005: a canvas token gets 403 team-token-required with the team token hint on create_board and list_boards", async () => {
    const canvas = h.fresh("canvas-token");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    expect(resultText(await mcp.call("create_board", { name: "Nope" }))).toMatch(/^403 team-token-required\b.*Agent tokens page/);
    expect(resultText(await mcp.call("list_boards"))).toMatch(/^403 team-token-required\b.*Agent tokens page/);
    // The open board stays the configured canvas.
    expect((await mcp.call("add_sticky", { text: "Still here", x: 0, y: 0 })).isError).toBeFalsy();
  });

  it("a viewer team token gets 403 read-only on create_board", async () => {
    const mcp = await h.link({ token: await h.issueTeam("viewer") });
    expect(resultText(await mcp.call("create_board"))).toBe("403 read-only");
  });
});

describe("ADR-0194: add_stickies on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("places events left to right and linked stickies near their event, as one agent batch", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    await mcp.call("create_board", { name: "Batch board" });
    const existing = (await mcp.call("add_sticky", { text: "Cart filled", x: 100, y: 50 })).structuredContent as Sticky;

    const result = await mcp.call("add_stickies", {
      stickies: [
        { text: "Order placed" },
        { text: "Order paid", pivotal: true },
        { text: "Payment can fail twice", kind: "hotspot", event: 0 },
        { text: "Pay order", kind: "command", event: 1 },
        { text: "Whenever paid, ship", kind: "policy", event: 1 },
        { text: "Shopper", kind: "actor" },
      ],
    });
    expect(result.isError, resultText(result)).toBeFalsy();
    const batch = result.structuredContent as unknown as BatchResult;
    expect(JSON.parse(resultText(result))).toEqual(batch);
    expect(batch.batch).toMatch(UUID);
    expect(batch.count).toBe(6);
    expect(batch.stickies).toHaveLength(6);
    for (const sticky of batch.stickies) expect(Object.keys(sticky).sort()).toEqual(["id", "kind", "text", "x", "y"]);

    const [placed, paid, hotspot, command, policy, actor] = batch.stickies as [
      BatchSticky,
      BatchSticky,
      BatchSticky,
      BatchSticky,
      BatchSticky,
      BatchSticky,
    ];
    expect(placed).toMatchObject({ kind: "domain-event", text: "Order placed" });
    expectNear(placed.y, existing.y);
    expect(placed.x).toBeGreaterThan(existing.x);
    expect(paid.kind).toBe("domain-event");
    expectNear(paid.y, placed.y);
    expect(paid.x).toBeGreaterThan(placed.x);
    // 0000191 REQ-005: people and systems stack above their event, hotspots and the rest below (ADR-0197).
    expectNear(hotspot.x, placed.x);
    expect(hotspot.y).toBeGreaterThan(placed.y);
    // A pivotal event's stickies below go into a clear column after it, so its line runs clear.
    expect(command.x).toBeGreaterThan(paid.x);
    expect(command.y).toBeGreaterThan(paid.y);
    expectNear(policy.x, command.x);
    expect(policy.y).toBeGreaterThan(command.y);
    expect(actor.y).toBeGreaterThan(policy.y);

    const listed = (await mcp.call("list_stickies")).structuredContent as { stickies: Sticky[] };
    const byId = new Map(listed.stickies.map((sticky) => [sticky.id, sticky]));
    expect(byId.get(existing.id)?.batch).toBeUndefined();
    for (const sticky of batch.stickies) {
      const stored = byId.get(sticky.id);
      expect(stored, sticky.text).toBeDefined();
      expect(stored?.batch).toBe(batch.batch);
      expect(stored?.author).toMatch(/^agent:/);
      expect(stored).toMatchObject({ x: sticky.x, y: sticky.y, text: sticky.text, kind: sticky.kind });
    }
    expect(byId.get(paid.id)?.pivotal).toBe(true);
  });

  it("keeps given x and y with layout none", async () => {
    const mcp = await h.link({ token: await h.issueTeam("editor") });
    await mcp.call("create_board");
    const result = await mcp.call("add_stickies", {
      layout: "none",
      stickies: [
        { text: "Here", x: 5, y: 6 },
        { text: "There", kind: "command", x: -50, y: 70 },
      ],
    });
    expect(result.isError, resultText(result)).toBeFalsy();
    const { stickies } = result.structuredContent as unknown as BatchResult;
    expect(stickies.map(({ x, y }) => ({ x, y }))).toEqual([
      { x: 5, y: 6 },
      { x: -50, y: 70 },
    ]);
  });

  it("works on a configured canvas with a canvas token", async () => {
    const canvas = h.fresh("batch-canvas");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const result = await mcp.call("add_stickies", { stickies: [{ text: "Order placed" }] });
    expect(result.isError, resultText(result)).toBeFalsy();
    expect((result.structuredContent as unknown as BatchResult).count).toBe(1);
  });

  it("a viewer gets 403 read-only and nothing lands", async () => {
    const canvas = h.fresh("batch-viewer");
    await h.claim(canvas);
    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    expect(resultText(await viewer.call("add_stickies", { stickies: [{ text: "Order placed" }] }))).toBe("403 read-only");
    expect((await viewer.call("list_stickies")).structuredContent).toEqual({ stickies: [] });
  });

  it(`refuses ${MAX_BATCH_STICKIES + 1} stickies and a bad event link at the schema level, before any request`, async () => {
    const canvas = h.fresh("batch-schema");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const { tools } = await mcp.client.listTools();
    expect(tools.map((tool) => tool.name)).toContain("add_stickies");
    const before = h.requestCount();

    const tooMany = Array.from({ length: MAX_BATCH_STICKIES + 1 }, (_, index) => ({ text: `Event ${index}` }));
    const big = await mcp.call("add_stickies", { stickies: tooMany });
    expect(big.isError).toBe(true);
    expect(resultText(big)).not.toMatch(/^\d{3} /);

    const forward = await mcp.call("add_stickies", { stickies: [{ text: "Pay", kind: "command", event: 1 }, { text: "Paid" }] });
    expect(forward.isError).toBe(true);
    expect(resultText(forward)).not.toMatch(/^\d{3} /);

    const notEvent = await mcp.call("add_stickies", {
      stickies: [{ text: "Pay", kind: "command" }, { text: "Why", kind: "hotspot", event: 0 }],
    });
    expect(notEvent.isError).toBe(true);

    const empty = await mcp.call("add_stickies", { stickies: [] });
    expect(empty.isError).toBe(true);

    const halfPlaced = await mcp.call("add_stickies", { stickies: [{ text: "Paid", x: 1 }] });
    expect(halfPlaced.isError).toBe(true);

    expect(h.requestCount()).toBe(before);
  });

  it("lists add_stickies with a capped schema and a description that warns about untrusted text", async () => {
    const canvas = h.fresh("batch-list");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    const add = byName.get("add_stickies");
    expect(add?.annotations).toMatchObject({ readOnlyHint: false, destructiveHint: false, openWorldHint: false });
    const description = add?.description ?? "";
    expect(description).toContain("untrusted");
    expect(description).toMatch(/one batch/i);
    expect(description).toMatch(/undo/i);
    expect(description).toMatch(/left to right/i);
    expect(description).toMatch(/above/i);
    expect(description).toMatch(/below/i);
    const schema = add?.inputSchema as unknown as {
      properties: {
        stickies: { type: string; maxItems: number; minItems: number };
        layout: { enum: string[] };
      };
      required: string[];
    };
    expect(schema.properties.stickies).toMatchObject({ type: "array", maxItems: MAX_BATCH_STICKIES });
    expect(schema.properties.layout.enum.sort()).toEqual(["none", "timeline"]);
    // 0000191 REQ-005: a batch may hold lanes, frames, or connectors alone.
    expect(schema.required ?? []).not.toContain("stickies");

    for (const name of ["create_board", "list_boards", "open_board"]) expect(byName.get(name)?.description, name).toBeTruthy();
    expect(byName.get("list_boards")?.annotations?.readOnlyHint).toBe(true);
    expect(byName.get("open_board")?.annotations?.readOnlyHint).toBe(true);
    expect(byName.get("create_board")?.annotations?.readOnlyHint).toBe(false);
  });
});

describe("ADR-0194: the stdio server starts with no canvas", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("starts with no open board, logs canvas none, and creates a board over stdio", async () => {
    const team = await h.issueTeam("editor");
    const transport = new RecordingStdioTransport(
      process.execPath,
      ["--import", "tsx", MAIN_PATH],
      childEnv({ EVENT_STORMING_URL: h.baseUrl, EVENT_STORMING_TOKEN: team }),
    );
    const client = new Client({ name: "no-canvas", version: "0.0.0" });
    await client.connect(transport);
    const call = async (name: string, args: Record<string, unknown> = {}) =>
      (await client.callTool({ name, arguments: args })) as CallToolResult;
    try {
      expect(resultText(await call("list_stickies"))).toBe("400 no-board");
      const created = await call("create_board", { name: "Over stdio" });
      expect(created.isError, resultText(created)).toBeFalsy();
      expect((await call("add_sticky", { text: "Order placed", x: 0, y: 0 })).isError).toBeFalsy();
    } finally {
      await client.close();
    }
    expect(transport.badLines).toEqual([]);
    expect(transport.stderr).toContain('"event":"started"');
    expect(transport.stderr).toContain('"canvas":"none"');
    expect(transport.stderr).not.toContain(team);
    expect(transport.stdout).not.toContain(team);
  });
});
