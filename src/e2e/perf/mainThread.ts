import { median, percentile } from "./report";

/**
 * Main-thread measures of one scenario run (ADR-0186). The frame-time gate times `pixi.render()` only,
 * so these catch work in event handlers, Yjs observers, React renders, style, and layout.
 */
export type MainThreadMetrics = {
  /** The 95th percentile of the time from an input event to the next frame, in ms. */
  inputLatencyMs: number;
  /** Total blocking time: the sum of each long task's time past 50 ms, in ms. */
  blockingTimeMs: number;
  /** The time from the press of the Stickies button to the next frame, in ms. */
  panelOpenMs: number;
};

export const MAIN_THREAD_METRICS = ["inputLatencyMs", "blockingTimeMs", "panelOpenMs"] as const;

export type MainThreadMetric = (typeof MAIN_THREAD_METRICS)[number];

/** The samples that the page collector gives for one phase. */
export type MainThreadSamples = {
  /** Input-to-next-frame times in ms, one per input event. */
  inputLatencies: number[];
  /** Long task durations in ms. */
  longTasks: number[];
};

/** A long task blocks input for the part of it past this many ms. */
export const LONG_TASK_MS = 50;

export function totalBlockingTime(longTasks: readonly number[]): number {
  return longTasks.reduce((sum, duration) => sum + Math.max(0, duration - LONG_TASK_MS), 0);
}

/** The input latency of a set of phases: the 95th percentile of every input event in them. */
export function inputLatency(phases: readonly MainThreadSamples[]): number {
  return percentile(phases.flatMap((phase) => phase.inputLatencies), 0.95);
}

/** The blocking time of a set of phases, summed. */
export function blockingTime(phases: readonly MainThreadSamples[]): number {
  return phases.reduce((sum, phase) => sum + totalBlockingTime(phase.longTasks), 0);
}

/** The median of each measure over the runs of one side. */
export function medianMainThread(runs: readonly MainThreadMetrics[]): MainThreadMetrics {
  return {
    inputLatencyMs: median(runs.map((run) => run.inputLatencyMs)),
    blockingTimeMs: median(runs.map((run) => run.blockingTimeMs)),
    panelOpenMs: median(runs.map((run) => run.panelOpenMs)),
  };
}

/**
 * Noise floors in ms for the same-runner comparison. A measure fails only when it rises by more
 * than 10% and by more than its floor, so a few ms of runner jitter never fails a build.
 */
export const MAIN_THREAD_FLOORS: Readonly<Record<MainThreadMetric, number>> = {
  inputLatencyMs: 8,
  blockingTimeMs: 100,
  panelOpenMs: 100,
};

export type MainThreadResult = {
  metric: MainThreadMetric;
  head: number;
  base: number;
  /** head / base, or null when the base is 0, where only the floor applies. */
  ratio: number | null;
  floor: number;
  pass: boolean;
};

/** Absorbs floating point error so a ratio of exactly 1.10 passes. */
const EPSILON = 1e-9;

function assertMeasure(name: string, value: number): void {
  if (!Number.isFinite(value) || value < 0) {
    throw new RangeError(`The ${name} must be a finite number of 0 or more`);
  }
}

/** Compares the head medians with the base medians from the same runner (ADR-0027, ADR-0186). */
export function compareMainThread(
  head: MainThreadMetrics,
  base: MainThreadMetrics,
  tolerance = 0.1,
  floors: Readonly<Record<MainThreadMetric, number>> = MAIN_THREAD_FLOORS,
): MainThreadResult[] {
  return MAIN_THREAD_METRICS.map((metric) => {
    const headValue = head[metric];
    const baseValue = base[metric];
    assertMeasure(`head ${metric}`, headValue);
    assertMeasure(`base ${metric}`, baseValue);
    const ratio = baseValue > 0 ? headValue / baseValue : null;
    const overRatio = ratio === null ? headValue > 0 : ratio > 1 + tolerance + EPSILON;
    const overFloor = headValue - baseValue > floors[metric];
    return { metric, head: headValue, base: baseValue, ratio, floor: floors[metric], pass: !(overRatio && overFloor) };
  });
}

const fixed = (value: number, digits: number): string => value.toFixed(digits);

/** The Markdown table of the main-thread measures, with the same-runner result where one ran. */
export function renderMainThreadMarkdown(
  head: MainThreadMetrics,
  results: readonly MainThreadResult[] | null,
): string {
  const header = [
    "## Main thread",
    "",
    "Input latency is the 95th percentile from input to the next frame. Blocking time sums long tasks past 50 ms.",
    "",
  ];
  if (!results) {
    return [
      ...header,
      "| Measure | Head | Result |",
      "|---------|------|--------|",
      ...MAIN_THREAD_METRICS.map((metric) => `| ${metric} | ${fixed(head[metric], 1)} | report only |`),
      "",
    ].join("\n");
  }
  return [
    ...header,
    "| Measure | Head | Base | Ratio | Floor | Result |",
    "|---------|------|------|-------|-------|--------|",
    ...results.map(
      (r) =>
        `| ${r.metric} | ${fixed(r.head, 1)} | ${fixed(r.base, 1)} | ${r.ratio === null ? "n/a" : fixed(r.ratio, 3)} | ${fixed(r.floor, 0)} | ${r.pass ? "pass" : "fail"} |`,
    ),
    "",
  ].join("\n");
}
