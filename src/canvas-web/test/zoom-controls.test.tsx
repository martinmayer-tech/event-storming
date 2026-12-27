import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { useEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasSession } from "../src/session";
import type { SceneControls } from "../src/StickyScene";
import { ZoomControls } from "../src/ZoomControls";
import { DEFAULT_VIEWPORT, MAX_SCALE, MIN_SCALE, zoomAt } from "../src/viewport";

// A stand-in scene keeps the real zoom maths and skips PixiJS.
vi.mock("../src/StickyScene", () => ({
  StickyScene: ({
    onViewReady,
    onScaleChange,
  }: {
    onViewReady?: (controls: SceneControls) => void;
    onScaleChange?: (scale: number) => void;
  }) => {
    useEffect(() => {
      let view = DEFAULT_VIEWPORT;
      onViewReady?.({
        panBy() {},
        zoomBy(factor) {
          view = zoomAt(view, { x: 0, y: 0 }, factor);
          onScaleChange?.(view.scale);
        },
        reset() {
          view = DEFAULT_VIEWPORT;
          onScaleChange?.(view.scale);
        },
      });
    }, [onViewReady, onScaleChange]);
    return null;
  },
  default: () => null,
}));

function createSession(): CanvasSession {
  return {
    doc: new Y.Doc(),
    status: "connected",
    access: { state: "granted", readOnly: false },
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => undefined,
    onUnsyncedChanges: () => () => undefined,
    destroy: () => undefined,
  };
}

afterEach(() => {
  cleanup();
});

describe("REQ-002 pan and zoom input", () => {
  it("AC-1: two zoom-in presses read 156% and reset reads 100%", () => {
    render(<CanvasPage canvasId="zoom" session={createSession()} />);
    const level = screen.getByLabelText(/zoom level/i);
    expect(level.textContent).toBe("100%");

    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    fireEvent.click(screen.getByRole("button", { name: "Zoom in" }));
    expect(level.textContent).toBe("156%");

    fireEvent.click(screen.getByRole("button", { name: /^Reset view/ }));
    expect(level.textContent).toBe("100%");
  });

  it("AC-1: zoom out divides the scale by 1.25", () => {
    render(<CanvasPage canvasId="zoom" session={createSession()} />);
    fireEvent.click(screen.getByRole("button", { name: "Zoom out" }));
    expect(screen.getByLabelText(/zoom level/i).textContent).toBe("80%");
  });

  it("AC-1: the buttons stay disabled until the scene is ready", () => {
    render(
      <ZoomControls
        scale={1}
        ready={false}
        onZoomIn={() => undefined}
        onZoomOut={() => undefined}
        onReset={() => undefined}
      />,
    );
    expect(screen.getByRole("group", { name: "Zoom" })).toBeTruthy();
    for (const name of ["Zoom out", "Zoom in", /^Reset view/]) {
      expect(screen.getByRole("button", { name }).hasAttribute("disabled")).toBe(true);
    }
  });

  it("AC-1: zoom in disables at the largest scale and zoom out at the smallest", () => {
    const noop = () => undefined;
    const { rerender } = render(
      <ZoomControls scale={MAX_SCALE} ready onZoomIn={noop} onZoomOut={noop} onReset={noop} />,
    );
    expect(screen.getByRole("button", { name: "Zoom in" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Zoom out" }).hasAttribute("disabled")).toBe(false);
    expect(screen.getByLabelText(/zoom level/i).textContent).toBe("400%");

    act(() => {
      rerender(
        <ZoomControls scale={MIN_SCALE} ready onZoomIn={noop} onZoomOut={noop} onReset={noop} />,
      );
    });
    expect(screen.getByRole("button", { name: "Zoom out" }).hasAttribute("disabled")).toBe(true);
    expect(screen.getByRole("button", { name: "Zoom in" }).hasAttribute("disabled")).toBe(false);
    expect(screen.getByLabelText(/zoom level/i).textContent).toBe("10%");
  });
});
