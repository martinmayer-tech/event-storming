// 0000231 REQ-001 and REQ-002: the centre cursor of a touch-only device (ADR-0238).
import { describe, expect, it } from "vitest";
import { isTouchOnly, sharesPointer, visibleCentre } from "../src/touchCursor";

function media(matches: Record<string, boolean>) {
  return (query: string) => ({ matches: matches[query] ?? false });
}

describe("isTouchOnly", () => {
  it("is true for a coarse pointer with no fine pointer", () => {
    expect(isTouchOnly(media({ "(pointer: coarse)": true }))).toBe(true);
  });

  it("is false when any fine pointer exists", () => {
    expect(isTouchOnly(media({ "(pointer: coarse)": true, "(any-pointer: fine)": true }))).toBe(false);
  });

  it("is false for a mouse", () => {
    expect(isTouchOnly(media({ "(pointer: fine)": true, "(any-pointer: fine)": true }))).toBe(false);
  });

  it("is false with no media query support", () => {
    expect(isTouchOnly(undefined)).toBe(false);
  });
});

describe("sharesPointer", () => {
  it("shares a mouse and a pen", () => {
    expect(sharesPointer("mouse")).toBe(true);
    expect(sharesPointer("pen")).toBe(true);
  });

  it("never shares a touch", () => {
    expect(sharesPointer("touch")).toBe(false);
  });
});

describe("visibleCentre", () => {
  const canvas = { left: 0, top: 0, width: 400, height: 800 };

  it("is the centre of the canvas with no visual viewport", () => {
    expect(visibleCentre(canvas, null)).toEqual({ x: 200, y: 400 });
  });

  it("leaves out the part the keyboard covers", () => {
    expect(visibleCentre(canvas, { offsetLeft: 0, offsetTop: 0, width: 400, height: 500 })).toEqual({ x: 200, y: 250 });
  });

  it("reads the canvas offset on the page", () => {
    const placed = { left: 0, top: 100, width: 400, height: 700 };
    expect(visibleCentre(placed, { offsetLeft: 0, offsetTop: 0, width: 400, height: 500 })).toEqual({ x: 200, y: 200 });
  });

  it("falls back to the canvas centre when nothing shows", () => {
    expect(visibleCentre(canvas, { offsetLeft: 0, offsetTop: 900, width: 400, height: 100 })).toEqual({ x: 200, y: 400 });
  });
});
