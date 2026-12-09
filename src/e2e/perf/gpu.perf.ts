import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { buildGpuReport, renderGpuMarkdown } from "./report";
import { newCanvasId, runScenario } from "./scenario";

const REPORT_DIR = path.resolve(import.meta.dirname, "../perf-report");

test("REQ-004 AC-2: GPU frame rate holds on a real GPU", async ({ browser }) => {
  const result = await runScenario(browser, newCanvasId("perf-gpu"));
  const report = buildGpuReport(result);

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(path.join(REPORT_DIR, "gpu-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(path.join(REPORT_DIR, "gpu-report.md"), renderGpuMarkdown(report));
  console.log(renderGpuMarkdown(report));

  expect(report.verdict).toBe("PASS");
});
