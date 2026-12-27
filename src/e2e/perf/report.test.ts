import { describe, expect, test } from "vitest";
import {
  buildCiReport,
  buildGpuReport,
  escapeMarkdownCell,
  isSoftwareRenderer,
  meanFps,
  median,
  trimmedMean,
  p95,
  renderCiMarkdown,
  renderGpuMarkdown,
} from "./report";
import { compareToBaseline } from "./gate";
import { applyPairedFrameGate, comparePaired } from "./pairedGate";
import type { ScenarioResult } from "./scenario";

describe("REQ-004 report", () => {
  test("AC-2: median handles odd, even, and empty lists", () => {
    expect(median([3, 1, 2])).toBe(2);
    expect(median([4, 1, 3, 2])).toBe(2.5);
    expect(median([])).toBe(0);
  });

  test("AC-2: trimmed mean drops 10% from each end", () => {
    const values = [1000, 2, 2, 2, 2, 2, 2, 2, 2, 0];
    expect(trimmedMean(values)).toBe(2);
    expect(trimmedMean([])).toBe(0);
  });

  test("AC-2: p95 takes the nearest rank", () => {
    const values = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(p95(values)).toBe(95);
    expect(p95([7])).toBe(7);
  });

  test("AC-2: mean fps comes from the mean interval", () => {
    expect(meanFps([16, 17, 16, 17])).toBeCloseTo(1000 / 16.5, 6);
    expect(meanFps([])).toBe(0);
  });

  test("AC-2: a software renderer fails the report with the note", () => {
    expect(isSoftwareRenderer("ANGLE (Google, Vulkan, SwiftShader Device)")).toBe(true);
    expect(isSoftwareRenderer("ANGLE (Apple, ANGLE Metal Renderer: Apple M2)")).toBe(false);
    const fast = Array.from({ length: 100 }, () => 16.6);
    const result: ScenarioResult = {
      renderer: "SwiftShader",
      calibrationMs: 30,
      phases: ["pan-100", "zoom-sweep", "pan-25"].map((name) => ({
        name: name as "pan-100",
        frameIntervals: fast,
        renderDurations: [1, 2],
        inputLatencies: [],
        longTasks: [],
        zoomLabel: "100%",
      })),
      mainThread: { inputLatencyMs: 0, blockingTimeMs: 0, panelOpenMs: 0 },
      remoteEdits: 0,
    };
    const report = buildGpuReport(result);
    expect(report.pass).toBe(false);
    expect(renderGpuMarkdown(report)).toContain(
      "software renderer: result not valid for the GPU target",
    );
  });

  test("AC-2: free text in a table cell is escaped", () => {
    expect(escapeMarkdownCell("a|b`c\nd\r\ne")).toBe("a\\|b'c d  e");
    const result: ScenarioResult = {
      renderer: "GPU | `x`\n# injected",
      calibrationMs: 1,
      phases: [],
      mainThread: { inputLatencyMs: 0, blockingTimeMs: 0, panelOpenMs: 0 },
      remoteEdits: 0,
    };
    const md = renderGpuMarkdown(buildGpuReport(result));
    expect(md).toContain("Renderer: GPU \\| 'x' # injected");
    expect(md).not.toContain("`x`");
  });
});

describe("REQ-002 paired CI report", () => {
  const metrics = { frameTimeMs: 1.158, syncLatencyMs: 3 };

  test("AC-2: the report shows the head and base medians and the paired ratio", () => {
    const gate = applyPairedFrameGate(
      compareToBaseline(metrics, { frameTimeMs: 1, syncLatencyMs: 3 }),
      comparePaired(1.158, 1.15),
    );
    const report = buildCiReport({ renderer: "r", runs: 9, calibrationMs: 1, metrics, gate });
    expect(report.pass).toBe(true);
    expect(report.paired).toMatchObject({ head: 1.158, base: 1.15 });
    const md = renderCiMarkdown(report);
    expect(md).toContain("Same-runner base median: 1.1500 ms");
    expect(md).toContain("Same-runner head median: 1.1580 ms");
    expect(md).toContain("Paired ratio: 1.007 (pass)");
  });

  test("AC-3: the report names the reason when no paired run took place", () => {
    const gate = applyPairedFrameGate(
      compareToBaseline(metrics, { frameTimeMs: 1, syncLatencyMs: 3 }),
      null,
    );
    const report = buildCiReport({
      renderer: "r",
      runs: 9,
      calibrationMs: 1,
      metrics,
      gate,
      pairedNote: "no base build | `PERF_BASE_DIR` unset",
    });
    expect(report.pass).toBe(false);
    expect(report.paired).toBeNull();
    expect(renderCiMarkdown(report)).toContain(
      "Same-runner comparison: none (no base build \\| 'PERF_BASE_DIR' unset)",
    );
  });
});
