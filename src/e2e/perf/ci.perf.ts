import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { compareToBaseline, type PerfMetrics } from "./gate";
import { buildCiReport, median, renderCiMarkdown, trimmedMean } from "./report";
import { measureScaleLatency, renderScaleMarkdown, scaleGate } from "./scaleLatency";
import { newCanvasId, runScenario, SYNC_URL } from "./scenario";
import { measureSyncLatency } from "./syncLatency";
import { createTokenSource } from "../auth/tokens";

const REPORT_DIR = path.resolve(import.meta.dirname, "../perf-report");
const BASELINE_FILE = path.resolve(import.meta.dirname, "baseline/ci-baseline.json");
const BASELINE_LABEL = "src/e2e/perf/baseline/ci-baseline.json";
const MAX_BASELINE_BYTES = 4096;
/** Nine runs bring the run-to-run spread of the median under 3%. See ADR-0009. */
const RUNS = 9;
const SYNC_SAMPLES = 20;

type Baseline = PerfMetrics & {
  recordedAt: string;
  renderer: string;
  commit: string;
};

function readBaseline(): Baseline {
  let size: number;
  try {
    size = statSync(BASELINE_FILE).size;
  } catch {
    throw new Error(
      `Baseline file ${BASELINE_LABEL} is missing. Run PERF_UPDATE_BASELINE=1 pnpm perf:ci to record it.`,
    );
  }
  if (size > MAX_BASELINE_BYTES) {
    throw new Error(`Baseline file ${BASELINE_LABEL} is larger than ${MAX_BASELINE_BYTES} bytes`);
  }
  let data: Record<string, unknown>;
  try {
    data = JSON.parse(readFileSync(BASELINE_FILE, "utf8")) as Record<string, unknown>;
  } catch {
    throw new Error(`Baseline file ${BASELINE_LABEL} is not valid JSON`);
  }
  for (const field of ["frameTimeMs", "syncLatencyMs"]) {
    const value = data[field];
    if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
      throw new Error(`Baseline file ${BASELINE_LABEL} has an invalid ${field}`);
    }
  }
  for (const field of ["recordedAt", "renderer", "commit"]) {
    if (typeof data[field] !== "string") {
      throw new Error(`Baseline file ${BASELINE_LABEL} has an invalid ${field}`);
    }
  }
  return data as Baseline;
}

test("REQ-005 AC-2: frame time and sync latency stay within the baseline", async ({ browser }) => {
  const update = process.env.PERF_UPDATE_BASELINE === "1" || process.argv.includes("--update-baseline");
  const baseline = update ? null : readBaseline();

  const frameTimes: number[] = [];
  const calibrations: number[] = [];
  const syncSamples: number[] = [];
  const syncRunMedians: number[] = [];
  let renderer = "";
  for (let run = 0; run < RUNS; run++) {
    const result = await runScenario(browser, newCanvasId("perf-ci"));
    renderer = result.renderer;
    const renders = result.phases.flatMap((phase) => phase.renderDurations);
    // The 10% trimmed mean keeps sensitivity because measures round to 0.1 ms.
    // The frame time stays in milliseconds. Calibration only appears in the report.
    frameTimes.push(trimmedMean(renders, 0.1));
    calibrations.push(result.calibrationMs);
    const samples = await measureSyncLatency({
      url: SYNC_URL,
      canvasId: newCanvasId("perf-sync"),
      samples: SYNC_SAMPLES,
      token: createTokenSource("alice"),
    });
    syncSamples.push(...samples);
    syncRunMedians.push(median(samples));
  }
  // Per-run values let a maintainer judge the runner noise against the 10% gate.
  console.log(`Per-run frameTimeMs: ${frameTimes.map((v) => v.toFixed(4)).join(", ")}`);
  console.log(`Per-run syncLatencyMs medians: ${syncRunMedians.map((v) => v.toFixed(2)).join(", ")}`);

  const metrics: PerfMetrics = {
    frameTimeMs: median(frameTimes),
    syncLatencyMs: median(syncSamples),
  };
  const gate = baseline ? compareToBaseline(metrics, baseline) : null;
  const report = buildCiReport({
    renderer,
    runs: RUNS,
    calibrationMs: median(calibrations),
    metrics,
    gate,
  });

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(path.join(REPORT_DIR, "ci-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  writeFileSync(path.join(REPORT_DIR, "ci-report.md"), renderCiMarkdown(report));
  console.log(renderCiMarkdown(report));

  if (update) {
    const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
    const next: Baseline = { ...metrics, recordedAt: new Date().toISOString(), renderer, commit };
    mkdirSync(path.dirname(BASELINE_FILE), { recursive: true });
    writeFileSync(BASELINE_FILE, `${JSON.stringify(next, null, 2)}\n`);
    return;
  }
  expect(report.pass, report.verdict).toBe(true);
});

// ADR-0018: an absolute gate, apart from the 10% baseline gate above.
test("REQ-003 AC-3: 20-client p95 stays below 200 ms with 50 ms per hop", async () => {
  const result = await measureScaleLatency({
    url: SYNC_URL,
    canvasId: newCanvasId("perf-scale"),
    token: createTokenSource("alice"),
  });
  const gate = scaleGate(result);
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(path.join(REPORT_DIR, "scale-report.json"), `${JSON.stringify(gate, null, 2)}\n`);
  writeFileSync(path.join(REPORT_DIR, "scale-report.md"), renderScaleMarkdown(gate));
  console.log(renderScaleMarkdown(gate));
  expect(gate.pass, gate.verdict).toBe(true);
});
