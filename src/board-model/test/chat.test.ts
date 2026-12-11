// 0000024 REQ-001: the chat checks that the sync server and the browser share (ADR-0035).
import { describe, expect, it } from "vitest";
import {
  CHAT_COORDINATE_LIMIT,
  CHAT_RADIUS,
  MAX_CHAT_TEXT_LENGTH,
  isChatPoint,
  isNearChat,
  normaliseChatText,
} from "../src/index";

describe("0000024 REQ-001 chat checks (ADR-0035)", () => {
  it("holds the agreed limits", () => {
    expect(CHAT_RADIUS).toBe(1000);
    expect(MAX_CHAT_TEXT_LENGTH).toBe(500);
    expect(CHAT_COORDINATE_LIMIT).toBe(1e10);
  });

  it("AC-3: trims text and refuses empty, long, and control text", () => {
    expect(normaliseChatText("  hello  ")).toBe("hello");
    expect(normaliseChatText("line one\nline\ttwo")).toBe("line one\nline\ttwo");
    expect(normaliseChatText("")).toBeNull();
    expect(normaliseChatText("   \n ")).toBeNull();
    expect(normaliseChatText("a".repeat(500))).toBe("a".repeat(500));
    expect(normaliseChatText("a".repeat(501))).toBeNull();
    // Code points, not UTF-16 units: 500 emoji fit.
    expect(normaliseChatText("😀".repeat(500))).toBe("😀".repeat(500));
    expect(normaliseChatText("😀".repeat(501))).toBeNull();
    expect(normaliseChatText("bad\u0000text")).toBeNull();
    expect(normaliseChatText("bad\u001btext")).toBeNull();
    expect(normaliseChatText("bad\u007ftext")).toBeNull();
    expect(normaliseChatText("bad\u0085text")).toBeNull();
    expect(normaliseChatText("cr\rtext")).toBeNull();
    expect(normaliseChatText(42 as unknown as string)).toBeNull();
  });

  it("AC-3: accepts finite points within the limit only", () => {
    expect(isChatPoint(0, 0)).toBe(true);
    expect(isChatPoint(-1e10, 1e10)).toBe(true);
    expect(isChatPoint(1e11, 0)).toBe(false);
    expect(isChatPoint(0, -1e10 - 1)).toBe(false);
    expect(isChatPoint(Number.NaN, 0)).toBe(false);
    expect(isChatPoint(0, Number.POSITIVE_INFINITY)).toBe(false);
    expect(isChatPoint("1" as unknown as number, 0)).toBe(false);
  });

  it("AC-2: a point is near within the radius, edge included", () => {
    const centre = { x: 100, y: 100 };
    expect(isNearChat({ x: 100, y: 100 }, centre)).toBe(true);
    expect(isNearChat({ x: 700, y: 900 }, centre)).toBe(true);
    expect(isNearChat({ x: 1100, y: 100 }, centre)).toBe(true);
    expect(isNearChat({ x: 1100.01, y: 100 }, centre)).toBe(false);
    expect(isNearChat({ x: 5100, y: 100 }, centre)).toBe(false);
  });
});
