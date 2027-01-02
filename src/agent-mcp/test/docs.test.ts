import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { parseCanvasJson } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";

/** REQ-004 AC-2: the setup page covers every tool and variable, and names only real routes. */

const REPO_ROOT = fileURLToPath(new URL("../../../", import.meta.url));
const read = (rel: string) => readFileSync(`${REPO_ROOT}${rel}`, "utf8");

const TOOLS = [
  // The rich content tools of ADR-0252 to ADR-0255.
  "upload_file",
  "add_link",
  "set_table_cells",
  "add_stickies_from_text",
  "search_board",
  "list_tags",
  "list_stickies",
  "get_sticky",
  "add_sticky",
  "update_sticky",
  "delete_sticky",
  "export_canvas",
  "import_canvas",
  "get_changes",
  "list_presence",
  "get_history",
  "get_format",
  "set_format",
  "get_phase",
  "set_phase",
  "get_canvas_name",
  "set_canvas_name",
  "send_chat",
  "read_chat",
  "list_lanes",
  "add_lane",
  "update_lane",
  "delete_lane",
  "list_frames",
  "add_frame",
  "update_frame",
  "delete_frame",
  "list_connectors",
  "add_connector",
  "update_connector",
  "delete_connector",
  // The connector styles and layout actions of ADR-0243 and ADR-0246.
  "layout_items",
  // The items of ADR-0240.
  "list_items",
  "add_item",
  "update_item",
  "delete_item",
  "get_workshop",
  // The board-building tools of ADR-0194.
  "create_board",
  "list_boards",
  "open_board",
  "add_stickies",
  "get_board_summary",
  // The tools of ADR-0197.
  "add_pivotal_event",
  "set_pivotal_label",
  "arrange_board",
  // The board picture of ADR-0203.
  "get_board_image",
  // The wrap-up report of ADR-0208.
  "get_board_report",
  // The board snapshots of ADR-0210.
  "save_snapshot",
  "list_snapshots",
  "get_snapshot",
  "compare_snapshots",
  "delete_snapshot",
  // Direct and group chat of ADR-0216.
  "list_conversations",
  "list_chat_people",
  "open_direct_conversation",
  "read_conversation",
  "send_conversation_message",
  "mark_conversation_read",
];
const PROMPTS = [
  "seed_timeline",
  "enforce_timeline",
  "pivotal_events",
  "people_and_systems",
  "problems_and_opportunities",
  "wrap_up_checks",
];
const RESOURCES = ["event-storming://guide/method", "event-storming://board/summary"];
const ENV_VARS = ["EVENT_STORMING_URL", "EVENT_STORMING_CANVAS", "EVENT_STORMING_TOKEN"];
/** A Markdown link to the setup page, from the repository root or from `docs/`. */
const SETUP_LINK = /\]\((?:docs\/)?agent-mcp\.md(?:#[^)]*)?\)/;

/** Replaces each `{param}` with one marker, so two names for one segment still match. */
const shape = (route: string) => route.replace(/\{[^}]+\}/g, "{}");

function openapiRoutes(): Set<string> {
  const paths = [...read("src/sync-server/docs/openapi.yaml").matchAll(/^ {2}(\/\S*):\s*$/gm)].map((m) => m[1] ?? "");
  return new Set(paths.map(shape));
}

describe("docs/agent-mcp.md (REQ-004 AC-2)", () => {
  const page = read("docs/agent-mcp.md");

  it("names all 63 tools and all 3 env vars", () => {
    for (const tool of TOOLS) expect(page, tool).toContain(`\`${tool}\``);
    for (const variable of ENV_VARS) expect(page, variable).toContain(`\`${variable}\``);
  });

  it("0000183 REQ-009: names every prompt and resource, and explains team tokens and batches", () => {
    for (const prompt of PROMPTS) expect(page, prompt).toContain(`\`${prompt}\``);
    for (const resource of RESOURCES) expect(page, resource).toContain(`\`${resource}\``);
    expect(page).toContain("## Team tokens");
    expect(page).toContain("**Agent tokens**");
    // 0000191 REQ-005: a batch lands as finished work, and a person undoes it from the History panel.
    expect(page).not.toContain("**Keep**");
    expect(page).toContain("**History**");
    expect(page).toContain("**Undo**");
  });

  it("0000183 REQ-009: shows how to connect Claude Code and Claude Desktop to a deployed server with a team token", () => {
    expect(page).toContain("## Connect Claude Code");
    expect(page).toContain("## Connect Claude Desktop");
    // 0000186: the examples name the web address with no scheme, as a person copies it (ADR-0196).
    expect(page).toMatch(/claude mcp add event-storming[^`]*EVENT_STORMING_URL=events\.example\.com /);
    expect(page).toContain("claude_desktop_config.json");
    // A team token needs no canvas, so the deployed example leaves EVENT_STORMING_CANVAS out.
    const desktop = page.slice(page.indexOf("## Connect Claude Desktop"));
    const json = /```json\n([\s\S]*?)```/.exec(desktop)?.[1] ?? "";
    const config = JSON.parse(json) as { mcpServers: Record<string, { env: Record<string, string> }> };
    const env = config.mcpServers["event-storming"]?.env ?? {};
    expect(env.EVENT_STORMING_URL).toBe("events.example.com");
    expect(env).not.toHaveProperty("EVENT_STORMING_CANVAS");
  });

  it("0000186 REQ-004: a table shows every address form and the sync server each one finds", () => {
    const section = page.slice(page.indexOf("## Addresses"));
    expect(page).toContain("## Addresses");
    for (const form of [
      "event-storming.domain.com",
      "sync.event-storming.domain.com",
      "https://event-storming.domain.com",
      "https://sync.event-storming.domain.com",
      "localhost:1234",
      "127.0.0.1:1234",
      "http://localhost:1234",
      "localhost:5173",
    ]) {
      expect(section, form).toMatch(new RegExp(`^\\| \`${form.replace(/\./g, "\\.")}\` \\|`, "m"));
    }
    expect(section).toContain("`/.well-known/event-storming.json`");
    expect(section).toMatch(/A `sync\.` address still works/);
    expect(page).toMatch(/ADR-0196/);
  });

  it("holds exactly one MCP host config block with the bin, the env vars, and a placeholder token", () => {
    const blocks = [...page.matchAll(/```json\n([\s\S]*?)```/g)]
      .map((m) => m[1] ?? "")
      .filter((body) => body.includes('"mcpServers"'));
    expect(blocks).toHaveLength(1);
    const config = JSON.parse(blocks[0] ?? "") as {
      mcpServers: Record<string, { command: string; args: string[]; env: Record<string, string> }>;
    };
    const servers = Object.values(config.mcpServers);
    expect(servers).toHaveLength(1);
    const server = servers[0];
    if (server === undefined) throw new Error("the config block names no server");
    expect(server.command).toBe("node");
    expect(server.args.join(" ")).toContain("src/agent-mcp/bin/event-storming-mcp.mjs");
    // A team token needs no canvas (ADR-0194), so the one block names the URL and the token, and nothing else.
    expect(Object.keys(server.env).sort()).toEqual(["EVENT_STORMING_TOKEN", "EVENT_STORMING_URL"]);
    expect(server.env.EVENT_STORMING_TOKEN).toBe("esa_...");
  });

  it("names only routes that appear in openapi.yaml", () => {
    const known = openapiRoutes();
    const routes = [...page.matchAll(/\/api\/v1\/[A-Za-z0-9_{}\-/]+/g)].map((m) => m[0].replace(/\/+$/, ""));
    expect(routes.length).toBeGreaterThan(0);
    for (const route of routes) expect(known.has(shape(route)), route).toBe(true);
  });

  it("links the error table in docs/agent-api.md", () => {
    expect(page).toMatch(/\]\(agent-api\.md#errors\)/);
  });
});

describe("0000191 REQ-005: the setup page covers the ADR-0197 batch body and tools", () => {
  const page = read("docs/agent-mcp.md");

  it("describes lanes, keys, connectors, frames, pivotalLabel, arrange_board, and the team token error", () => {
    for (const word of ["`lanes`", "`key`", "`lane`", "`connectors`", "`frames`", "`around`", "`pivotalLabel`"]) {
      expect(page, word).toContain(word);
    }
    expect(page).toContain("`/api/v1/canvases/{canvasId}/arrange`");
    expect(page).toContain("`team-token-required`");
    expect(page).toMatch(/ADR-0197/);
    expect(page).not.toMatch(/0000191/);
  });

  it("the interface contract lists the new tools", () => {
    const contract = read("src/agent-mcp/docs/interface-contract.md");
    for (const tool of ["add_pivotal_event", "set_pivotal_label", "arrange_board"]) expect(contract, tool).toContain(`\`${tool}\``);
  });
});

describe("ADR-0198: the docs name workshop formats and unnamed phases", () => {
  const page = read("docs/agent-mcp.md");
  const contract = read("src/agent-mcp/docs/interface-contract.md");

  it("the setup page lists the format tools, marks the old tools deprecated, and stores no phase label", () => {
    for (const tool of ["get_format", "set_format"]) expect(page, tool).toContain(`\`${tool}\``);
    expect(page).toContain("`/api/v1/canvases/{canvasId}/format`");
    expect(page).toMatch(/ADR-0198/);
    expect(page).toMatch(/Deprecated/);
    expect(page).toMatch(/4 or 5/);
    expect(page).toMatch(/Phases between pivotal events/);
    expect(page).toMatch(/\(format: big-picture\)/);
    expect(page).not.toMatch(/phase label/i);
    expect(page).not.toMatch(/\(phase: /);
    expect(page).not.toMatch(/0000193/);
  });

  it("the interface contract lists the format tools and cites ADR-0198", () => {
    for (const tool of ["get_format", "set_format"]) expect(contract, tool).toContain(`\`${tool}\``);
    expect(contract).toMatch(/ADR-0198/);
    expect(contract).not.toMatch(/phase label/i);
  });
});

describe("links to the setup page (REQ-004 AC-2)", () => {
  it.each(["docs/api-index.md", "README.md", "docs/agent-api.md"])("%s links to docs/agent-mcp.md", (rel) => {
    expect(read(rel)).toMatch(SETUP_LINK);
  });
});

describe("0000095 REQ-001 stated tool counts (ADR-0111)", () => {
  const DOCS = [
    "README.md",
    "docs/agent-mcp.md",
    "src/agent-mcp/docs/interface-contract.md",
    "src/agent-mcp/docs/test-coverage.md",
  ];

  it("AC-1: each 'N tools' claim equals the tool list, and the README names the chat tools", () => {
    for (const doc of DOCS) {
      const counts = [...read(doc).matchAll(/\b(\d+) tools\b/g)].map((m) => Number(m[1]));
      expect(counts.length, doc).toBeGreaterThan(0);
      for (const count of counts) expect(count, doc).toBe(TOOLS.length);
    }
    for (const tool of ["send_chat", "read_chat"]) expect(read("README.md"), tool).toContain(`\`${tool}\``);
  });
});

describe("0000109 REQ-001 import example (ADR-0125)", () => {
  it("AC-1: the import_canvas example file passes the canvas file parser", () => {
    const calls = [...read("docs/agent-mcp.md").matchAll(/```json\n([\s\S]*?)```/g)]
      .map((m) => JSON.parse(m[1] ?? "") as { name?: string; arguments?: { file?: unknown } })
      .filter((call) => call.name === "import_canvas");
    expect(calls.length).toBeGreaterThan(0);
    for (const call of calls) expect(() => parseCanvasJson(JSON.stringify(call.arguments?.file))).not.toThrow();
  });
});
