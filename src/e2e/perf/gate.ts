export type PerfMetrics = {
  normalisedFrameTime: number;
  syncLatencyMs: number;
};

export type MetricResult = {
  metric: keyof PerfMetrics;
  current: number;
  baseline: number;
  ratio: number;
  pass: boolean;
};

export type GateResult = {
  pass: boolean;
  results: MetricResult[];
};

const METRICS = ["normalisedFrameTime", "syncLatencyMs"] as const;

/** Absorbs floating point error so a ratio of exactly 1.10 passes. */
const EPSILON = 1e-9;

function assertBaselineValue(metric: string, value: unknown): asserts value is number {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    throw new Error(`Invalid baseline: ${metric} must be a finite positive number`);
  }
}

/** Compares each current metric with its baseline and fails above baseline times (1 + tolerance). */
export function compareToBaseline(
  current: PerfMetrics,
  baseline: PerfMetrics,
  tolerance = 0.1,
): GateResult {
  if (!Number.isFinite(tolerance) || tolerance < 0) {
    throw new RangeError("tolerance must be a finite number of 0 or more");
  }
  const results = METRICS.map((metric): MetricResult => {
    const base: unknown = baseline[metric];
    assertBaselineValue(metric, base);
    const value = current[metric];
    const ratio = value / base;
    return {
      metric,
      current: value,
      baseline: base,
      ratio,
      pass: Number.isFinite(ratio) && ratio <= 1 + tolerance + EPSILON,
    };
  });
  return { pass: results.every((r) => r.pass), results };
}
