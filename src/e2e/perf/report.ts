import type { GateResult, PerfMetrics } from "./gate";
import type { PairedComparison, PairedGateResult } from "./pairedGate";
import type { PhaseSamples, ScenarioResult } from "./scenario";

export const MIN_MEAN_FPS = 58;
export const MAX_P95_INTERVAL_MS = 20;
export const SOFTWARE_NOTE = "software renderer: result not valid for the GPU target";

const SOFTWARE_PATTERN = /swiftshader|llvmpipe|software/i;

export function isSoftwareRenderer(renderer: string): boolean {
  return SOFTWARE_PATTERN.test(renderer);
}

/** Median of the values, or 0 for an empty list. */
export function median(values: readonly number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1
    ? (sorted[mid] as number)
    : ((sorted[mid - 1] as number) + (sorted[mid] as number)) / 2;
}

/** Mean after dropping the lowest and highest `fraction` of the values. */
export function trimmedMean(values: readonly number[], fraction = 0.1): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const drop = Math.floor(sorted.length * fraction);
  const kept = sorted.slice(drop, sorted.length - drop);
  return kept.reduce((sum, v) => sum + v, 0) / kept.length;
}

/** Nearest-rank percentile, with `fraction` between 0 and 1. */
export function percentile(values: readonly number[], fraction: number): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil(fraction * sorted.length));
  return sorted[rank - 1] as number;
}

export function p95(values: readonly number[]): number {
  return percentile(values, 0.95);
}

/** Mean frames per second from the mean frame interval in milliseconds. */
export function meanFps(intervals: readonly number[]): number {
  if (intervals.length === 0) return 0;
  const mean = intervals.reduce((sum, v) => sum + v, 0) / intervals.length;
  return mean > 0 ? 1000 / mean : 0;
}

export type PhaseReport = {
  name: string;
  zoom: string;
  frames: number;
  meanFps: number;
  frameIntervalMedianMs: number;
  frameIntervalP95Ms: number;
  renderMedianMs: number;
  renderP95Ms: number;
  pass: boolean;
};

export type GpuReport = {
  renderer: string;
  software: boolean;
  phases: PhaseReport[];
  pass: boolean;
  verdict: string;
};

export function buildPhaseReport(phase: PhaseSamples): PhaseReport {
  const fps = meanFps(phase.frameIntervals);
  const intervalP95 = p95(phase.frameIntervals);
  return {
    name: phase.name,
    zoom: phase.zoomLabel,
    frames: phase.frameIntervals.length,
    meanFps: fps,
    frameIntervalMedianMs: median(phase.frameIntervals),
    frameIntervalP95Ms: intervalP95,
    renderMedianMs: median(phase.renderDurations),
    renderP95Ms: p95(phase.renderDurations),
    pass: fps >= MIN_MEAN_FPS && intervalP95 <= MAX_P95_INTERVAL_MS,
  };
}

export function buildGpuReport(result: ScenarioResult): GpuReport {
  const software = isSoftwareRenderer(result.renderer);
  const phases = result.phases.map(buildPhaseReport);
  const pass = !software && phases.length > 0 && phases.every((p) => p.pass);
  const verdict = software ? `FAIL: ${SOFTWARE_NOTE}` : pass ? "PASS" : "FAIL";
  return { renderer: result.renderer, software, phases, pass, verdict };
}

const fixed = (value: number, digits = 2): string => value.toFixed(digits);

