import { addSticky, setPhase, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import type { CanvasAccess, CanvasSession } from "../src/session";
import type { TutorialProgress, TutorialProgressStore } from "../src/tutorialProgress";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

function createSession(
  access: CanvasAccess = { state: "granted", readOnly: false },
  doc = new Y.Doc(),
): CanvasSession {
  return {
    doc,
    status: "connected",
    access,
    unsyncedChanges: 0,
    onAccess: () => () => {},
    onStatus: () => () => {},
    onUnsyncedChanges: () => () => {},
    destroy: () => doc.destroy(),
  };
}

function memoryProgress(initial: TutorialProgress | null = null): TutorialProgressStore & {
  saved: TutorialProgress | null;
} {
  const store = {
    saved: initial,
    load: () => store.saved,
    save: (progress: TutorialProgress) => {
      store.saved = progress;
    },
    clear: () => {
      store.saved = null;
    },
  };
  return store;
}

function openTutorial(): void {
  fireEvent.click(screen.getByRole("button", { name: "Tutorial" }));
}

function panelText(): string {
  return screen.getByRole("region", { name: "Tutorial" }).textContent ?? "";
}

function liveText(): string {
  // The page owns one polite live region, shared with keyboard moves.
  return document.querySelector('[aria-live="polite"].visually-hidden')?.textContent ?? "";
}

afterEach(() => {
  cleanup();
});

describe("req-003-tutorial-panel: the Tutorial panel", () => {
  it("AC-1: the panel opens at step 1 with focus on its heading", () => {
    render(<CanvasPage canvasId="c1" session={createSession()} tutorialProgress={memoryProgress()} />);
    const toggle = screen.getByRole("button", { name: "Tutorial" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    openTutorial();

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(panelText()).toContain("Step 1 of 6");
    expect(panelText()).toContain("Welcome to EventStorming");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Tutorial" }));
    expect(screen.getByRole("link", { name: /eventstorming\.com/ }).getAttribute("href")).toBe(
      "https://www.eventstorming.com/",
    );

    fireEvent.keyDown(screen.getByRole("region", { name: "Tutorial" }), { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Tutorial" })).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it("AC-2: a step completes from a canvas change, not from earlier stickies", () => {
    const session = createSession();
    setPhase(session.doc, "software-design");
    addSticky(session.doc, { text: "Old event", kind: "domain-event", x: 0, y: 0 });
    const progress = memoryProgress();
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(panelText()).toContain("Step 2 of 6");
    expect(panelText()).toContain("Not done yet");
    const next = screen.getByRole<HTMLButtonElement>("button", { name: "Next" });
    expect(next.disabled).toBe(true);

    act(() => setPhase(session.doc, "big-picture"));
    expect(panelText()).toContain("Step complete");
    expect(next.disabled).toBe(false);
    expect(liveText()).toBe("Step complete: Choose the Big Picture phase");

    fireEvent.click(next);
    expect(panelText()).toContain("Step 3 of 6");
    expect(panelText()).toContain("Not done yet");
    expect(progress.saved?.step).toBe(2);
    expect(progress.saved?.start.stickies).toHaveLength(1);

    act(() => {
      addSticky(session.doc, { text: "Customer", kind: "actor", x: 0, y: 0 });
    });
    expect(panelText()).toContain("Not done yet");
    act(() => {
      addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    });
    expect(panelText()).toContain("Step complete");
    expect(liveText()).toBe("Step complete: Add your first domain event");
  });

  it("Back, Skip step, Restart, and Finish move between steps", () => {
    const session = createSession();
    setPhase(session.doc, "software-design");
    const progress = memoryProgress();
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip step" }));
    expect(panelText()).toContain("Step 3 of 6");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(panelText()).toContain("Step 2 of 6");
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(panelText()).toContain("Step 1 of 6");
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    for (let index = 0; index < 4; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: index === 0 ? "Start" : "Skip step" }));
    }
    let eventId = "";
    act(() => {
      eventId = addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 }).id;
    });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip step" }));
    expect(panelText()).toContain("Step 5 of 6");
    act(() => {
      updateSticky(session.doc, eventId, { x: 200, y: 0 });
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(panelText()).toContain("Step 6 of 6");
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(screen.queryByRole("region", { name: "Tutorial" })).toBeNull();
  });

  it("a reload resumes at the saved step", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    const progress = memoryProgress({ step: 3, start: { phase: "big-picture", stickies: [] } });
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    expect(panelText()).toContain("Step 4 of 6");
    expect(panelText()).toContain("Not done yet");
  });

  it("a viewer reads the steps and a note with a link to a new canvas", () => {
    render(
      <CanvasPage
        canvasId="c1"
        session={createSession({ state: "granted", readOnly: true })}
        tutorialProgress={memoryProgress()}
      />,
    );
    openTutorial();

    expect(panelText()).toContain("You can only view this canvas.");
    expect(screen.getByRole("link", { name: "Open a new canvas" }).getAttribute("href")).toBe("/");
  });
});
