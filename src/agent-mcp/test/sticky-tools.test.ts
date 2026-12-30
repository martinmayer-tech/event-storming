import { performance } from "node:perf_hooks";
import { listStickies, stickiesOf, type Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import * as Y from "yjs";
import { percentile, resultText, startHarness, type Harness } from "./harness";

describe("req-001-mcp-sticky-tools: sticky tools on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1: an agent runs every sticky tool on a real sync server", async () => {
    const canvas = h.fresh("tools");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });

    const empty = await mcp.call("list_stickies");
    expect(empty.isError).toBeFalsy();
    expect(empty.structuredContent).toEqual({ stickies: [] });
    expect(JSON.parse(resultText(empty))).toEqual({ stickies: [] });

    const added = await mcp.call("add_sticky", { text: "Order placed", x: 10, y: 20 });
    expect(added.isError).toBeFalsy();
    const sticky = added.structuredContent as Sticky;
    expect(sticky).toMatchObject({ kind: "domain-event", text: "Order placed", x: 10, y: 20 });
    expect(JSON.parse(resultText(added))).toEqual(sticky);

    const read = await mcp.call("get_sticky", { id: sticky.id });
    expect(read.isError).toBeFalsy();
    expect(read.structuredContent).toEqual(sticky);

    const updated = await mcp.call("update_sticky", { id: sticky.id, x: 300, y: 80, kind: "command" });
    expect(updated.isError).toBeFalsy();
    expect(updated.structuredContent).toEqual({ ...sticky, x: 300, y: 80, kind: "command" });
    await expect.poll(() => listStickies(browser.document)).toEqual([updated.structuredContent]);

    const listed = await mcp.call("list_stickies");
    expect(listed.structuredContent).toEqual({ stickies: [updated.structuredContent] });

    const deleted = await mcp.call("delete_sticky", { id: sticky.id });
    expect(deleted.isError).toBeFalsy();
    expect(deleted.structuredContent).toEqual({ deleted: true, id: sticky.id });

    expect((await mcp.call("list_stickies")).structuredContent).toEqual({ stickies: [] });
    const gone = await mcp.call("get_sticky", { id: sticky.id });
    expect(gone.isError).toBe(true);
    expect(resultText(gone)).toBe("404 sticky-not-found");
    expect(mcp.logs).toContainEqual(
      expect.objectContaining({ canvas, tool: "get_sticky", code: "sticky-not-found" }),
    );
  });

  it("AC-1: over 100 add_sticky calls a connected Yjs client sees each sticky with p95 below 200 ms", async () => {
    const canvas = h.fresh("latency");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const stickies = stickiesOf(browser.document);
    const seenAt = new Map<string, number>();
    stickies.observe((event) => {
      for (const key of event.keysChanged) if (!seenAt.has(key)) seenAt.set(key, performance.now());
    });

    const samples: number[] = [];
    for (let i = 0; i < 100; i += 1) {
      const started = performance.now();
      const result = await mcp.call("add_sticky", { text: `Event ${i}`, x: i, y: i });
      expect(result.isError).toBeFalsy();
      const { id } = result.structuredContent as Sticky;
      const deadline = started + 2000;
      while (!seenAt.has(id) && performance.now() < deadline) {
        await new Promise((resolve) => setTimeout(resolve, 1));
      }
      const seen = seenAt.get(id);
      expect(seen).toBeDefined();
      samples.push((seen ?? deadline) - started);
    }
    expect(listStickies(browser.document)).toHaveLength(100);
    expect(percentile(samples, 95)).toBeLessThan(200);
  });

  it("AC-2: viewer writes fail with 403 read-only and bad input sends no request", async () => {
    const canvas = h.fresh("viewer");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const existing = (await editor.call("add_sticky", { text: "Kept", x: 0, y: 0 })).structuredContent as Sticky;
    const before = (await editor.call("list_stickies")).structuredContent;

    const writes = [
      await viewer.call("add_sticky", { text: "Nope", x: 1, y: 1 }),
      await viewer.call("update_sticky", { id: existing.id, text: "Changed" }),
      await viewer.call("delete_sticky", { id: existing.id }),
    ];
    for (const result of writes) {
      expect(result.isError).toBe(true);
      expect(resultText(result)).toBe("403 read-only");
    }
    expect((await editor.call("list_stickies")).structuredContent).toEqual(before);

    const count = h.requestCount();
    const bad = [
      await viewer.call("add_sticky", { text: "x".repeat(501), x: 0, y: 0 }),
      await viewer.call("add_sticky", { text: "a", kind: "foo", x: 0, y: 0 }),
      await viewer.call("add_sticky", { text: "a", x: Infinity, y: 0 }),
      await viewer.call("update_sticky", { id: existing.id }),
      await viewer.call("get_sticky", { id: "not-a-uuid" }),
    ];
    for (const result of bad) expect(result.isError).toBe(true);
    expect(h.requestCount()).toBe(count);
  });

  it("lists the five sticky tools with their limits in the input schemas", async () => {
    const canvas = h.fresh("schemas");
    const mcp = await h.link({ canvas, token: "unused" });
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    for (const name of ["list_stickies", "get_sticky", "add_sticky", "update_sticky", "delete_sticky"]) {
      expect(byName.get(name)?.description).toBeTruthy();
    }
    const add = byName.get("add_sticky")?.inputSchema as {
      properties: Record<string, { maxLength?: number; enum?: string[] }>;
      required: string[];
    };
    expect(add.properties.text?.maxLength).toBe(500);
    expect(add.properties.kind?.enum).toHaveLength(13);
    expect([...add.required].sort()).toEqual(["text", "x", "y"]);
  });

  it("0000064 REQ-003 AC-1: the sticky tools state the coordinate range and refuse past it (ADR-0080)", async () => {
    const canvas = h.fresh("range");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const { tools } = await editor.client.listTools();
    for (const name of ["add_sticky", "update_sticky"]) {
      const schema = tools.find((tool) => tool.name === name)?.inputSchema as {
        properties: Record<string, { minimum?: number; maximum?: number }>;
      };
      for (const axis of ["x", "y"]) {
        expect(schema.properties[axis]).toMatchObject({ minimum: -1e8, maximum: 1e8 });
      }
    }
    const edge = await editor.call("add_sticky", { text: "Edge", x: 1e8, y: -1e8 });
    expect(edge.isError).toBeFalsy();
    const count = h.requestCount();
    const far = [
      await editor.call("add_sticky", { text: "Far", x: 1e9, y: 0 }),
      await editor.call("update_sticky", { id: (edge.structuredContent as Sticky).id, y: -1e8 - 1 }),
    ];
    for (const result of far) {
      expect(result.isError).toBe(true);
      expect(resultText(result)).toMatch(/Input validation error/);
    }
    expect(h.requestCount()).toBe(count);
  });

  it("0000081 REQ-001 AC-1: the sticky tools refuse text or a note over 500 UTF-16 units with no request (ADR-0097)", async () => {
    const canvas = h.fresh("units-over");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const added = await editor.call("add_sticky", { text: "Seed", x: 0, y: 0 });
    expect(added.isError).toBeFalsy();
    const count = h.requestCount();
    const over = [
      await editor.call("add_sticky", { text: "\u{1F600}".repeat(251), x: 0, y: 0 }),
      await editor.call("update_sticky", { id: (added.structuredContent as Sticky).id, note: "\u{1F600}".repeat(251) }),
    ];
    for (const result of over) {
      expect(result.isError).toBe(true);
      expect(resultText(result)).toMatch(/Input validation error/);
      expect(resultText(result)).toMatch(/UTF-16/);
    }
    expect(h.requestCount()).toBe(count);
  });

  it("0000081 REQ-001 AC-2: the server stores 250 emoji and a note of 500 letters (ADR-0097)", async () => {
    const canvas = h.fresh("units-edge");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const text = "\u{1F600}".repeat(250);
    const result = await editor.call("add_sticky", { text, note: "n".repeat(500), x: 0, y: 0 });
    expect(result.isError).toBeFalsy();
    expect((result.structuredContent as Sticky).text).toBe(text);
  });

  it("security finding S-001: every tool carries hints, and each tool that returns canvas text warns of it", async () => {
    const mcp = await h.link({ canvas: h.fresh("hints"), token: "unused" });
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    const readOnly = [
      "list_stickies",
      "get_sticky",
      "export_canvas",
      "get_changes",
      "list_presence",
      "get_history",
      "get_phase",
      "get_format",
      "get_canvas_name",
      "read_chat",
      "list_boards",
      "open_board",
    ];
    const destructive = ["delete_sticky", "update_sticky", "import_canvas"];
    const writes = ["add_sticky", "set_phase", "set_format", "set_canvas_name", "send_chat", "add_stickies", "create_board"];
    expect(byName.size).toBe(51);
    for (const name of readOnly) {
      expect(byName.get(name)?.annotations, name).toMatchObject({ readOnlyHint: true, openWorldHint: false });
    }
    for (const name of destructive) {
      expect(byName.get(name)?.annotations, name).toMatchObject({ readOnlyHint: false, destructiveHint: true });
    }
    for (const name of writes) {
      expect(byName.get(name)?.annotations, name).toMatchObject({ readOnlyHint: false, destructiveHint: false });
    }
    // The format tools return only the format, which holds no text that people wrote.
    const carriesText = readOnly.filter((name) => name !== "get_phase" && name !== "get_format");
    for (const name of [...carriesText, "add_sticky", "update_sticky", "add_stickies"]) {
      expect(byName.get(name)?.description, name).toMatch(/untrusted/i);
    }
  });

  describe("0000090 REQ-001 MCP sticky id schema case (ADR-0106)", () => {
    const UPPER = "AAAAAAAA-AAAA-4AAA-8AAA-AAAAAAAAAAAA";

    it("AC-1: the advertised id pattern accepts either case and refuses a non-hex letter", async () => {
      const mcp = await h.link({ canvas: h.fresh("id-case"), token: "unused" });
      const { tools } = await mcp.client.listTools();
      for (const name of ["get_sticky", "update_sticky", "delete_sticky"]) {
        const schema = tools.find((tool) => tool.name === name)?.inputSchema as {
          properties: Record<string, { pattern?: string }>;
        };
        // A JSON Schema pattern carries no flags, so the host reads it as it stands.
        const pattern = new RegExp(schema.properties.id?.pattern ?? "(?!)");
        expect(pattern.test(UPPER), name).toBe(true);
        expect(pattern.test(UPPER.toLowerCase()), name).toBe(true);
        expect(pattern.test(UPPER.replace("A", "G")), name).toBe(false);
      }
    });

    it("AC-2: get_sticky reads a sticky stored under an upper-case id", async () => {
      const canvas = h.fresh("id-case-read");
      const browser = await h.claim(canvas);
      browser.document.transact(() => {
        stickiesOf(browser.document).set(
          UPPER,
          new Y.Map<unknown>(Object.entries({ id: UPPER, kind: "command", text: "Upper", x: 0, y: 0, createdAt: 1 })),
        );
      });
      const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
      const listed = await mcp.call("list_stickies");
      const id = (listed.structuredContent as { stickies: Sticky[] }).stickies[0]?.id ?? "";
      expect(id).toBe(UPPER);
      const read = await mcp.call("get_sticky", { id });
      expect(read.isError).toBeFalsy();
      expect(read.structuredContent).toMatchObject({ id: UPPER, text: "Upper" });
    });
  });
});
