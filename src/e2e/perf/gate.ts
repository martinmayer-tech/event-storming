export type PerfMetrics = {
  frameTimeMs: number;
  syncLatencyMs: number;
};

export type MetricResult = {
  metric: keyof PerfMetrics;
  current: number;
  baseline: number;
  ratio: number;
  /** Smallest absolute increase, in the metric's unit, that this metric may fail on. */
  floor: number;
  pass: boolean;
};

export type GateResult = {
  pass: boolean;
  results: MetricResult[];
};

const METRICS = ["frameTimeMs", "syncLatencyMs"] as const;

export type MetricFloors = Record<keyof PerfMetrics, number>;

/**
 * Noise floors in milliseconds. A metric fails only when it also rises by more than its floor.
 * Localhost sync latency of about 3 ms varies more than 10% between runs.
 * Row 0000006 adds 50 ms of injected delay, after which the sync floor can drop to 0.
 */
export const DEFAULT_FLOORS: MetricFloors = { frameTimeMs: 0, syncLatencyMs: 1 };

/** Absorbs floating point error so a ratio of exactly 1.10 passes. */
const EPSILON = 1e-9;

function assertBaselineValue(metric: string, value: unknown): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid baseline: ${metric} must be a finite positive number`);
  }
}

/**
 * Compares each current metric with its baseline.
 * A metric fails when the ratio exceeds 1 + tolerance and the increase exceeds its floor.
 */
export function compareToBaseline(
  current: PerfMetrics,
  baseline: PerfMetrics,
  tolerance = 0.1,
  floors: MetricFloors = DEFAULT_FLOORS,
): GateResult {
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError("tolerance must be a finite number of 0 or more");
  }
  const results = METRICS.map((metric): MetricResult => {
    const base: unknown = baseline[metric];
    assertBaselineValue(metric, base);
    const value = current[metric];
    const ratio = value / base;
    const floor = floors[metric];
    const overRatio = !(ratio <= 1 + tolerance + EPSILON);
    const overFloor = value - base > floor;
    return {
      metric,
      current: value,
      baseline: base,
      ratio,
      floor,
      pass: Number.isFinite(ratio) && !(overRatio && overFloor),
    };
  });
  return { pass: results.every((r) => r.pass), results };
}
