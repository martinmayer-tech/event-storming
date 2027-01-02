import { describe, expect, it } from "vitest";
import { MAX_COORDINATE, MAX_FULL_NAME_LENGTH, cleanFullName, normaliseHeading, parseLiveUser, parseVoiceSpot } from "../src/index";

/** The voice field and the first name of ADR-0218. */
describe("0000219 voice icons: shared shapes", () => {
  it("reads a voice spot in whole board units and whole degrees", () => {
    expect(parseVoiceSpot({ x: 10.4, y: -3.6, heading: 45.2 })).toEqual({ x: 10, y: -4, heading: 45 });
    expect(parseVoiceSpot({ x: 0, y: 0, heading: -15 })).toEqual({ x: 0, y: 0, heading: 345 });
    expect(parseVoiceSpot({ x: 0, y: 0, heading: 720 })).toEqual({ x: 0, y: 0, heading: 0 });
    expect(parseVoiceSpot(null)).toBeNull();
  });

  it("refuses a voice spot of a bad shape", () => {
    for (const bad of [
      { x: 0, y: 0 },
      { x: 0, y: 0, heading: "up" },
      { x: 0, y: 0, heading: Number.POSITIVE_INFINITY },
      { x: 0, y: 0, heading: 1e6 },
      { x: MAX_COORDINATE * 2, y: 0, heading: 0 },
      { x: "1", y: 0, heading: 0 },
      [0, 0, 0],
      undefined,
    ]) {
      expect(parseVoiceSpot(bad)).toBeUndefined();
    }
  });

  it("turns any angle into 0 to 359 degrees", () => {
    expect(normaliseHeading(360)).toBe(0);
    expect(normaliseHeading(-1)).toBe(359);
    expect(normaliseHeading(Number.NaN)).toBe(0);
  });

  it("keeps a full name with a letter, and drops an email, a blank, or a control character", () => {
    expect(cleanFullName("  Ana ")).toBe("Ana");
    expect(cleanFullName("Zoë")).toBe("Zoë");
    expect(cleanFullName(" Ana  Kovač ")).toBe("Ana Kovač");
    expect(cleanFullName("x".repeat(MAX_FULL_NAME_LENGTH + 5))).toHaveLength(MAX_FULL_NAME_LENGTH);
    for (const bad of ["ana@example.test", "   ", "\u0007Ana", "1234", 7, null, undefined]) {
      expect(cleanFullName(bad)).toBeUndefined();
    }
  });

  it("reads a stamped full name, and leaves out one that fails the rule", () => {
    expect(parseLiveUser({ id: "s", name: "ana", fullName: "Ana" })).toEqual({ id: "s", name: "ana", fullName: "Ana" });
    expect(parseLiveUser({ id: "s", name: "ana", fullName: "a@b.c" })).toEqual({ id: "s", name: "ana" });
    expect(parseLiveUser({ id: "s", name: "ana", fullName: "x".repeat(MAX_FULL_NAME_LENGTH + 1) })).toEqual({ id: "s", name: "ana" });
  });
});
