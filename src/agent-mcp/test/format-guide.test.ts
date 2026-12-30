// 0000205 U3 (ADR-0207): agents follow the current workshop format through the summary, the method
// guide, the prompts, and a soft note on add_sticky and add_stickies.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterEach, describe, expect, it } from "vitest";
import type { ApiClient } from "../src/apiClient";
import { METHOD_GUIDE } from "../src/methodGuide";
import { createMcpServer } from "../src/server";
import { summariseBoard, type BoardSnapshot } from "../src/summary";

const ID = (n: number) => `00000000-0000-4000-8000-${String(n).padStart(12, "0")}`;

function snapshot(format: string, extra: Partial<BoardSnapshot> = {}): BoardSnapshot {
  return { name: "Shop", format, stickies: [], lanes: [], frames: [], connectors: [], workshop: null, ...extra };
}

const sticky = (n: number, kind: string, x: number, y = 0) =>
  ({ id: ID(n), kind, text: `${kind} ${n}`, x, y, createdAt: n }) as BoardSnapshot["stickies"][number];

describe("0000205 U3: the format guide in the board summary", () => {
  it("gives the format's kinds, grammar, steps, and hints near the top", () => {
    const text = summariseBoard(
      snapshot("process-modelling", {
        stickies: [sticky(1, "domain-event", 0), sticky(2, "command", -150), sticky(3, "domain-event", 3000)],
      }),
    );
    const lines = text.split("\n");
    const at = lines.indexOf("Format guide: Process Modelling, 1 of 5 steps done");
    expect(at).toBeGreaterThan(0);
    expect(at).toBeLessThan(6);
    expect(text).toContain(
      "Format kinds: domain-event, command, actor, policy, read-model, external-system, hotspot, opportunity, value-created, value-destroyed, glossary",
    );
    expect(text).toContain("Grammar: read-model -> actor -> command -> external-system -> domain-event -> policy");
    expect(text).toContain("  - [met] pm-pick-flow Pick a flow:");
    expect(text).toContain("  - [to do] pm-commands Command before each event:");
    expect(text).toContain("  - 1 event has no command");
    expect(text).toContain("  - 1 command has no actor, system, or policy");
    expect(text).not.toContain("Next format:");
  });

  it("reads the owner's ticks and suggests the next format, never switching it", () => {
    const text = summariseBoard(
      snapshot("big-picture", {
        workshop: {
          step: null,
          vote: null,
          guideDone: ["chaotic-exploration", "enforce-timeline", "people-systems", "walk-through", "problems-opportunities", "vote"],
        },
      }),
    );
    expect(text).toContain("Format guide: Big Picture, 6 of 6 steps done");
    expect(text).toContain("  - [ticked] vote Vote:");
    expect(text).toContain(
      "Next format: Process Modelling (process-modelling). Suggest it to the people. Call set_format only when a person chooses it.",
    );
  });

  it("counts a kind outside the format as a soft hint", () => {
    const text = summariseBoard(snapshot("big-picture", { stickies: [sticky(1, "aggregate", 0)] }));
    expect(text).toContain("  - 1 sticky is outside the Big Picture kinds");
  });

  it("gives a Big Picture wrap-up line only on a Big Picture board", () => {
    expect(summariseBoard(snapshot("big-picture"))).toContain("A Big Picture board often holds 100 to 200");
    const design = summariseBoard(snapshot("software-design"));
    expect(design).not.toContain("A Big Picture board often holds");
    expect(design).toContain("Wrap-up: 0 domain events. Read the Software Design hints above for what the board still lacks.");
  });

  it("reads an unknown format as Big Picture", () => {
    expect(summariseBoard(snapshot(""))).toContain("Format guide: Big Picture, 0 of 6 steps done");
  });
});

