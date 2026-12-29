// 0000199 (ADR-0199) U4: the guidance treats a freeform timeline as the norm, with lanes and arrows kept rare.
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ApiError, type ApiClient } from "../src/apiClient";
import { METHOD_GUIDE } from "../src/methodGuide";
import { createMcpServer } from "../src/server";

let sdk: Client;
let close: () => Promise<void>;

beforeAll(async () => {
  const client: ApiClient = {
    request: async () => {
      throw new ApiError(400, "no-board");
    },
  };
  const mcp = createMcpServer({ config: { url: "http://127.0.0.1:1", canvas: "none", token: "esa_x" }, client, log: () => {} });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await mcp.server.connect(serverTransport);
  sdk = new Client({ name: "freeform-test", version: "0.0.0" });
  await sdk.connect(clientTransport);
  close = async () => {
    await sdk.close();
    await mcp.close();
  };
});

afterAll(async () => {
  await close?.();
});

async function prompt(name: string): Promise<{ title?: string; description?: string; text: string }> {
  const { prompts } = await sdk.listPrompts();
  const listed = prompts.find((entry) => entry.name === name);
  const result = await sdk.getPrompt({ name, arguments: {} });
  const text = result.messages.map((message) => (message.content.type === "text" ? message.content.text : "")).join("\n");
  return { title: listed?.title, description: listed?.description, text };
}

describe("REQ-004: freeform guidance", () => {
  it("AC-1 and AC-2: the pivotal prompt is about pivotal events alone and pushes no lanes", async () => {
    const pivotal = await prompt("pivotal_events");
    expect(pivotal.title).toBe("Pivotal events");
    expect(pivotal.description).not.toMatch(/lane/i);
    expect(pivotal.text).toMatch(/freeform timeline/i);
    expect(pivotal.text).not.toMatch(/propose lanes/i);
    expect(pivotal.text).toMatch(/lanes only when the people ask/i);
  });

  it("AC-3: the people and systems prompt keeps connectors rare", async () => {
    const people = await prompt("people_and_systems");
    expect(people.text).toMatch(/connectors rarely/i);
    expect(people.text).toMatch(/the timeline cannot/i);
  });

  it("AC-1 to AC-3: the method guide separates pivotal events from lanes and keeps lanes and arrows rare", () => {
    expect(METHOD_GUIDE).toMatch(/4\. \*\*Pivotal events\.\*\*/);
    expect(METHOD_GUIDE).not.toMatch(/Pivotal events and lanes/);
    expect(METHOD_GUIDE).toMatch(/freeform timeline of events is the norm/i);
    expect(METHOD_GUIDE).toMatch(/several flows clearly run side by side/i);
    expect(METHOD_GUIDE).toMatch(/connectors rarely/i);
  });

  it("AC-4: add_pivotal_event no longer names the lane strip", async () => {
    const { tools } = await sdk.listTools();
    const text = tools.find((tool) => tool.name === "add_pivotal_event")?.description ?? "";
    expect(text).not.toMatch(/Pivotal events lane/);
    expect(text).toMatch(/dashed boundary line/);
  });
});

describe("REQ-009: concise sticky text", () => {
  const RULE = /two to five words in the past tense/;

  it("AC-1 and AC-2: every prompt asks for short sticky text", async () => {
    const { prompts } = await sdk.listPrompts();
    for (const { name } of prompts) {
      const args: Record<string, string> = name === "seed_timeline" ? { description: "Booking a ferry" } : {};
      const result = await sdk.getPrompt({ name, arguments: args });
      const text = result.messages.map((message) => (message.content.type === "text" ? message.content.text : "")).join("\n");
      expect(text, name).toMatch(RULE);
      expect(text, name).toMatch(/note or a glossary sticky/);
    }
  });

  it("AC-1 to AC-3: the method guide, add_sticky, and add_stickies ask for short text and send detail to a note", async () => {
    expect(METHOD_GUIDE).toMatch(RULE);
    expect(METHOD_GUIDE).toMatch(/"Order placed"/);
    expect(METHOD_GUIDE).toMatch(/note or a glossary sticky/);
    const { tools } = await sdk.listTools();
    for (const name of ["add_sticky", "add_stickies"]) {
      const text = tools.find((tool) => tool.name === name)?.description ?? "";
      expect(text, name).toMatch(RULE);
      expect(text, name).toMatch(/note or a glossary sticky/);
    }
  });
});

describe("0000200 REQ-005 (ADR-0200): a dense, slightly messy wall is normal", () => {
  const DENSE = /dense, slightly messy wall is normal/;
  const ASK = /only when people ask for a tidy board/;

  it("AC-1: every prompt and the method guide say a dense wall is normal, and tidy only on request", async () => {
    const { prompts } = await sdk.listPrompts();
    for (const { name } of prompts) {
      const args: Record<string, string> = name === "seed_timeline" ? { description: "Booking a ferry" } : {};
      const result = await sdk.getPrompt({ name, arguments: args });
      const text = result.messages.map((message) => (message.content.type === "text" ? message.content.text : "")).join("\n");
      expect(text, name).toMatch(DENSE);
      expect(text, name).toMatch(ASK);
    }
    expect(METHOD_GUIDE).toMatch(DENSE);
    expect(METHOD_GUIDE).toMatch(ASK);
  });

  it("AC-2: add_stickies packs the wall, and arrange_board runs only when people ask", async () => {
    const { tools } = await sdk.listTools();
    const add = tools.find((tool) => tool.name === "add_stickies")?.description ?? "";
    expect(add).toMatch(DENSE);
    expect(add).toMatch(/overlap/);
    expect(add).not.toMatch(/empty column/);
    const arrange = tools.find((tool) => tool.name === "arrange_board")?.description ?? "";
    expect(arrange).toMatch(ASK);
    expect(arrange).toMatch(/no overlap/);
  });
});
