// 0000198 REQ-005: the snapshot tools save, list, read, compare, draw, report, and delete snapshots (ADR-0210).
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SUMMARY_UNTRUSTED } from "../src/summary";
import { imageQuery } from "../src/tools/image";
import { resultText, startHarness, type Harness } from "./harness";

type Snapshot = { id: string; name: string; stickies: number; canDelete: boolean; createdBy: { kind: string; name: string } };

function json<T>(result: unknown): T {
  const call = result as CallToolResult;
  expect(call.isError, resultText(call)).toBeFalsy();
  return JSON.parse(resultText(call)) as T;
}

describe("0000198 REQ-005 AC-2: the snapshot image query", () => {
  it("draws a snapshot through its own route", () => {
    const id = "6a1f0c3e-1d2b-4c5d-8e9f-0a1b2c3d4e5f";
    expect(imageQuery({ snapshot_id: id.toUpperCase(), max_size: 800 })).toBe(`/snapshots/${id}/image?format=png&maxSide=800&area=board`);
  });
});

describe("0000198 REQ-005: the snapshot tools on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("AC-1 to AC-3: an editor token saves, compares, draws, reports, and deletes, and a viewer token reads", async () => {
    const canvas = h.fresh("snapshot-tools");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const placed = json<{ id: string }>(await editor.call("add_sticky", { text: "Order placed", x: 0, y: 0 }));
    await editor.call("add_sticky", { text: "Payment taken", x: 300, y: 0 });

    const before = json<Snapshot>(await editor.call("save_snapshot", { name: "After chaotic exploration" }));
    expect(before).toMatchObject({ name: "After chaotic exploration", stickies: 2, canDelete: true, createdBy: { kind: "agent" } });

    await editor.call("update_sticky", { id: placed.id, x: 120 });
    await editor.call("add_sticky", { text: "Refund paid", x: 600, y: 0 });
    const after = json<Snapshot>(await editor.call("save_snapshot", {}));
    expect(after.name).toBe("Snapshot");

    const listed = json<{ snapshots: Snapshot[] }>(await viewer.call("list_snapshots"));
    expect(listed.snapshots.map((entry) => entry.id)).toEqual([after.id, before.id]);
    expect(listed.snapshots.every((entry) => !entry.canDelete)).toBe(true);

    const read = json<{ board: { stickies: { text: string }[] } }>(await viewer.call("get_snapshot", { snapshot_id: before.id }));
    expect(read.board.stickies.map((sticky) => sticky.text)).toEqual(["Order placed", "Payment taken"]);

    const compared = json<{ changes: { added: { text: string }[]; moved: { from: { x: number }; to: { x: number } }[]; unchanged: number } }>(
      await viewer.call("compare_snapshots", { from: before.id, to: after.id }),
    );
    expect(compared.changes.added.map((entry) => entry.text)).toEqual(["Refund paid"]);
    expect(compared.changes.moved[0]).toMatchObject({ from: { x: 0 }, to: { x: 120 } });
    expect(compared.changes.unchanged).toBe(1);

    const image = (await viewer.call("get_board_image", { snapshot_id: before.id, max_size: 400 })) as CallToolResult;
    expect(image.isError).toBeFalsy();
    expect(image.content[0]?.type).toBe("image");
    const line = image.content[1];
    expect(line?.type === "text" ? JSON.parse(line.text) : null).toMatchObject({ snapshot: before.id });

    const report = resultText((await viewer.call("get_board_report", { snapshot_id: before.id })) as CallToolResult);
    expect(report.startsWith(`${SUMMARY_UNTRUSTED}\n\n# `)).toBe(true);
    expect(report).not.toContain("Refund paid");

    const refused = (await viewer.call("save_snapshot", {})) as CallToolResult;
    expect(refused.isError).toBe(true);
    expect(resultText(refused)).toMatch(/^403 /);
    expect((await viewer.call("delete_snapshot", { snapshot_id: before.id })) as CallToolResult).toMatchObject({ isError: true });

    expect(json<{ deleted: string }>(await editor.call("delete_snapshot", { snapshot_id: before.id }))).toEqual({ deleted: before.id });
    const missing = (await editor.call("get_snapshot", { snapshot_id: before.id })) as CallToolResult;
    expect(resultText(missing)).toMatch(/^404 snapshot-not-found/);
  });

  it("AC-3: every snapshot tool that returns sticky text marks it as untrusted", async () => {
    const canvas = h.fresh("snapshot-tool-list");
    await h.claim(canvas);
    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const tools = new Map((await viewer.client.listTools()).tools.map((tool) => [tool.name, tool]));
    for (const name of ["list_snapshots", "get_snapshot", "compare_snapshots"]) {
      expect(tools.get(name)?.description, name).toContain("untrusted data");
      expect(tools.get(name)?.annotations?.readOnlyHint, name).toBe(true);
    }
    expect(tools.get("delete_snapshot")?.annotations?.destructiveHint).toBe(true);
    expect(tools.get("get_board_image")?.description).toContain("snapshot_id");
  });
});
