import { describe, expect, it } from "vitest";
import { compareToBaseline } from "./gate";
import {
  applyPairedFrameGate,
  comparePaired,
  headTopUp,
  interleaveOrder,
  PAIRED_RUNS,
  runOrder,
  STORED_RUNS,
} from "./pairedGate";

const stored = { frameTimeMs: 1.0, syncLatencyMs: 3.0 };

describe("REQ-001 paired frame-time gate", () => {
  it("AC-1: the paired ratio passes at 1.10 and fails above it", () => {
    expect(comparePaired(1.1, 1.0)).toMatchObject({ head: 1.1, base: 1.0, pass: true });
    expect(comparePaired(1.1, 1.0).ratio).toBeCloseTo(1.1, 10);
    expect(comparePaired(1.11, 1.0).pass).toBe(false);
    expect(comparePaired(0.8, 1.0).pass).toBe(true);
  });

  it("AC-1: a bad base median throws", () => {
    expect(() => comparePaired(1, 0)).toThrow(/base/);
    expect(() => comparePaired(1, Number.NaN)).toThrow(/base/);
    expect(() => comparePaired(Number.NaN, 1)).toThrow(/head/);
  });

  it("AC-1: a slow runner fails the stored check but passes the paired check", () => {
    const gate = compareToBaseline({ frameTimeMs: 1.158, syncLatencyMs: 3.0 }, stored);
    expect(gate.pass).toBe(false);
    const combined = applyPairedFrameGate(gate, comparePaired(1.158, 1.15));
    expect(combined.pass).toBe(true);
    expect(combined.results[0]).toMatchObject({ metric: "frameTimeMs", pass: true });
    expect(combined.paired?.pass).toBe(true);
  });

  it("AC-1: a real regression fails both checks", () => {
    const gate = compareToBaseline({ frameTimeMs: 1.2, syncLatencyMs: 3.0 }, stored);
    const combined = applyPairedFrameGate(gate, comparePaired(1.2, 1.0));
    expect(combined.pass).toBe(false);
    expect(combined.results[0]?.pass).toBe(false);
  });

  it("AC-1: a paired rise under the stored limit passes", () => {
    const gate = compareToBaseline({ frameTimeMs: 1.05, syncLatencyMs: 3.0 }, stored);
    const combined = applyPairedFrameGate(gate, comparePaired(1.05, 0.9));
    expect(combined.paired?.pass).toBe(false);
    expect(combined.pass).toBe(true);
  });

  it("AC-1: the paired check never rescues sync latency", () => {
    const gate = compareToBaseline({ frameTimeMs: 1.0, syncLatencyMs: 9.0 }, stored);
    const combined = applyPairedFrameGate(gate, comparePaired(1.0, 1.0));
    expect(combined.pass).toBe(false);
    expect(combined.results[1]?.pass).toBe(false);
  });

  it("AC-3: with no paired result the stored gate stands", () => {
    const gate = compareToBaseline({ frameTimeMs: 1.158, syncLatencyMs: 3.0 }, stored);
    const combined = applyPairedFrameGate(gate, null);
    expect(combined.pass).toBe(false);
    expect(combined.paired).toBeNull();
  });

  it("AC-1: the run order alternates head and base in ABBA blocks", () => {
    expect(interleaveOrder(2)).toEqual(["head", "base", "base", "head"]);
    expect(interleaveOrder(3)).toEqual(["head", "base", "base", "head", "head", "base"]);
    const nine = interleaveOrder(9);
    expect(nine.filter((side) => side === "head")).toHaveLength(9);
    expect(nine.filter((side) => side === "base")).toHaveLength(9);
  });
});

describe("0000022 shorter Performance gate (ADR-0033)", () => {
  it("AC-1: with a base build the test runs 5 head and 5 base scenarios in ABBA order", () => {
    expect(PAIRED_RUNS).toBe(5);
    const order = runOrder(true);
    expect(order).toEqual(interleaveOrder(PAIRED_RUNS));
    expect(order.filter((side) => side === "head")).toHaveLength(5);
    expect(order.filter((side) => side === "base")).toHaveLength(5);
  });

  it("AC-2: without a base build the test runs 9 head scenarios", () => {
    expect(STORED_RUNS).toBe(9);
    expect(runOrder(false)).toEqual(Array(9).fill("head"));
  });

  it("AC-2: a failed base tops the head side up to 9 runs, and a good one adds none", () => {
    expect(headTopUp(5, true)).toBe(4);
    expect(headTopUp(2, true)).toBe(7);
    expect(headTopUp(5, false)).toBe(0);
    expect(headTopUp(9, true)).toBe(0);
  });
});
