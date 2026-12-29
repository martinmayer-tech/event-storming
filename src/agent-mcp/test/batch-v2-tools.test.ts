// 0000191 REQ-005 AC-1: add_stickies takes lanes, frames, connectors, a lane and a key per sticky,
// and pivotalLabel, so one call builds a whole flow (ADR-0197).
import type { Connector, Frame, Lane, Sticky } from "@event-storming/board-model";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { resultText, startHarness, type Harness } from "./harness";

/** Agent stickies move by seeded offsets of up to 12 across and 10 down (ADR-0200), so two lined-up stickies differ by 24 at most. */
function expectNear(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(24);
}

type OutSticky = { id: string; key?: string; kind: string; text: string; x: number; y: number };
type OutLane = { id: string; key?: string; name: string; y: number; height: number };
type OutFrame = { id: string; key?: string; name: string; x: number; y: number; width: number; height: number };
type OutConnector = { id: string; from: string; to: string };
type Out = { batch: string; count: number; stickies: OutSticky[]; lanes: OutLane[]; frames: OutFrame[]; connectors: OutConnector[] };

describe("0000191 REQ-005 AC-1: add_stickies builds lanes, frames, and connectors in one batch", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  async function editor(prefix: string) {
    const canvas = h.fresh(prefix);
    await h.claim(canvas);
    return h.link({ canvas, token: await h.issue(canvas, "editor") });
  }

  it("lays out each lane as a row, people above their event and hotspots below, and returns every key", async () => {
    const mcp = await editor("batch-v2");
    const result = await mcp.call("add_stickies", {
      lanes: [
        { key: "id", name: "Identity" },
        { key: "boards", name: "Boards" },
      ],
      stickies: [
        { key: "signed", text: "Person signed in", lane: "id" },
        { key: "created", text: "Board created", lane: "boards", pivotalLabel: "Phase 2: boards" },
        { key: "added", text: "Sticky added", lane: "boards" },
        { key: "person", text: "Facilitator", kind: "actor", event: 1, lane: "boards" },
        { key: "kc", text: "Keycloak", kind: "external-system", event: 0, lane: "id" },
        { key: "clash", text: "Offline edits can clash?", kind: "hotspot", event: 2, lane: "boards" },
      ],
      connectors: [
        { from: "signed", to: "created" },
        { from: "created", to: "added" },
      ],
      frames: [{ key: "flow", name: "Board flow", around: ["created", "added"] }],
    });
    expect(result.isError, resultText(result)).toBeFalsy();
    const out = result.structuredContent as unknown as Out;
    expect(JSON.parse(resultText(result))).toEqual(out);
    expect(out.count).toBe(6);
    expect(out.stickies.map((s) => s.key)).toEqual(["signed", "created", "added", "person", "kc", "clash"]);
    for (const sticky of out.stickies) expect(Object.keys(sticky).sort()).toEqual(["id", "key", "kind", "text", "x", "y"]);
    expect(out.lanes.map((l) => [l.key, l.name])).toEqual([
      ["id", "Identity"],
      ["boards", "Boards"],
    ]);
    expect(out.frames.map((f) => [f.key, f.name])).toEqual([["flow", "Board flow"]]);
    expect(out.connectors).toHaveLength(2);

    const byKey = new Map(out.stickies.map((s) => [s.key, s]));
    const [signed, created, added, person, kc, clash] = ["signed", "created", "added", "person", "kc", "clash"].map(
      (key) => byKey.get(key) as OutSticky,
    ) as [OutSticky, OutSticky, OutSticky, OutSticky, OutSticky, OutSticky];
    const [identity, boards] = out.lanes as [OutLane, OutLane];
    // Each lane is a row: its events sit inside its band.
    expect(signed.y).toBeGreaterThanOrEqual(identity.y);
    expect(signed.y).toBeLessThan(identity.y + identity.height);
    expect(created.y).toBeGreaterThanOrEqual(boards.y);
    expectNear(created.y, added.y);
    // Time runs left to right across lanes.
    expect(created.x).toBeGreaterThan(signed.x);
    expect(added.x).toBeGreaterThan(created.x);
    // People and systems stack above their event, hotspots below.
    expectNear(person.x, created.x);
    expect(person.y).toBeLessThan(created.y);
    expectNear(kc.x, signed.x);
    expect(kc.y).toBeLessThan(signed.y);
    expectNear(clash.x, added.x);
    expect(clash.y).toBeGreaterThan(added.y);
    // Connectors name the ids of the stickies their keys named.
    expect(out.connectors.map((c) => [c.from, c.to])).toEqual([
      [signed.id, created.id],
      [created.id, added.id],
    ]);
    // The frame holds the stickies around which it was drawn.
    const [frame] = out.frames as [OutFrame];
    for (const sticky of [created, added]) {
      expect(sticky.x).toBeGreaterThanOrEqual(frame.x);
      expect(sticky.x).toBeLessThan(frame.x + frame.width);
      expect(sticky.y).toBeGreaterThanOrEqual(frame.y);
      expect(sticky.y).toBeLessThan(frame.y + frame.height);
    }

    // Everything carries the batch. The old label marks the event pivotal, and its text goes nowhere (ADR-0198).
    const stickies = ((await mcp.call("list_stickies")).structuredContent as { stickies: Sticky[] }).stickies;
    const stored = stickies.find((s) => s.id === created.id);
    expect(stored).toMatchObject({ pivotal: true, batch: out.batch });
    expect(stored).not.toHaveProperty("pivotalLabel");
    expect(JSON.stringify(stickies)).not.toContain("Phase 2: boards");
    const lanes = ((await mcp.call("list_lanes")).structuredContent as { lanes: Lane[] }).lanes;
    expect(lanes.every((lane) => lane.batch === out.batch)).toBe(true);
    const frames = ((await mcp.call("list_frames")).structuredContent as { frames: Frame[] }).frames;
    expect(frames.every((f) => f.batch === out.batch)).toBe(true);
    const connectors = ((await mcp.call("list_connectors")).structuredContent as { connectors: Connector[] }).connectors;
    expect(connectors.every((c) => c.batch === out.batch)).toBe(true);
  });

  it("puts a sticky in a lane already on the board by its name, and joins a sticky already on the board by id", async () => {
    const mcp = await editor("batch-v2-board");
    const lane = (await mcp.call("add_lane", { name: "Payments", y: 1000, height: 400 })).structuredContent as Lane;
    const old = (await mcp.call("add_sticky", { text: "Cart filled", x: 0, y: 1100 })).structuredContent as Sticky;
    const result = await mcp.call("add_stickies", {
      stickies: [{ key: "paid", text: "Order paid", lane: "Payments" }],
      connectors: [{ from: old.id, to: "paid" }],
    });
    expect(result.isError, resultText(result)).toBeFalsy();
    const out = result.structuredContent as unknown as Out;
    const [paid] = out.stickies as [OutSticky];
    expect(paid.y).toBeGreaterThanOrEqual(lane.y);
    expect(paid.y).toBeLessThan(lane.y + lane.height);
    expect(out.connectors.map((c) => [c.from, c.to])).toEqual([[old.id, paid.id]]);
  });

  it("takes a batch of lanes alone", async () => {
    const mcp = await editor("batch-v2-lanes");
    const result = await mcp.call("add_stickies", { lanes: [{ name: "Identity" }] });
    expect(result.isError, resultText(result)).toBeFalsy();
    const out = result.structuredContent as unknown as Out;
    expect(out.count).toBe(0);
    expect(out.lanes).toHaveLength(1);
  });

  it("refuses bad keys, ends, frames, and labels at the schema level, before any request", async () => {
    const mcp = await editor("batch-v2-schema");
    const before = h.requestCount();
    const refused = async (args: Record<string, unknown>, why: string) => {
      const result = await mcp.call("add_stickies", args);
      expect(result.isError, why).toBe(true);
      expect(resultText(result), why).not.toMatch(/^\d{3} /);
    };
    await refused({}, "an empty batch");
    await refused({ stickies: [] }, "an empty sticky list and nothing else");
    await refused({ stickies: [{ key: "a", text: "A" }, { key: "a", text: "B" }] }, "a repeated key");
    await refused({ stickies: [{ key: "bad key!", text: "A" }] }, "a key with a space");
    await refused({ stickies: [{ key: "a", text: "A" }], connectors: [{ from: "a", to: "nope" }] }, "an unknown end");
    await refused({ stickies: [{ key: "a", text: "A" }], connectors: [{ from: "a", to: "a" }] }, "a sticky joined to itself");
    await refused({ stickies: [{ key: "a", text: "A" }], frames: [{ name: "F" }] }, "a frame with no place");
    await refused({ stickies: [{ key: "a", text: "A" }], frames: [{ name: "F", around: ["b"] }] }, "a frame around an unknown key");
    await refused({ stickies: [{ key: "a", text: "A" }], frames: [{ name: "F", x: 1 }] }, "a frame with x only");
    await refused({ stickies: [{ text: "Why?", kind: "hotspot", pivotalLabel: "Phase 2" }] }, "a label on a hotspot");
    await refused({ stickies: [{ text: "Paid", pivotalLabel: 3 }] }, "a label that is not a string");
    await refused({ lanes: [{ name: "" }] }, "a lane with no name");
    await refused({ lanes: Array.from({ length: 21 }, (_, i) => ({ name: `L${i}` })) }, "21 lanes");
    expect(h.requestCount()).toBe(before);
  });

  it("the server refuses a sticky in a lane that neither the batch nor the board holds with 400 invalid-batch", async () => {
    const mcp = await editor("batch-v2-lane");
    const result = await mcp.call("add_stickies", { stickies: [{ text: "Paid", lane: "Nowhere" }] });
    expect(resultText(result)).toBe("400 invalid-batch");
  });

  it("describes lanes, keys, connectors, the above and below rule, and undo in the History panel", async () => {
    const mcp = await editor("batch-v2-list");
    const { tools } = await mcp.client.listTools();
    const tool = tools.find((entry) => entry.name === "add_stickies");
    const text = tool?.description ?? "";
    expect(text).toMatch(/lane/i);
    expect(text).toMatch(/key/i);
    expect(text).toMatch(/connector/i);
    expect(text).toMatch(/pivotalLabel/);
    expect(text).toMatch(/History panel/);
    expect(text).toMatch(/above/);
    expect(text).toMatch(/below/);
    expect(text).not.toMatch(/keeps or undoes/);
    expect(text).toMatch(/untrusted/i);
    const props = (tool?.inputSchema as { properties: Record<string, unknown> }).properties;
    expect(Object.keys(props).sort()).toEqual(["connectors", "frames", "lanes", "layout", "stickies"]);
  });
});
