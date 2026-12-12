// 0000035 REQ-001: the sliding-window limiter (ADR-0049).
import { describe, expect, it } from "vitest";
import { createRateLimiter } from "../src/rateLimit";

describe("0000035 REQ-001 sliding-window limiter (ADR-0049)", () => {
  it("allows the limit in the window and refuses the next call", () => {
    let now = 1_000;
    const limiter = createRateLimiter({ limit: 3, windowMs: 10_000, now: () => now });
    expect([limiter.take("a"), limiter.take("a"), limiter.take("a")]).toEqual([true, true, true]);
    now += 9_999;
    expect(limiter.take("a")).toBe(false);
  });

  it("AC-3: the window slides, so a call counts for windowMs only", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 2, windowMs: 10_000, now: () => now });
    expect(limiter.take("a")).toBe(true);
    now = 5_000;
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
    now = 10_000;
    // The call at 0 has left the window. The call at 5,000 still counts.
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
  });

  it("AC-2: keys count apart", () => {
    const limiter = createRateLimiter({ limit: 1, windowMs: 10_000, now: () => 0 });
    expect(limiter.take("a")).toBe(true);
    expect(limiter.take("a")).toBe(false);
    expect(limiter.take("b")).toBe(true);
  });

  it("a refused call does not extend the wait", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 1, windowMs: 10_000, now: () => now });
    expect(limiter.take("a")).toBe(true);
    now = 9_000;
    expect(limiter.take("a")).toBe(false);
    now = 10_000;
    expect(limiter.take("a")).toBe(true);
  });

  it("drops a key once no call falls in its window", () => {
    let now = 0;
    const limiter = createRateLimiter({ limit: 5, windowMs: 10_000, now: () => now });
    limiter.take("a");
    limiter.take("b");
    expect(limiter.size()).toBe(2);
    now = 10_000;
    limiter.take("c");
    expect(limiter.size()).toBe(1);
  });
});
