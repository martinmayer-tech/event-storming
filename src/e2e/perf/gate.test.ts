import { describe, expect, it } from "vitest";
import { compareToBaseline } from "./gate";

const baseline = { normalisedFrameTime: 0.5, syncLatencyMs: 100 };

function at(factor: number) {
  return {
    normalisedFrameTime: baseline.normalisedFrameTime * factor,
    syncLatencyMs: baseline.syncLatencyMs * factor,
  };
}

describe("REQ-005 gate", () => {
  it("AC-1: passes at 1.10x, fails at 1.11x, passes at 0.8x, rejects a bad baseline", () => {
    const edge = compareToBaseline(at(1.1), baseline);
    expect(edge.pass).toBe(true);
    for (const result of edge.results) {
      expect(result.pass).toBe(true);
      expect(result.ratio).toBeCloseTo(1.1, 10);
    }

    const over = compareToBaseline(at(1.11), baseline);
    expect(over.pass).toBe(false);
    expect(over.results.every((r) => !r.pass)).toBe(true);
    expect(over.results[0]?.ratio).toBeCloseTo(1.11, 10);

    const single = compareToBaseline(
      { normalisedFrameTime: 0.5, syncLatencyMs: 111 },
      baseline,
    );
    expect(single.pass).toBe(false);
    expect(single.results.map((r) => [r.metric, r.pass])).toEqual([
      ["normalisedFrameTime", true],
      ["syncLatencyMs", false],
    ]);

    expect(compareToBaseline(at(0.8), baseline).pass).toBe(true);

    expect(() =>
      compareToBaseline(at(1), { normalisedFrameTime: 0, syncLatencyMs: 100 }),
    ).toThrow(/normalisedFrameTime/);
    expect(() =>
      compareToBaseline(at(1), { normalisedFrameTime: 0.5, syncLatencyMs: Number.NaN }),
    ).toThrow(/syncLatencyMs/);
    expect(() =>
      compareToBaseline(at(1), { normalisedFrameTime: -1, syncLatencyMs: 100 }),
    ).toThrow(/baseline/);
  });
});
