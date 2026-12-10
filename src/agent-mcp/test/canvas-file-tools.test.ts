import type { Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resultText, startHarness, type Harness, type McpLink } from "./harness";

interface CanvasFile {
  format: string;
  version: number;
  canvasId: string;
  exportedAt: string;
  stickies: Sticky[];
}

/** The canvas file cap of the import route, 5 MiB as JSON text. */
const MAX_FILE_BYTES = 5 * 1024 * 1024;

describe("req-002-mcp-canvas-file-tools: canvas file tools on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  async function editorOn(prefix: string): Promise<{ canvas: string; token: string; mcp: McpLink }> {
    const canvas = h.fresh(prefix);
    await h.claim(canvas);
    const token = await h.issue(canvas, "editor");
    return { canvas, token, mcp: await h.link({ canvas, token }) };
  }

  async function stickyCount(mcp: McpLink): Promise<number> {
    return ((await mcp.call("list_stickies")).structuredContent as { stickies: Sticky[] }).stickies.length;
  }

  it("AC-1: export_canvas returns the export body and import_canvas skips a sticky the target holds", async () => {
    const source = await editorOn("export-source");
    for (const [i, text] of ["Order placed", "Order paid", "Order shipped"].entries()) {
      const added = await source.mcp.call("add_sticky", { text, x: i * 100, y: 0 });
      expect(added.isError).toBeFalsy();
    }

    const exported = await source.mcp.call("export_canvas");
    expect(exported.isError).toBeFalsy();
    const file = exported.structuredContent as unknown as CanvasFile;
    expect(JSON.parse(resultText(exported))).toEqual(file);

    const direct = await fetch(`${h.baseUrl}/api/v1/canvases/${source.canvas}/export`, {
      headers: { Authorization: `Bearer ${source.token}` },
    });
    expect(direct.status).toBe(200);
    const body = (await direct.json()) as CanvasFile;
    // Each export stamps its own time, so only exportedAt may differ.
    expect(file).toEqual({ ...body, exportedAt: expect.any(String) });
    expect(file.format).toBe("eventstorming-canvas");
    expect(file.version).toBe(2);
    expect(file.stickies).toHaveLength(3);

    const target = await editorOn("import-target");
    const seeded = await target.mcp.call("import_canvas", { file: { ...file, stickies: [file.stickies[0]] } });
    expect(seeded.structuredContent).toEqual({ imported: 1, skipped: 0 });
    expect(await stickyCount(target.mcp)).toBe(1);

    const imported = await target.mcp.call("import_canvas", { file });
    expect(imported.isError).toBeFalsy();
    expect(imported.structuredContent).toEqual({ imported: 2, skipped: 1 });
    expect(JSON.parse(resultText(imported))).toEqual({ imported: 2, skipped: 1 });
    expect(await stickyCount(target.mcp)).toBe(3);
  });

  it("AC-2: an empty canvas exports version 2 with no stickies and imports nothing", async () => {
    const { mcp } = await editorOn("empty");

    const exported = await mcp.call("export_canvas");
    expect(exported.isError).toBeFalsy();
    const file = exported.structuredContent as unknown as CanvasFile;
    expect(file.version).toBe(2);
    expect(file.stickies).toHaveLength(0);

    const imported = await mcp.call("import_canvas", { file });
    expect(imported.isError).toBeFalsy();
    expect(imported.structuredContent).toEqual({ imported: 0, skipped: 0 });
  });

  it("AC-3: viewer imports and bad files fail, and bad file inputs send no request", async () => {
    const { canvas, mcp: editor } = await editorOn("bad-files");
    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const sticky = {
      id: "0b6f8c1e-2a7d-4c43-9e7a-5d1f3b2a6c90",
      kind: "domain-event",
      text: "Imported",
      x: 0,
      y: 0,
      createdAt: new Date().toISOString(),
    };
    const file = {
      ...((await editor.call("export_canvas")).structuredContent as unknown as CanvasFile),
      stickies: [sticky],
    };

    const readOnly = await viewer.call("import_canvas", { file });
    expect(readOnly.isError).toBe(true);
    expect(resultText(readOnly)).toBe("403 read-only");

    const versionThree = await editor.call("import_canvas", { file: { ...file, version: 3 } });
    expect(versionThree.isError).toBe(true);
    expect(resultText(versionThree)).toBe("400 invalid-canvas-file");
    expect(editor.logs).toContainEqual(
      expect.objectContaining({ canvas, tool: "import_canvas", code: "invalid-canvas-file" }),
    );

    const count = h.requestCount();
    const bad = [
      await editor.call("import_canvas", { file: JSON.stringify(file) }),
      await editor.call("import_canvas", {}),
      await editor.call("import_canvas", { file: [file] }),
    ];
    for (const result of bad) expect(result.isError).toBe(true);
    expect(h.requestCount()).toBe(count);

    expect(await stickyCount(editor)).toBe(0);
  });

  it("AC-3: a file over 5 MiB as JSON text fails with no request", async () => {
    const { mcp } = await editorOn("oversized");
    const file = {
      format: "eventstorming-canvas",
      version: 1,
      canvasId: "oversized",
      exportedAt: new Date().toISOString(),
      padding: "x".repeat(MAX_FILE_BYTES),
      stickies: [],
    };

    const count = h.requestCount();
    const result = await mcp.call("import_canvas", { file });
    expect(result.isError).toBe(true);
    expect(resultText(result)).toBe("0 file-too-large");
    expect(h.requestCount()).toBe(count);
  });

  it("lists both canvas file tools with descriptions", async () => {
    const mcp = await h.link({ canvas: h.fresh("schemas"), token: "unused" });
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    expect(byName.get("export_canvas")?.description).toBeTruthy();
    const importTool = byName.get("import_canvas");
    expect(importTool?.description).toContain("5 MiB");
    const schema = importTool?.inputSchema as { properties: Record<string, { type?: string }>; required: string[] };
    expect(schema.properties.file?.type).toBe("object");
    expect(schema.required).toEqual(["file"]);
  });
});
