// 0000220: deploy/proximity/release.mjs picks releases of the proximity service for CI and the SDK bump (ADR-0221).
// A release is the first commit where product.yml changes its version. Only releases whose App CI passed count.
import { describe, expect, it } from "vitest";
// @ts-expect-error The script is plain JavaScript with JSDoc types.
import { pickFirstOf, pickNewest, releasesOf } from "../../../deploy/proximity/release.mjs";

type Release = { sha: string; version: string; contract: string | null; passed: boolean };

describe("0000220 proximity releases", () => {
  it("takes the oldest commit of each version as its release, and skips commits that kept the version", () => {
    const commits = [
      { sha: "e39c650", version: "0.90.0" },
      { sha: "bc262c8", version: "0.89.0" },
      { sha: "095d75a", version: "0.89.0" },
      { sha: "46b31dd", version: "0.88.1" },
    ];
    expect(releasesOf(commits)).toEqual([
      { sha: "e39c650", version: "0.90.0" },
      { sha: "095d75a", version: "0.89.0" },
      { sha: "46b31dd", version: "0.88.1" },
    ]);
  });

  const releases: Release[] = [
    { sha: "f00", version: "1.2.0", contract: "2.0.0", passed: true },
    { sha: "e00", version: "0.93.0", contract: "1.3.0", passed: false },
    { sha: "d00", version: "0.92.0", contract: "1.2.0", passed: true },
    { sha: "c00", version: "0.91.0", contract: "1.1.0", passed: true },
    { sha: "e39c650", version: "0.90.0", contract: "1.1.0", passed: true },
    { sha: "095d75a", version: "0.89.0", contract: "1.0.0", passed: true },
  ];

  it("picks the newest passed release of the range's major, and names a newer major apart", () => {
    const { newest, newerMajor } = pickNewest(releases, 1);
    expect(newest.sha).toBe("d00");
    expect(newerMajor.sha).toBe("f00");
  });

  it("names no newer major when none exists", () => {
    expect(pickNewest(releases.slice(1), 1).newerMajor).toBeNull();
  });

  it("finds no release of a major that nothing speaks", () => {
    expect(pickNewest(releases, 3).newest).toBeNull();
  });

  it("picks the first release of a contract minor as the oldest service that speaks it", () => {
    expect(pickFirstOf(releases, "1.1").sha).toBe("e39c650");
    expect(pickFirstOf(releases, "1.0.0").sha).toBe("095d75a");
    expect(pickFirstOf(releases, "1.3")).toBeNull();
  });
});
