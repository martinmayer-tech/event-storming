import type { Sticky } from "@event-storming/board-model";
import { describe, expect, it } from "vitest";
import {
  blockingTime,
  compareMainThread,
  inputLatency,
  MAIN_THREAD_FLOORS,
  medianMainThread,
  renderMainThreadMarkdown,
  totalBlockingTime,
} from "./mainThread";
import { NEAR_COLUMNS, pickEdit } from "./remoteEditor";
import { FRAME_PHASES, MAIN_THREAD_PHASES } from "./scenario";

const metrics = (inputLatencyMs: number, blockingTimeMs: number, panelOpenMs: number) => ({
  inputLatencyMs,
  blockingTimeMs,
  panelOpenMs,
});

describe("REQ-001 main-thread measures", () => {
  it("AC-1: blocking time sums each long task past 50 ms", () => {
    expect(totalBlockingTime([])).toBe(0);
    expect(totalBlockingTime([50, 60, 120])).toBe(80);
    expect(blockingTime([{ inputLatencies: [], longTasks: [70] }, { inputLatencies: [], longTasks: [51, 49] }])).toBe(21);
  });

  it("AC-1: input latency is the 95th percentile over every phase's inputs", () => {
    const fast = Array.from({ length: 95 }, () => 10);
    const slow = Array.from({ length: 5 }, () => 200);
    expect(inputLatency([{ inputLatencies: fast, longTasks: [] }, { inputLatencies: slow, longTasks: [] }])).toBe(10);
    expect(inputLatency([{ inputLatencies: [...fast, ...slow, 300], longTasks: [] }])).toBe(200);
    expect(inputLatency([])).toBe(0);
  });

  it("AC-1: each side takes the median of its runs", () => {
    expect(medianMainThread([metrics(1, 10, 100), metrics(3, 30, 300), metrics(2, 20, 200)])).toEqual(metrics(2, 20, 200));
  });

  it("AC-2: the frame-time phases stay the three from before, and the new phases measure the main thread", () => {
    expect(FRAME_PHASES).toEqual(["pan-100", "zoom-sweep", "pan-25"]);
    expect(MAIN_THREAD_PHASES).toEqual(["remote-pan", "panel-remote"]);
  });
});

describe("REQ-001 the same-runner main-thread gate", () => {
  it("AC-3: a measure fails only past 10% and past its floor", () => {
    const base = metrics(20, 400, 600);
    const [latency, blocking, panel] = compareMainThread(metrics(20 + MAIN_THREAD_FLOORS.inputLatencyMs + 1, 440, 600), base);
    expect(latency).toMatchObject({ metric: "inputLatencyMs", pass: false });
    expect(blocking).toMatchObject({ metric: "blockingTimeMs", pass: true });
    expect(blocking?.ratio).toBeCloseTo(1.1, 10);
    expect(panel?.pass).toBe(true);
  });

  it("AC-3: a small rise within the floor passes however large its ratio", () => {
    const [latency, blocking] = compareMainThread(metrics(4, 60, 0), metrics(2, 0, 0));
    expect(latency?.pass).toBe(true);
    expect(blocking).toMatchObject({ ratio: null, pass: true });
    const [, worse] = compareMainThread(metrics(4, MAIN_THREAD_FLOORS.blockingTimeMs + 1, 0), metrics(2, 0, 0));
    expect(worse?.pass).toBe(false);
  });

  it("AC-3: a faster head passes", () => {
    expect(compareMainThread(metrics(5, 0, 50), metrics(50, 900, 900)).every((result) => result.pass)).toBe(true);
  });

  it("AC-3: a bad measure throws", () => {
    expect(() => compareMainThread(metrics(Number.NaN, 0, 0), metrics(1, 1, 1))).toThrow(/head inputLatencyMs/);
    expect(() => compareMainThread(metrics(1, 1, 1), metrics(1, -1, 1))).toThrow(/base blockingTimeMs/);
  });

  it("AC-3: the report shows the comparison, or the head alone with no base", () => {
    const head = metrics(12.34, 56, 789);
    const compared = renderMainThreadMarkdown(head, compareMainThread(head, metrics(12, 50, 800)));
    expect(compared).toContain("| inputLatencyMs | 12.3 | 12.0 | 1.028 | 8 | pass |");
    expect(renderMainThreadMarkdown(head, null)).toContain("| panelOpenMs | 789.0 | report only |");
  });
});

describe("REQ-001 the remote editor", () => {
  const stickies: Sticky[] = Array.from({ length: 200 }, (_, index) => ({
    id: `s${index}`,
    kind: "domain-event",
    text: `Order placed ${index + 1}`,
    x: (index % 50) * 240,
    y: Math.floor(index / 50) * 200,
    createdAt: index,
  }));

  it("AC-4: edits alternate between a sticky near the origin and one far off screen", () => {
    const first = pickEdit(0, stickies, 50);
    const second = pickEdit(1, stickies, 50);
    expect(first).toEqual({ id: "s0", text: "Order placed 1 (edit 1)", x: 2 });
    expect(second?.id).toBe("s199");
    expect(pickEdit(2, stickies, 50)?.id).toBe("s1");
    expect(pickEdit(2 * NEAR_COLUMNS, stickies, 50)?.id).toBe("s50");
  });

  it("AC-4: each edit changes the text and nudges x, and an empty canvas gives no edit", () => {
    const edited = { ...stickies[0]!, text: "Order placed 1 (edit 1)" };
    expect(pickEdit(48, [edited, ...stickies.slice(1)], 50)?.text).toBe("Order placed 1 (edit 49)");
    expect(pickEdit(2, stickies, 50)?.x).toBe(240 - 2);
    expect(pickEdit(4, stickies, 50)?.x).toBe(480 + 2);
    expect(pickEdit(0, [], 50)).toBeNull();
  });
});