describe("0000205 U3: the method guide", () => {
  it("describes the three formats with their kinds, grammar, and steps", () => {
    expect(METHOD_GUIDE).toMatch(/^# EventStorming with this app/);
    for (const heading of ["## Big Picture", "## Process Modelling", "## Software Design"]) expect(METHOD_GUIDE).toContain(heading);
    expect(METHOD_GUIDE).toContain("Grammar: actor -> command -> aggregate -> domain-event -> policy");
    expect(METHOD_GUIDE).toContain("1. **Pick a flow.**");
    expect(METHOD_GUIDE).toContain("1. **Find aggregates.**");
    expect(METHOD_GUIDE).toMatch(/Call set_format only when a person chooses/);
  });
});

/** An MCP server over a fake API that answers the format and the sticky writes. */
async function serverWith(format: string) {
  const calls: string[] = [];
  const client: ApiClient = {
    request: async (method, path, body) => {
      calls.push(`${method} ${path}`);
      if (path === "/format") return { format };
      if (path === "/stickies" && method === "POST") return { id: ID(9), ...(body as object), x: 0, y: 0, createdAt: 1 };
      if (path === "/sticky-batches") {
        const items = ((body as { stickies?: { kind?: string; text: string }[] }).stickies ?? []).map((item, index) => ({
          id: ID(index + 1),
          kind: item.kind ?? "domain-event",
          text: item.text,
          x: index * 200,
          y: 0,
        }));
        return { batch: ID(99), stickies: items };
      }
      if (path === "/name") return { name: "Shop" };
      if (path === "/workshop") return { step: null, vote: null };
      return [];
    },
  };
  const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "none", token: "esa_x" }, client, log: () => {} });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await mcp.server.connect(serverTransport);
  const sdk = new Client({ name: "format-test", version: "0.0.0" });
  await sdk.connect(clientTransport);
  closers.push(async () => {
    await sdk.close();
    await mcp.close();
  });
  return { sdk, calls };
}

const closers: (() => Promise<void>)[] = [];
afterEach(async () => {
  for (const close of closers.splice(0)) await close();
});

function json(result: CallToolResult): Record<string, unknown> {
  const first = result.content[0];
  return JSON.parse(first?.type === "text" ? first.text : "{}") as Record<string, unknown>;
}

describe("0000205 U3: the soft note on a kind outside the format", () => {
  it("lands every sticky of add_stickies and names the kinds outside the format", async () => {
    const { sdk } = await serverWith("big-picture");
    const result = (await sdk.callTool({
      name: "add_stickies",
      arguments: { stickies: [{ text: "Order placed" }, { text: "Place order", kind: "command" }, { text: "Whenever paid", kind: "policy" }] },
    })) as CallToolResult;
    expect(result.isError).toBeFalsy();
    const body = json(result);
    expect(body.count).toBe(3);
    expect(body.formatNote).toBe(
      "2 stickies are outside the Big Picture kinds: command, policy. They landed. Ask the people whether to keep them, or suggest the format that uses them.",
    );
  });

  it("adds no note when every kind fits the format", async () => {
    const { sdk } = await serverWith("process-modelling");
    const body = json((await sdk.callTool({ name: "add_stickies", arguments: { stickies: [{ text: "Place order", kind: "command" }] } })) as CallToolResult);
    expect(body.formatNote).toBeUndefined();
  });

  it("notes a single add_sticky outside the format", async () => {
    const { sdk } = await serverWith("big-picture");
    const body = json((await sdk.callTool({ name: "add_sticky", arguments: { text: "Order", kind: "aggregate", x: 0, y: 0 } })) as CallToolResult);
    expect(body.id).toBe(ID(9));
    expect(body.formatNote).toBe(
      "1 sticky is outside the Big Picture kinds: aggregate. It landed. Ask the people whether to keep it, or suggest the format that uses it.",
    );
  });

  it("names the format in the add_stickies text and in every prompt", async () => {
    const { sdk } = await serverWith("software-design");
    const { tools } = await sdk.listTools();
    expect(tools.find((tool) => tool.name === "add_stickies")?.description).toMatch(/current workshop format/);
    expect(tools.find((tool) => tool.name === "set_format")?.description).toMatch(/only when a person chooses/);
    const { prompts } = await sdk.listPrompts();
    expect(prompts.map((entry) => entry.name)).toEqual(expect.arrayContaining(["follow_format", "process_modelling", "software_design"]));
    const result = await sdk.getPrompt({ name: "follow_format", arguments: {} });
    const text = result.messages.map((message) => (message.content.type === "text" ? message.content.text : "")).join("\n");
    expect(text).toContain("Format guide: Software Design");
    expect(text).toMatch(/Follow the board's workshop format/);
  });
});
