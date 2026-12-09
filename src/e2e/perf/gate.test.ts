import { describe, expect, it } from "vitest";
import { compareToBaseline } from "./gate";

const baseline = { frameTimeMs: 0.5, syncLatencyMs: 100 };

function at(factor: number) {
  return {
    frameTimeMs: baseline.frameTimeMs * factor,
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

    const single = compareToBaseline({ frameTimeMs: 0.5, syncLatencyMs: 111 }, baseline);
    expect(single.pass).toBe(false);
    expect(single.results.map((r) => [r.metric, r.pass])).toEqual([
      ["frameTimeMs", true],
      ["syncLatencyMs", false],
    ]);

    expect(compareToBaseline(at(0.8), baseline).pass).toBe(true);

    expect(() => compareToBaseline(at(1), { frameTimeMs: 0, syncLatencyMs: 100 })).toThrow(
      /frameTimeMs/,
    );
    expect(() =>
      compareToBaseline(at(1), { frameTimeMs: 0.5, syncLatencyMs: Number.NaN }),
    ).toThrow(/syncLatencyMs/);
    expect(() => compareToBaseline(at(1), { frameTimeMs: -1, syncLatencyMs: 100 })).toThrow(
      /baseline/,
    );
  });

  it("AC-1: the sync latency floor absorbs a delta under 1 ms", () => {
    const base = { frameTimeMs: 0.5, syncLatencyMs: 3.0 };
    const small = compareToBaseline({ frameTimeMs: 0.5, syncLatencyMs: 3.5 }, base);
    expect(small.pass).toBe(true);
    const sync = small.results[1];
    expect(sync?.ratio).toBeCloseTo(1.167, 3);
    expect(sync?.floor).toBe(1);
    expect(small.results[0]?.floor).toBe(0);

    const large = compareToBaseline({ frameTimeMs: 0.5, syncLatencyMs: 4.2 }, base);
    expect(large.pass).toBe(false);
    expect(large.results[1]?.pass).toBe(false);
  });

  it("AC-1: a floor of 0 gates on the ratio alone", () => {
    const base = { frameTimeMs: 0.5, syncLatencyMs: 3.0 };
    const floors = { frameTimeMs: 0, syncLatencyMs: 0 };
    const result = compareToBaseline({ frameTimeMs: 0.5, syncLatencyMs: 3.5 }, base, 0.1, floors);
    expect(result.pass).toBe(false);
    expect(result.results[1]?.floor).toBe(0);
  });
});
