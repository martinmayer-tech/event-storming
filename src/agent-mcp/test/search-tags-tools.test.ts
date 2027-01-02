// 0000243 REQ-006: search_board and list_tags, tags on the sticky and item tools, topics, and pictures fitted to items.
import { getItem, getSticky, type Item, type Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resultText, startHarness, type Harness } from "./harness";

describe("0000243 REQ-006: search, tag, and topic tools", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1 and AC-2: an agent tags, lists the tags, and searches by text and tag", async () => {
    const canvas = h.fresh("search-tags");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const sticky = (await mcp.call("add_sticky", { text: "Payment taken", x: 0, y: 0, tags: ["risk"] })).structuredContent as Sticky;
    expect(sticky.tags).toEqual(["risk"]);
    const item = (await mcp.call("add_item", { type: "shape", shape: "rectangle", text: "Payment form", x: 0, y: 300 })).structuredContent as Item;
    const tagged = (await mcp.call("update_item", { id: item.id, tags: ["Risk", "idea"] })).structuredContent as Item;
    expect(tagged.tags).toEqual(["Risk", "idea"]);
    await mcp.call("update_sticky", { id: sticky.id, tags: ["risk", "done"] });
    await expect.poll(() => getSticky(browser.document, sticky.id)?.tags).toEqual(["risk", "done"]);
    await expect.poll(() => getItem(browser.document, item.id)?.tags).toEqual(["Risk", "idea"]);

    expect((await mcp.call("list_tags")).structuredContent).toEqual({
      tags: [
        { name: "risk", count: 2 },
        { name: "done", count: 1 },
        { name: "idea", count: 1 },
      ],
    });
    const found = (await mcp.call("search_board", { query: "payment" })).structuredContent as { matches: Array<{ id: string; kind: string }>; total: number };
    expect(found.total).toBe(2);
    expect(found.matches.map((match) => match.id)).toEqual([sticky.id, item.id]);
    const byTag = (await mcp.call("search_board", { tag: "idea" })).structuredContent as { matches: Array<{ id: string }> };
    expect(byTag.matches.map((match) => match.id)).toEqual([item.id]);
    expect((await mcp.call("search_board", {})).isError).toBe(true);
  });

  it("AC-3: an agent grows a mind map and gets the laid-out places", async () => {
    const canvas = h.fresh("mind-map");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const root = (await mcp.call("add_item", { type: "topic", text: "Launch", x: 0, y: 0 })).structuredContent as Item;
    const child = await mcp.call("add_item", { type: "topic", text: "Marketing", parent: root.id });
    expect(child.isError).toBeFalsy();
    expect((child.structuredContent as Item).x).toBeGreaterThan(root.x + root.width);
    const bad = await mcp.call("add_item", { type: "shape", shape: "circle", parent: root.id, x: 0, y: 0 });
    expect(resultText(bad)).toMatch(/^400/);
  });

  it("draws a picture of chosen items", async () => {
    const canvas = h.fresh("fit-items");
    await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const item = (await mcp.call("add_item", { type: "shape", shape: "circle", x: 5000, y: 5000 })).structuredContent as Item;
    const image = await mcp.call("get_board_image", { area: "stickies", ids: [item.id] });
    expect(image.isError).toBeFalsy();
    expect(image.content[0]).toMatchObject({ type: "image", mimeType: "image/png" });
  });
});
