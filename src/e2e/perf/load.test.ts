// 0000124 REQ-001: the canvas load test checks its size, sums its samples, and compares every copy (ADR-0139).
import { describe, expect, it } from "vitest";
import {
  MAX_LOAD_AGENTS,
  checkLoadOptions,
  diffCanvases,
  renderLoadMarkdown,
  summarise,
  type LoadReport,
  type StickyView,
} from "./load";

const sticky = (id: string, x = 0): StickyView => ({ id, kind: "domain-event", text: id, x, y: 0 });

describe("0000124 req-001 load options", () => {
  it("AC-2: refuses 0 people, a negative agent count, too many agents, and 0 rounds", () => {
    expect(() => checkLoadOptions({ people: 0, agents: 1, rounds: 1 })).toThrow(RangeError);
    expect(() => checkLoadOptions({ people: 2, agents: -1, rounds: 1 })).toThrow(RangeError);
    expect(() => checkLoadOptions({ people: 2, agents: MAX_LOAD_AGENTS + 1, rounds: 1 })).toThrow(RangeError);
    expect(() => checkLoadOptions({ people: 2, agents: 1, rounds: 0 })).toThrow(RangeError);
    expect(() => checkLoadOptions({ people: 1.5, agents: 1, rounds: 1 })).toThrow(RangeError);
  });

  it("AC-2: accepts the default size of 50 people and 10 agents", () => {
    expect(() => checkLoadOptions({ people: 50, agents: 10, rounds: 5 })).not.toThrow();
    expect(MAX_LOAD_AGENTS).toBe(20);
  });
});

describe("0000124 req-001 summary and comparison", () => {
  it("AC-1: sums samples into count, p50, p95, and max", () => {
    const samples = Array.from({ length: 100 }, (_, i) => i + 1);
    expect(summarise(samples)).toEqual({ samples: 100, p50Ms: 50.5, p95Ms: 95, maxMs: 100 });
    expect(summarise([])).toEqual({ samples: 0, p50Ms: 0, p95Ms: 0, maxMs: 0 });
  });

  it("AC-1: names each copy that differs from the reference list", () => {
    const reference = [sticky("a"), sticky("b")];
    expect(diffCanvases(reference, [[sticky("b"), sticky("a")], [sticky("a"), sticky("b")]])).toEqual([]);
    expect(diffCanvases(reference, [[sticky("a")], [sticky("a"), sticky("b", 5)]])).toEqual([0, 1]);
  });

  it("AC-1: the report names the actors, both latencies, the target, and convergence", () => {
    const report: LoadReport = {
      people: 50,
      agents: 10,
      rounds: 5,
      hopDelayMs: 50,
      targetP95Ms: 200,
      person: { samples: 250, p50Ms: 120, p95Ms: 180, maxMs: 240 },
      agent: { samples: 50, p50Ms: 90, p95Ms: 150, maxMs: 200 },
      stickies: 240,
      convergedMs: 300,
      mismatches: 0,
      pass: true,
      host: "test-host, 4 CPUs",
    };
    const markdown = renderLoadMarkdown(report);
    expect(markdown).toContain("50 people and 10 agents");
    expect(markdown).toContain("| Person edit | 250 | 120.0 | 180.0 | 240.0 | yes |");
    expect(markdown).toContain("| Agent edit | 50 | 90.0 | 150.0 | 200.0 | yes |");
    expect(markdown).toContain("Converged: yes, in 300 ms, 240 stickies, 0 copies differ");
    expect(markdown).toContain("test-host, 4 CPUs");
  });
});
