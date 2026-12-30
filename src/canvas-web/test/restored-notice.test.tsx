// 0000208 final pass (ADR-0214): after a restore reload, the page says the board came from a backup.
// The session sets a sessionStorage flag before the reload, and the next load of that canvas reads it
// once. The notice names the lost edits, goes through the polite live region, and stays until dismissed.
import { act, cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { markRestored, RESTORED_NOTICE, RESTORED_NOTICE_KEY, takeRestored } from "../src/restoreEpoch";
import { createSession, renderBoard } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

// renderBoard opens this canvas.
const CANVAS = "board-objects";

beforeEach(() => {
  pixi.fake?.apps.splice(0);
  window.sessionStorage.clear();
});

afterEach(() => {
  cleanup();
  window.sessionStorage.clear();
});

function liveText(): string {
  return Array.from(document.querySelectorAll('[aria-live="polite"]'))
    .map((node) => node.textContent ?? "")
    .join(" ");
}

describe("0000208 the restored notice", () => {
  it("reads the flag once, and only for the canvas that reloaded", () => {
    markRestored("canvas-a");
    expect(window.sessionStorage.getItem(RESTORED_NOTICE_KEY)).toBe("canvas-a");
    expect(takeRestored("canvas-b")).toBe(false);
    expect(takeRestored("canvas-a")).toBe(true);
    expect(takeRestored("canvas-a")).toBe(false);
  });

  it("loses only the notice when storage throws", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
      removeItem: () => {},
    };
    expect(() => markRestored("canvas-a", broken)).not.toThrow();
    expect(takeRestored("canvas-a", broken)).toBe(false);
  });

  it("shows no notice on a normal load", async () => {
    await renderBoard(createSession({ state: "granted", readOnly: false }));
    expect(screen.queryByTestId("restored-notice")).toBeNull();
    expect(liveText()).not.toContain("restored from a backup");
  });

  it("shows and announces the notice after a restore reload, until the person dismisses it", async () => {
    markRestored(CANVAS);
    await renderBoard(createSession({ state: "granted", readOnly: false }));
    const notice = screen.getByTestId("restored-notice");
    expect(notice.textContent).toContain(RESTORED_NOTICE);
    expect(RESTORED_NOTICE).toContain("restored from a backup");
    expect(RESTORED_NOTICE).toContain("may be gone");
    expect(liveText()).toContain(RESTORED_NOTICE);
    // The flag is gone, so the next load shows nothing.
    expect(window.sessionStorage.getItem(RESTORED_NOTICE_KEY)).toBeNull();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Dismiss" }));
    });
    expect(screen.queryByTestId("restored-notice")).toBeNull();
  });
});
