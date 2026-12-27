import { execFileSync } from "node:child_process";
import { mkdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { compareToBaseline, type PerfMetrics } from "./gate";
import { applyPairedFrameGate, comparePaired, headTopUp, runOrder, STORED_RUNS } from "./pairedGate";
import {
  compareMainThread,
  medianMainThread,
  renderMainThreadMarkdown,
  type MainThreadMetrics,
} from "./mainThread";
import { buildCiReport, median, p95, renderCiMarkdown, trimmedMean } from "./report";
import { measureScaleLatency, renderScaleMarkdown, scaleGate } from "./scaleLatency";
import { BASE_TARGET, FRAME_PHASES, newCanvasId, runScenario, SYNC_URL, type ScenarioResult } from "./scenario";
import { measureSyncLatency } from "./syncLatency";
import { createTokenSource } from "../auth/tokens";

const REPORT_DIR = path.resolve(import.meta.dirname, "../perf-report");
const BASELINE_FILE = path.resolve(import.meta.dirname, "baseline/ci-baseline.json");
const BASELINE_LABEL = "src/e2e/perf/baseline/ci-baseline.json";
const MAX_BASELINE_BYTES = 4096;
/** Nine sync rounds keep the sync median as ADR-0009 set it. Scenario counts live in pairedGate.ts (ADR-0033). */
const SYNC_ROUNDS = STORED_RUNS;
const SYNC_SAMPLES = 20;
const MAX_NOTE_CHARS = 200;

/**
 * The 10% trimmed mean keeps sensitivity because measures round to 0.1 ms.
 * Only the three original phases count, so the stored baseline keeps its meaning (ADR-0186).
 */
function frameTimeOf(result: ScenarioResult): number {
  return trimmedMean(
    result.phases.filter((phase) => FRAME_PHASES.includes(phase.name)).flatMap((phase) => phase.renderDurations),
    0.1,
  );
}

/** One run's summary per phase, for the report and the ADR numbers. */
function phaseSummary(side: "head" | "base", result: ScenarioResult) {
  return {
    side,
    remoteEdits: result.remoteEdits,
    mainThread: result.mainThread,
    phases: result.phases.map((phase) => ({
      name: phase.name,
      frames: phase.frameIntervals.length,
      frameIntervalP95Ms: p95(phase.frameIntervals),
      renderMeanMs: trimmedMean(phase.renderDurations, 0.1),
      inputs: phase.inputLatencies.length,
      inputLatencyP95Ms: p95(phase.inputLatencies),
      longTasks: phase.longTasks.length,
      longTaskMs: phase.longTasks.reduce((sum, duration) => sum + duration, 0),
    })),
  };
}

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

  // ADR-0027: CI sets PERF_BASE_DIR to run the base commit on the same runner.
  const paired = !update && Boolean(process.env.PERF_BASE_DIR);
  let pairedNote: string | undefined =
    paired || update ? undefined : "no base build: PERF_BASE_DIR unset";
  const order = runOrder(paired);

  const frameTimes: number[] = [];
  const baseFrameTimes: number[] = [];
  const mainThreads: MainThreadMetrics[] = [];
  const baseMainThreads: MainThreadMetrics[] = [];
  const summaries: Array<ReturnType<typeof phaseSummary>> = [];
  let baseFailed = false;
  const calibrations: number[] = [];
  const syncSamples: number[] = [];
  const syncRunMedians: number[] = [];
  let renderer = "";
  for (const side of order) {
    if (side === "base") {
      if (baseFailed) continue;
      try {
        const result = await runScenario(browser, newCanvasId("perf-base"), BASE_TARGET);
        baseFrameTimes.push(frameTimeOf(result));
        baseMainThreads.push(result.mainThread);
        summaries.push(phaseSummary("base", result));
      } catch (error) {
        // A PR that changes the perf hooks can break the base run. The stored gate then stands.
        baseFailed = true;
        const message = error instanceof Error ? error.message : String(error);
        pairedNote = `base run failed: ${message.slice(0, MAX_NOTE_CHARS)}`;
        console.log(`Same-runner comparison skipped. ${pairedNote}`);
      }
      continue;
    }
    await headRun();
  }
  // A failed base leaves the stored gate alone, so it gets the full 9-run median (ADR-0033).
  for (let i = headTopUp(frameTimes.length, paired && baseFailed); i > 0; i--) await headRun();

  async function headRun(): Promise<void> {
    const result = await runScenario(browser, newCanvasId("perf-ci"));
    renderer = result.renderer;
    // The frame time stays in milliseconds. Calibration only appears in the report.
    frameTimes.push(frameTimeOf(result));
    calibrations.push(result.calibrationMs);
    mainThreads.push(result.mainThread);
    summaries.push(phaseSummary("head", result));
  }

  for (let round = 0; round < SYNC_ROUNDS; round++) {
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
  if (baseFrameTimes.length > 0) {
    console.log(`Per-run base frameTimeMs: ${baseFrameTimes.map((v) => v.toFixed(4)).join(", ")}`);
  }
  console.log(`Per-run syncLatencyMs medians: ${syncRunMedians.map((v) => v.toFixed(2)).join(", ")}`);
  const runLine = (runs: MainThreadMetrics[]) =>
    runs.map((run) => `${run.inputLatencyMs.toFixed(1)}/${run.blockingTimeMs.toFixed(0)}/${run.panelOpenMs.toFixed(0)}`).join(", ");
  console.log(`Per-run input latency/blocking/panel open ms: ${runLine(mainThreads)}`);
  if (baseMainThreads.length > 0) console.log(`Per-run base input latency/blocking/panel open ms: ${runLine(baseMainThreads)}`);

  const metrics: PerfMetrics = {
    frameTimeMs: median(frameTimes),
    syncLatencyMs: median(syncSamples),
  };
  const pairedResult =
    paired && !baseFailed ? comparePaired(metrics.frameTimeMs, median(baseFrameTimes)) : null;
  const gate = baseline ? applyPairedFrameGate(compareToBaseline(metrics, baseline), pairedResult) : null;
  // ADR-0186: the main-thread measures compare with the same runner only, as runners differ too much.
  const mainThread = medianMainThread(mainThreads);
  const baseMainThread = baseMainThreads.length > 0 && !baseFailed ? medianMainThread(baseMainThreads) : null;
  const mainThreadResults = baseMainThread ? compareMainThread(mainThread, baseMainThread) : null;
  const mainThreadPass = mainThreadResults === null || mainThreadResults.every((result) => result.pass);
  const report = buildCiReport({
    renderer,
    runs: frameTimes.length,
    calibrationMs: median(calibrations),
    metrics,
    gate,
    ...(pairedNote ? { pairedNote } : {}),
  });

  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(path.join(REPORT_DIR, "ci-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  const mainThreadMarkdown = renderMainThreadMarkdown(mainThread, mainThreadResults);
  writeFileSync(
    path.join(REPORT_DIR, "ci-main-thread.json"),
    `${JSON.stringify({ head: mainThread, base: baseMainThread, results: mainThreadResults, pass: mainThreadPass, runs: summaries }, null, 2)}\n`,
  );
  writeFileSync(path.join(REPORT_DIR, "ci-report.md"), `${renderCiMarkdown(report)}\n${mainThreadMarkdown}`);
  console.log(renderCiMarkdown(report));
  console.log(mainThreadMarkdown);

  if (update) {
    const commit = execFileSync("git", ["rev-parse", "--short", "HEAD"], { encoding: "utf8" }).trim();
    const next: Baseline = { ...metrics, recordedAt: new Date().toISOString(), renderer, commit };
    mkdirSync(path.dirname(BASELINE_FILE), { recursive: true });
    writeFileSync(BASELINE_FILE, `${JSON.stringify(next, null, 2)}\n`);
    return;
  }
  expect(report.pass, report.verdict).toBe(true);
  expect(mainThreadPass, "a main-thread measure rose past its same-runner limit").toBe(true);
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
