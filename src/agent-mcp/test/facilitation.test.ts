import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, type ApiClient } from "../src/apiClient";
import { METHOD_GUIDE } from "../src/methodGuide";
import { createMcpServer } from "../src/server";
import { resultText, startHarness, type Harness, type McpLink } from "./harness";

/**
 * 0000183 U5 (ADR-0194): get_board_summary, the facilitation prompts, and the two resources,
 * through MCP against a real sync server.
 */

const PROMPTS = [
  "seed_timeline",
  "enforce_timeline",
  "pivotal_events",
  "people_and_systems",
  "problems_and_opportunities",
  "wrap_up_checks",
  // The format prompts of ADR-0207.
  "follow_format",
  "process_modelling",
  "software_design",
];
const GUIDE_URI = "event-storming://guide/method";
const SUMMARY_URI = "event-storming://board/summary";

/** Every text block of a prompt result, joined. */
function promptText(result: { messages: { content: { type: string; text?: string } }[] }): string {
  return result.messages.map((message) => (message.content.type === "text" ? (message.content.text ?? "") : "")).join("\n");
}

/** Links an MCP client to a server whose API client always fails with 400 no-board. */
async function linkWithoutBoard(): Promise<{ client: Client; close: () => Promise<void> }> {
  const client: ApiClient = {
    request: async () => {
      throw new ApiError(400, "no-board");
    },
  };
  const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "none", token: "esa_x" }, client, log: () => {} });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await mcp.server.connect(serverTransport);
  const sdk = new Client({ name: "no-board-test", version: "0.0.0" });
  await sdk.connect(clientTransport);
  return {
    client: sdk,
    close: async () => {
      await sdk.close();
      await mcp.close();
    },
  };
}

