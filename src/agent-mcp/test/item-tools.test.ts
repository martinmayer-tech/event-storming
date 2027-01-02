// 0000233 REQ-002: the item tools list, add, change, and delete items on a real sync server (ADR-0240).
import { listItems, type Item } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resultText, startHarness, type Harness } from "./harness";

interface JsonSchema {
  type?: string;
  description?: string;
  enum?: unknown[];
  properties?: Record<string, JsonSchema>;
}

describe("0000233 REQ-002: item tools", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1: an editor agent adds a diamond with a colour and text, and the page holds it", async () => {
    const canvas = h.fresh("items");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });

    expect((await mcp.call("list_items")).structuredContent).toEqual({ items: [] });
    const added = await mcp.call("add_item", { type: "shape", shape: "diamond", color: "green", text: "Approve?", x: 40, y: 60 });
    expect(added.isError).toBeFalsy();
    const item = added.structuredContent as Item;
    expect(item).toMatchObject({ type: "shape", shape: "diamond", color: "green", text: "Approve?" });
    await expect.poll(() => listItems(browser.document).map((entry) => entry.shape)).toEqual(["diamond"]);

    const stroke = (await mcp.call("add_item", { type: "stroke", points: [0, 0, 30, 10, 60, 0], tool: "highlighter", x: 0, y: 200 }))
      .structuredContent as Item;
    expect(stroke).toMatchObject({ type: "stroke", tool: "highlighter", thickness: 16 });
    expect((await mcp.call("list_items")).structuredContent).toEqual({ items: [item, stroke] });

    const moved = await mcp.call("update_item", { id: item.id, x: 100, text: "Approved" });
    expect(moved.structuredContent).toMatchObject({ id: item.id, x: 100, text: "Approved" });
    const wrongType = await mcp.call("update_item", { id: item.id, points: [0, 0, 1, 1] });
    expect(wrongType.isError).toBe(true);
    expect(resultText(wrongType)).toMatch(/^400 invalid-item: .*points/);

    expect((await mcp.call("delete_item", { id: item.id })).structuredContent).toEqual({ deleted: true, id: item.id });
    expect(resultText(await mcp.call("delete_item", { id: item.id }))).toBe("404 item-not-found");
    await expect.poll(() => listItems(browser.document).length).toBe(1);
  });

  it("AC-3: a viewer agent lists items and cannot add one", async () => {
    const canvas = h.fresh("items-viewer");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    expect((await mcp.call("list_items")).isError).toBeFalsy();
    expect(resultText(await mcp.call("add_item", { type: "sticky", x: 0, y: 0 }))).toBe("403 read-only");
  });

  it("describes the shapes, colours, tools, and the flat relative point list in the schema", async () => {
    const canvas = h.fresh("items-schema");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    for (const name of ["list_items", "add_item", "update_item", "delete_item"]) expect(byName.has(name), name).toBe(true);
    const add = byName.get("add_item")!.inputSchema as JsonSchema;
    expect(add.properties?.type?.enum).toEqual(["shape", "stroke", "text", "sticky", "topic", "image", "file", "link", "table"]);
    expect(add.properties?.shape?.enum).toHaveLength(8);
    expect(add.properties?.color?.enum).toHaveLength(12);
    expect(add.properties?.tool?.enum).toEqual(["pen", "highlighter"]);
    expect(add.properties?.points?.description).toMatch(/flat/);
    expect(add.properties?.points?.description).toMatch(/relative to the item's x and y/);
    const update = byName.get("update_item")!.inputSchema as JsonSchema;
    expect(update.properties?.locked?.type).toBe("boolean");
    expect(byName.get("list_items")?.annotations).toMatchObject({ readOnlyHint: true });
    expect(byName.get("delete_item")?.annotations).toMatchObject({ destructiveHint: true });
    expect(byName.get("list_items")?.description).toMatch(/untrusted/);
  });
});
