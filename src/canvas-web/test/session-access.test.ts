import { describe, expect, it } from "vitest";
import { accessFromFailure, accessFromScope } from "../src/session";

describe("req-005 and req-003 canvas access from the sync server", () => {
  it("grants write access for the read-write scope", () => {
    expect(accessFromScope("read-write")).toEqual({ state: "granted", readOnly: false });
  });

  it("grants read-only access for a viewer", () => {
    expect(accessFromScope("readonly")).toEqual({ state: "granted", readOnly: true });
  });

  it("names a known refusal reason", () => {
    expect(accessFromFailure("canvas-limit")).toEqual({ state: "denied", reason: "canvas-limit" });
    expect(accessFromFailure("forbidden")).toEqual({ state: "denied", reason: "forbidden" });
    expect(accessFromFailure("invalid-token")).toEqual({ state: "denied", reason: "invalid-token" });
    expect(accessFromFailure("origin")).toEqual({ state: "denied", reason: "origin" });
  });

  it("maps an unknown reason to unknown, so server text never reaches the page", () => {
    expect(accessFromFailure("<script>")).toEqual({ state: "denied", reason: "unknown" });
  });
});
