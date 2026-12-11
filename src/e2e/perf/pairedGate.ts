import type { GateResult } from "./gate";

/** Same-runner comparison of the head and base frame-time medians. See ADR-0027. */
export type PairedComparison = {
  head: number;
  base: number;
  ratio: number;
  pass: boolean;
};

export type PairedGateResult = GateResult & {
  /** The same-runner comparison, or null when no base run took place. */
  paired: PairedComparison | null;
};

export type RunSide = "head" | "base";

/** Absorbs floating point error so a ratio of exactly 1.10 passes. */
const EPSILON = 1e-9;

function assertMedian(name: string, value: number): void {
  if (!Number.isFinite(value) || value <= 0) {
    throw new RangeError(`The ${name} median must be a finite positive number`);
  }
}

export function comparePaired(head: number, base: number, tolerance = 0.1): PairedComparison {
  assertMedian("head", head);
  assertMedian("base", base);
  const ratio = head / base;
  return { head, base, ratio, pass: ratio <= 1 + tolerance + EPSILON };
}

/**
 * Frame time fails only when both the stored and the paired comparison fail.
 * Other metrics keep their stored result.
 */
export function applyPairedFrameGate(
  gate: GateResult,
  paired: PairedComparison | null,
): PairedGateResult {
  if (!paired) return { ...gate, paired: null };
  const results = gate.results.map((result) =>
    result.metric === "frameTimeMs" ? { ...result, pass: result.pass || paired.pass } : result,
  );
  return { pass: results.every((r) => r.pass), results, paired };
}

/**
 * Run order for `count` runs of each side, in head, base, base, head blocks.
 * The blocks spread runner drift evenly over both sides.
 */
export function interleaveOrder(count: number): RunSide[] {
  const order: RunSide[] = [];
  for (let i = 0; i < count; i++) {
    order.push(...(i % 2 === 0 ? (["head", "base"] as const) : (["base", "head"] as const)));
  }
  return order;
}

/** Scenario runs per side when a base build exists (ADR-0033). */
export const PAIRED_RUNS = 5;

/** Head runs for the stored-baseline gate alone. See ADR-0009. */
export const STORED_RUNS = 9;

/** The scenario order: 5 runs per side in ABBA blocks with a base build, else 9 head runs. */
export function runOrder(paired: boolean): RunSide[] {
  return paired ? interleaveOrder(PAIRED_RUNS) : Array<RunSide>(STORED_RUNS).fill("head");
}

/** Extra head runs after a failed base, so the stored gate keeps its 9-run median. */
export function headTopUp(headRuns: number, baseFailed: boolean): number {
  return baseFailed ? Math.max(0, STORED_RUNS - headRuns) : 0;
}