describe("0000183 U5: summary tool, prompts, and resources (ADR-0194)", () => {
  let h: Harness;
  let mcp: McpLink;
  let eventId: string;

  beforeAll(async () => {
    h = await startHarness();
    const canvas = h.fresh("facilitation");
    await h.claim(canvas);
    mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    expect((await mcp.call("set_canvas_name", { name: "Harbour ferries" })).isError).toBeFalsy();
    await mcp.call("add_lane", { name: "Passengers", y: 0, height: 300 });
    const first = await mcp.call("add_sticky", { text: "Crossing booked", x: 400, y: 50, pivotal: true });
    eventId = (first.structuredContent as { id: string }).id;
    await mcp.call("add_sticky", { text: "Ticket scanned", x: 900, y: 50 });
    await mcp.call("add_sticky", { text: "Lost tickets?", kind: "hotspot", x: 920, y: 120 });
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("get_board_summary returns the live summary and is read-only", async () => {
    const result = (await mcp.call("get_board_summary")) as CallToolResult;
    expect(result.isError).toBeFalsy();
    const { summary } = result.structuredContent as { summary: string };
    expect(summary.split("\n")[0]).toMatch(/untrusted data/i);
    expect(summary).toContain("Harbour ferries");
    expect(summary).toContain("Passengers");
    expect(summary.indexOf("Crossing booked")).toBeLessThan(summary.indexOf("Ticket scanned"));
    expect(summary).toContain(eventId.slice(0, 8));
    expect(summary).not.toContain(eventId);
    expect(summary).toMatch(/Hotspots: 1 open, 0 resolved/);
    // 0000213 REQ-006 AC-3: the summary names the server's product version beside it.
    const { server } = result.structuredContent as { server?: { product: string; commit: string | null } };
    expect(server?.product).toMatch(/^\d+\.\d+\.\d+$/);

    const full = (await mcp.call("get_board_summary", { ids: true })).structuredContent as { summary: string };
    expect(full.summary).toContain(eventId);

    const { tools } = await mcp.client.listTools();
    const tool = tools.find((entry) => entry.name === "get_board_summary");
    expect(tool?.annotations).toMatchObject({ readOnlyHint: true });
    expect(tool?.description).toMatch(/untrusted/i);
  });

  it("prompts/list names the six Big Picture prompts and the three format prompts, and seed_timeline takes a description", async () => {
    const { prompts } = await mcp.client.listPrompts();
    expect(prompts.map((prompt) => prompt.name).sort()).toEqual([...PROMPTS].sort());
    const seed = prompts.find((prompt) => prompt.name === "seed_timeline");
    expect(seed?.arguments?.map((argument) => argument.name)).toContain("description");
    for (const prompt of prompts) expect(prompt.description, prompt.name).toBeTruthy();
  });

  it("seed_timeline embeds the description and the board summary and names add_stickies", async () => {
    const result = await mcp.client.getPrompt({
      name: "seed_timeline",
      arguments: { description: "Booking a car ferry across the bay" },
    });
    const text = promptText(result);
    expect(text).toContain("Booking a car ferry across the bay");
    expect(text).toContain("Harbour ferries");
    expect(text).toContain("Crossing booked");
    expect(text).toContain("add_stickies");
    expect(text).toMatch(/untrusted data/i);
    // 0000191 REQ-005: a batch lands as finished work, and a person can undo it from the History panel.
    expect(text).not.toMatch(/keeps or undoes/i);
    expect(text).toMatch(/History panel/);
    expect(text).toMatch(/undo/i);
  });

  it("every other prompt holds the summary and the tools its step needs", async () => {
    const needs: Record<string, string[]> = {
      enforce_timeline: ["update_sticky"],
      pivotal_events: ["add_pivotal_event", "update_sticky"],
      people_and_systems: ["add_stickies", "actor", "external-system"],
      problems_and_opportunities: ["add_stickies", "hotspot", "opportunity"],
      wrap_up_checks: ["get_workshop", "100 to 200"],
    };
    for (const [name, words] of Object.entries(needs)) {
      const text = promptText(await mcp.client.getPrompt({ name, arguments: {} }));
      expect(text, name).toContain("Crossing booked");
      for (const word of words) expect(text, `${name} names ${word}`).toContain(word);
    }
  });

  it("ADR-0198: the pivotal prompt asks for 4 or 5 real events with a reason each, and names no phase", async () => {
    const text = promptText(await mcp.client.getPrompt({ name: "pivotal_events", arguments: {} }));
    expect(text).toMatch(/4 or 5/);
    expect(text).toMatch(/already on the board/);
    expect(text).toMatch(/one sentence/i);
    expect(text).toMatch(/never invent/i);
    expect(text).toMatch(/spans between pivotal events/);
    expect(text).toMatch(/no name/);
    // ADR-0199: named groupings use labels or frames. Lanes wait until the people ask.
    expect(text).toMatch(/labels or frames/);
    expect(text).not.toContain("set_pivotal_label");
    expect(text).not.toMatch(/phase label/i);
    expect(text).not.toMatch(/three to six/i);
  });

  it("ADR-0198: the method guide treats phases as unnamed spans and formats as formats", () => {
    expect(METHOD_GUIDE).toMatch(/4 or 5/);
    expect(METHOD_GUIDE).toMatch(/never invent/i);
    expect(METHOD_GUIDE).toMatch(/spans between pivotal events/);
    expect(METHOD_GUIDE).toMatch(/labels or frames/);
    expect(METHOD_GUIDE).not.toMatch(/later phases/i);
    expect(METHOD_GUIDE).toMatch(/Process Modelling and Software Design/);
    expect(METHOD_GUIDE).not.toContain("set_pivotal_label");
    expect(METHOD_GUIDE).not.toMatch(/Labels can name each stage/);
  });

  it("resources/list holds the method guide and the board summary", async () => {
    const { resources } = await mcp.client.listResources();
    const byUri = new Map(resources.map((resource) => [resource.uri, resource]));
    expect(byUri.get(GUIDE_URI)?.mimeType).toBe("text/markdown");
    expect(byUri.get(SUMMARY_URI)?.mimeType).toBe("text/plain");
  });

  it("resources/read returns the guide as markdown and the summary as live text", async () => {
    const guide = await mcp.client.readResource({ uri: GUIDE_URI });
    const page = guide.contents[0] as { uri: string; mimeType?: string; text?: string };
    expect(page.mimeType).toBe("text/markdown");
    expect(page.text).toBe(METHOD_GUIDE);
    expect(page.text).toMatch(/^# /);

    await mcp.call("add_sticky", { text: "Ferry departed", x: 1300, y: 50 });
    const summary = await mcp.client.readResource({ uri: SUMMARY_URI });
    const live = summary.contents[0] as { mimeType?: string; text?: string };
    expect(live.mimeType).toBe("text/plain");
    expect(live.text).toContain("Ferry departed");
    expect(live.text).toContain("Harbour ferries");
  });

  it("with no board open, the tool fails as a tool error and the prompt and resource say so", async () => {
    const link = await linkWithoutBoard();
    try {
      const result = (await link.client.callTool({ name: "get_board_summary", arguments: {} })) as CallToolResult;
      expect(result.isError).toBe(true);
      expect(resultText(result)).toBe("400 no-board");

      const prompt = promptText(await link.client.getPrompt({ name: "seed_timeline", arguments: { description: "Library loans" } }));
      expect(prompt).toContain("Library loans");
      expect(prompt).toMatch(/no board is open/i);

      const summary = await link.client.readResource({ uri: SUMMARY_URI });
      expect((summary.contents[0] as { text?: string }).text).toMatch(/no board is open/i);
    } finally {
      await link.close();
    }
  });
});

describe("0000183 U5: the method guide (ADR-0194)", () => {
  it("names every sticky kind and step, and stays under about 1,500 words", () => {
    for (const kind of ["domain-event", "actor", "external-system", "hotspot", "opportunity", "glossary"]) {
      expect(METHOD_GUIDE, kind).toContain(kind);
    }
    for (const step of [/chaotic exploration/i, /timeline/i, /pivotal/i, /hotspot/i, /vote/i, /wrap-up/i]) {
      expect(METHOD_GUIDE).toMatch(step);
    }
    expect(METHOD_GUIDE).toContain("add_stickies");
    expect(METHOD_GUIDE.split(/\s+/).filter(Boolean).length).toBeLessThanOrEqual(1600);
  });

  it("holds none of a short blocklist of book wording", () => {
    const blocklist = [
      "Brandolini",
      "unlimited modelling space",
      "unlimited modeling space",
      "incremental notation",
      "brain dump",
      "paper roll",
    ];
    for (const phrase of blocklist) expect(METHOD_GUIDE.toLowerCase(), phrase).not.toContain(phrase.toLowerCase());
  });
});
