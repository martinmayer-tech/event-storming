import { listConnectors, listFrames, listLanes, type Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resultText, startHarness, type Harness } from "./harness";

describe("REQ-003: board object tools on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1: an agent lists, adds, updates, and deletes lanes and frames", async () => {
    const canvas = h.fresh("objects");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });

    expect((await mcp.call("list_lanes")).structuredContent).toEqual({ lanes: [] });
    const lane = (await mcp.call("add_lane", { name: "Customer", y: 0 })).structuredContent as { id: string };
    await expect.poll(() => listLanes(browser.document).map((entry) => entry.name)).toEqual(["Customer"]);
    const moved = await mcp.call("update_lane", { id: lane.id, y: 300, height: 120 });
    expect(moved.structuredContent).toMatchObject({ id: lane.id, y: 300, height: 120 });
    expect((await mcp.call("delete_lane", { id: lane.id })).structuredContent).toEqual({ deleted: true, id: lane.id });

    const frame = (await mcp.call("add_frame", { name: "Checkout", x: 0, y: 0, width: 500, height: 300 })).structuredContent as {
      id: string;
    };
    expect((await mcp.call("list_frames")).structuredContent).toEqual({ frames: [expect.objectContaining({ id: frame.id })] });
    expect((await mcp.call("update_frame", { id: frame.id, name: "Payment" })).structuredContent).toMatchObject({ name: "Payment" });
    await expect.poll(() => listFrames(browser.document)[0]?.name).toBe("Payment");
    expect((await mcp.call("delete_frame", { id: frame.id })).isError).toBeFalsy();
    const gone = await mcp.call("delete_frame", { id: frame.id });
    expect(resultText(gone)).toBe("404 frame-not-found");
  });

  it("AC-2 and AC-3: an agent connects stickies and marks a pivotal event", async () => {
    const canvas = h.fresh("connectors");
    const browser = await h.claim(canvas);
    const mcp = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const a = (await mcp.call("add_sticky", { text: "Paid", x: 0, y: 0, pivotal: true })).structuredContent as Sticky;
    expect(a.pivotal).toBe(true);
    const b = (await mcp.call("add_sticky", { text: "Checkout", kind: "label", x: 0, y: 0 })).structuredContent as Sticky;
    expect(b.kind).toBe("label");
    expect((await mcp.call("update_sticky", { id: a.id, pivotal: false })).structuredContent).not.toHaveProperty("pivotal");

    const connector = (await mcp.call("add_connector", { from: a.id, to: b.id })).structuredContent as { id: string };
    await expect.poll(() => listConnectors(browser.document).length).toBe(1);
    expect((await mcp.call("list_connectors")).structuredContent).toEqual({
      connectors: [expect.objectContaining({ id: connector.id, from: a.id, to: b.id })],
    });
    expect(resultText(await mcp.call("add_connector", { from: a.id, to: a.id }))).toBe(
      "400 invalid-connector: A connector cannot join a sticky to itself",
    );
    expect((await mcp.call("delete_connector", { id: connector.id })).structuredContent).toEqual({ deleted: true, id: connector.id });
  });
});
