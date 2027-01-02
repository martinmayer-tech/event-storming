// 0000237 REQ-006: the connector tools take styles, labels, and item ends, and layout_items lines up stickies and items.
import { getItem, getSticky, listConnectors, type Connector, type Item, type Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resultText, startHarness, type Harness } from "./harness";

interface JsonSchema {
  type?: string;
  description?: string;
  enum?: unknown[];
  items?: JsonSchema;
  properties?: Record<string, JsonSchema>;
}

describe("0000237 REQ-006: connector and layout tools", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1: an agent adds a curved connector with a label between two shapes and patches it to elbow", async () => {
    const canvas = h.fresh("styled-connector");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const a = (await mcp.call("add_item", { type: "shape", shape: "rectangle", text: "Order", x: 0, y: 0 })).structuredContent as Item;
    const b = (await mcp.call("add_item", { type: "shape", shape: "diamond", x: 400, y: 0 })).structuredContent as Item;

    const added = await mcp.call("add_connector", { from: a.id, to: b.id, style: "curved", label: "then" });
    expect(added.isError).toBeFalsy();
    const connector = added.structuredContent as Connector;
    expect(connector).toMatchObject({ from: a.id, to: b.id, style: "curved", label: "then" });

    const patched = await mcp.call("update_connector", { id: connector.id, style: "elbow" });
    expect(patched.structuredContent).toMatchObject({ id: connector.id, style: "elbow", label: "then" });
    expect((await mcp.call("list_connectors")).structuredContent).toEqual({
      connectors: [expect.objectContaining({ id: connector.id, style: "elbow", label: "then" })],
    });
    await expect.poll(() => listConnectors(browser.document)[0]?.style).toBe("elbow");

    const summary = (await mcp.call("get_board_summary")).structuredContent as { summary: string };
    expect(summary.summary).toContain(`item "Order" -> (diamond ${b.id.slice(0, 8)})`);
  });

  it("AC-3: a bad style, an empty patch, or an unknown action fails, and nothing changes", async () => {
    const canvas = h.fresh("bad-layout");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const a = (await mcp.call("add_sticky", { text: "A", x: 0, y: 0 })).structuredContent as Sticky;
    const b = (await mcp.call("add_sticky", { text: "B", x: 300, y: 80 })).structuredContent as Sticky;
    expect((await mcp.call("add_connector", { from: a.id, to: b.id, style: "wavy" })).isError).toBe(true);
    const connector = (await mcp.call("add_connector", { from: a.id, to: b.id })).structuredContent as Connector;
    expect((await mcp.call("update_connector", { id: connector.id })).isError).toBe(true);
    expect((await mcp.call("layout_items", { ids: [a.id, b.id], action: "align-diagonal" })).isError).toBe(true);
    const few = await mcp.call("layout_items", { ids: [a.id, b.id], action: "distribute-vertical" });
    expect(resultText(few)).toMatch(/^400 invalid-layout: .*3/);
    expect(listConnectors(browser.document)).toEqual([expect.objectContaining({ id: connector.id })]);
    expect(listConnectors(browser.document)[0]).not.toHaveProperty("style");
    expect(getSticky(browser.document, b.id)?.y).toBe(80);
  });

  it("AC-2: layout_items with align-top moves three stickies and two items to one top", async () => {
    const canvas = h.fresh("layout");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const stickies = await Promise.all(
      [
        [0, 120],
        [300, 40],
        [600, 200],
      ].map(async ([x, y]) => ((await mcp.call("add_sticky", { text: `S${x}`, x, y })).structuredContent as Sticky).id),
    );
    const items = [
      ((await mcp.call("add_item", { type: "shape", shape: "rectangle", x: 900, y: 90 })).structuredContent as Item).id,
      ((await mcp.call("add_item", { type: "text", text: "Note", x: 1200, y: 160 })).structuredContent as Item).id,
    ];
    const result = await mcp.call("layout_items", { ids: [...stickies, ...items], action: "align-top" });
    expect(result.isError).toBeFalsy();
    const { moved } = result.structuredContent as { moved: { id: string; y: number }[] };
    expect(moved).toHaveLength(4);
    await expect
      .poll(() => [...stickies.map((id) => getSticky(browser.document, id)?.y), ...items.map((id) => getItem(browser.document, id)?.y)])
      .toEqual([40, 40, 40, 40, 40]);
  });

  it("a viewer agent cannot update a connector or lay out", async () => {
    const canvas = h.fresh("layout-viewer");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const a = (await editor.call("add_sticky", { text: "A", x: 0, y: 0 })).structuredContent as Sticky;
    const b = (await editor.call("add_sticky", { text: "B", x: 300, y: 80 })).structuredContent as Sticky;
    const connector = (await editor.call("add_connector", { from: a.id, to: b.id })).structuredContent as Connector;
    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    expect(resultText(await viewer.call("update_connector", { id: connector.id, arrow: "none" }))).toBe("403 read-only");
    expect(resultText(await viewer.call("layout_items", { ids: [a.id, b.id], action: "align-left" }))).toBe("403 read-only");
  });

  it("describes item ends, the styles, and the nine layout actions in the schemas", async () => {
    const canvas = h.fresh("layout-schema");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const { tools } = await mcp.client.listTools();
    const byName = new Map(tools.map((tool) => [tool.name, tool]));
    const add = byName.get("add_connector")!;
    expect(add.description).toMatch(/sticky or an item/);
    const addSchema = add.inputSchema as JsonSchema;
    expect(addSchema.properties?.style?.enum).toEqual(["straight", "elbow", "curved"]);
    expect(addSchema.properties?.arrow?.enum).toEqual(["end", "start", "both", "none"]);
    const update = byName.get("update_connector")!.inputSchema as JsonSchema;
    expect(Object.keys(update.properties ?? {}).sort()).toEqual(["arrow", "id", "label", "style"]);
    const layout = byName.get("layout_items")!;
    expect((layout.inputSchema as JsonSchema).properties?.action?.enum).toHaveLength(9);
    for (const action of ["align-left", "align-centre", "distribute-horizontal", "tidy"]) expect(layout.description).toContain(action);
    expect(layout.description).toMatch(/stickies and items/);
    expect(layout.description).toMatch(/one step/);
  });
});
