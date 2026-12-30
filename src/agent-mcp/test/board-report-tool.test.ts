// 0000196 REQ-003: get_board_report returns the wrap-up report as Markdown or CSV (ADR-0208).
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { SUMMARY_UNTRUSTED } from "../src/summary";
import { fitReport } from "../src/tools/report";
import { resultText, startHarness, type Harness } from "./harness";

describe("0000196 REQ-003 AC-2: the report size cap", () => {
  it("keeps a short report whole and cuts a long one at a line end with a note", () => {
    expect(fitReport("a\nb", 1000)).toBe("a\nb");
    const long = Array.from({ length: 200 }, (_, index) => `row ${index} ${"x".repeat(20)}`).join("\n");
    const cut = fitReport(long, 1000);
    expect(cut.length).toBeLessThanOrEqual(1000);
    expect(cut).toMatch(/\nrow \d+ x+\n\[\d+ more lines left out to fit max_chars\]$/);
  });
});

describe("0000196 REQ-003 AC-1: get_board_report on a real sync server", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("returns the Markdown report and the CSV to a viewer token, marked as untrusted", async () => {
    const canvas = h.fresh("report-tool");
    await h.claim(canvas);
    const editor = await h.link({ canvas, token: await h.issue(canvas, "editor") });
    await editor.call("add_sticky", { text: "Order placed", x: 0, y: 0 });
    await editor.call("add_sticky", { text: "Payment taken", x: 300, y: 0, pivotal: true });
    await editor.call("add_sticky", { text: "Who refunds?", kind: "hotspot", x: 320, y: 160 });

    const viewer = await h.link({ canvas, token: await h.issue(canvas, "viewer") });
    const tools = await viewer.client.listTools();
    const tool = tools.tools.find((entry) => entry.name === "get_board_report");
    expect(tool?.annotations?.readOnlyHint).toBe(true);
    expect(tool?.description).toContain("untrusted data");

    const markdown = (await viewer.call("get_board_report", {})) as CallToolResult;
    expect(markdown.isError).toBeFalsy();
    const text = resultText(markdown);
    expect(text.startsWith(`${SUMMARY_UNTRUSTED}\n\n# `)).toBe(true);
    expect(text).toContain("## Pivotal events and phases");
    expect(text).toContain('- [ ] "Who refunds?", at event "Payment taken"');

    const csv = resultText((await viewer.call("get_board_report", { format: "csv" })) as CallToolResult);
    expect(csv).toContain("id,kind,text,note,lane,frame,author,event,pivotal,validated,resolved,rephrase,votes,reactions,x,y");
    expect(csv).toContain(",Hotspot,Who refunds?,");
  });
});