/** Makes free text safe for a Markdown table cell or line. */
export function escapeMarkdownCell(text: string): string {
  return text.replace(/\|/g, "\\|").replace(/`/g, "'").replace(/[\r\n]/g, " ");
}

export function renderGpuMarkdown(report: GpuReport): string {
  const rows = report.phases.map(
    (p) =>
      `| ${escapeMarkdownCell(p.name)} | ${escapeMarkdownCell(p.zoom)} | ${fixed(p.meanFps, 1)} | ${fixed(p.frameIntervalMedianMs)} | ${fixed(p.frameIntervalP95Ms)} | ${fixed(p.renderMedianMs)} | ${fixed(p.renderP95Ms)} | ${p.pass ? "pass" : "fail"} |`,
  );
  return [
    "# GPU performance report",
    "",
    `Renderer: ${escapeMarkdownCell(report.renderer)}`,
    ...(report.software ? ["", SOFTWARE_NOTE] : []),
    "",
    "| Phase | Zoom | Mean fps | Interval median (ms) | Interval p95 (ms) | Render median (ms) | Render p95 (ms) | Result |",
    "|-------|------|----------|----------------------|-------------------|--------------------|-----------------|--------|",
    ...rows,
    "",
    `Result: ${escapeMarkdownCell(report.verdict)}`,
    "",
  ].join("\n");
}

export type CiReport = {
  renderer: string;
  runs: number;
  calibrationMs: number;
  updated: boolean;
  metrics: PerfMetrics;
  gate: GateResult | null;
  /** Same-runner frame-time comparison (ADR-0027), or null when none ran. */
  paired: PairedComparison | null;
  /** Why no same-runner comparison ran, when none did. */
  pairedNote: string | null;
  pass: boolean;
  verdict: string;
};

export function buildCiReport(input: {
  renderer: string;
  runs: number;
  calibrationMs: number;
  metrics: PerfMetrics;
  gate: GateResult | PairedGateResult | null;
  pairedNote?: string;
}): CiReport {
  const updated = input.gate === null;
  const pass = input.gate === null || input.gate.pass;
  const paired = input.gate && "paired" in input.gate ? input.gate.paired : null;
  return {
    ...input,
    paired,
    pairedNote: paired ? null : (input.pairedNote ?? null),
    updated,
    pass,
    verdict: updated ? "BASELINE UPDATED: comparison skipped" : pass ? "PASS" : "FAIL",
  };
}

function pairedLines(report: CiReport): string[] {
  if (report.paired) {
    const p = report.paired;
    return [
      `Same-runner base median: ${fixed(p.base, 4)} ms`,
      `Same-runner head median: ${fixed(p.head, 4)} ms`,
      `Paired ratio: ${fixed(p.ratio, 3)} (${p.pass ? "pass" : "fail"})`,
      "Frame time fails only when the paired ratio and the stored ratio both fail (ADR-0027).",
    ];
  }
  if (report.pairedNote) {
    return [`Same-runner comparison: none (${escapeMarkdownCell(report.pairedNote)})`];
  }
  return [];
}

export function renderCiMarkdown(report: CiReport): string {
  const rows = report.gate
    ? report.gate.results.map(
        (r) =>
          `| ${escapeMarkdownCell(r.metric)} | ${fixed(r.current, 4)} | ${fixed(r.baseline, 4)} | ${fixed(r.ratio, 3)} | ${fixed(r.floor, 1)} | ${r.pass ? "pass" : "fail"} |`,
      )
    : [
        `| frameTimeMs | ${fixed(report.metrics.frameTimeMs, 4)} | n/a | n/a | n/a | skipped |`,
        `| syncLatencyMs | ${fixed(report.metrics.syncLatencyMs, 4)} | n/a | n/a | n/a | skipped |`,
      ];
  return [
    "# CI performance report",
    "",
    `Renderer: ${escapeMarkdownCell(report.renderer)}`,
    `Runs: ${report.runs}`,
    `Calibration (information only): ${fixed(report.calibrationMs, 2)} ms`,
    ...pairedLines(report),
    "",
    "| Metric | Current | Baseline | Ratio | Floor | Result |",
    "|--------|---------|----------|-------|-------|--------|",
    ...rows,
    "",
    `Result: ${escapeMarkdownCell(report.verdict)}`,
    "",
  ].join("\n");
}
