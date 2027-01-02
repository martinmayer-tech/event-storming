// 0000239 REQ-004 (ADR-0245): a drag snaps to nearby edges and centres with guides, and to the grid when it is on.
import { describe, expect, it } from "vitest";
import { boundsOf, snapOffset } from "../src/snapping";

const box = (x: number, y: number, width = 100, height = 60) => ({ x, y, width, height });

describe("REQ-004 AC-1: edge snap with a guide", () => {
  it("lands the left edge on a target's left edge within the tolerance", () => {
    const result = snapOffset(box(0, 300), { dx: 403, dy: 0 }, [box(400, 0)], 6, null);
    expect(result.dx).toBe(400);
    expect(result.dy).toBe(0);
    expect(result.guides).toContainEqual({ axis: "x", at: 400, from: 0, to: 360 });
  });

  it("snaps centres and each axis on its own, to the nearest match", () => {
    const result = snapOffset(box(0, 0), { dx: 252, dy: 97 }, [box(200, 100, 200, 60), box(600, 0)], 6, null);
    expect(result.dx).toBe(250);
    expect(result.dy).toBe(100);
  });

  it("leaves a drag beyond the tolerance as the pointer puts it", () => {
    expect(snapOffset(box(0, 0), { dx: 410, dy: 33 }, [box(400, 100)], 6, null)).toEqual({ dx: 410, dy: 33, guides: [] });
  });
});

describe("REQ-004 AC-2: grid snap", () => {
  it("lands on the grid when no edge matches and the grid is on", () => {
    expect(snapOffset(box(0, 0), { dx: 110, dy: 37 }, [], 6, 24)).toMatchObject({ dx: 120, dy: 48 });
  });

  it("prefers an edge match over the grid", () => {
    expect(snapOffset(box(0, 0), { dx: 403, dy: 0 }, [box(401, 500)], 6, 24).dx).toBe(401);
  });
});

describe("REQ-004: the moving box of a group", () => {
  it("takes the bounds of every dragged box", () => {
    expect(boundsOf([box(0, 0), box(200, 50, 50, 50)])).toEqual({ x: 0, y: 0, width: 250, height: 100 });
    expect(boundsOf([])).toBeNull();
  });
});
