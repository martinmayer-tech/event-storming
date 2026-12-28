import { addSticky, applyTemplate, setFormat, updateSticky } from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import { TutorialPanel } from "../src/TutorialPanel";
import type { CanvasAccess, CanvasSession, PresenceActor } from "../src/session";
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

/** A saved record. Tests may leave out the step actions, which then start empty (ADR-0044). */
type SavedProgress = Omit<TutorialProgress, "events" | "heard"> & Partial<Pick<TutorialProgress, "events" | "heard">>;

function memoryProgress(initial: SavedProgress | null = null): TutorialProgressStore & {
  saved: TutorialProgress | null;
  saves: number;
} {
  const store = {
    saved: initial ? { events: [], heard: false, ...initial } : null,
    saves: 0,
    load: () => store.saved,
    save: (progress: TutorialProgress) => {
      store.saved = progress;
      store.saves += 1;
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


/** Changes the canvas, then waits a frame, as the open panel reads the canvas once a frame (ADR-0186). */
async function canvasChange(change: () => void): Promise<void> {
  await act(async () => {
    change();
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

describe("req-003-tutorial-panel: the Tutorial panel", () => {
  it("AC-1: the panel opens at step 1 with focus on its heading", () => {
    render(<CanvasPage canvasId="c1" session={createSession()} tutorialProgress={memoryProgress()} />);
    const toggle = screen.getByRole("button", { name: "Tutorial" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");

    openTutorial();

    expect(toggle.getAttribute("aria-expanded")).toBe("true");
    expect(panelText()).toContain("Step 1 of 27");
    expect(panelText()).toContain("Welcome to EventStorming");
    expect(document.activeElement).toBe(screen.getByRole("heading", { name: "Tutorial" }));
    expect(screen.getByRole("link", { name: /eventstorming\.com/ }).getAttribute("href")).toBe(
      "https://www.eventstorming.com/",
    );

    fireEvent.keyDown(screen.getByRole("region", { name: "Tutorial" }), { key: "Escape" });
    expect(screen.queryByRole("region", { name: "Tutorial" })).toBeNull();
    expect(document.activeElement).toBe(toggle);
  });

  it("AC-2: a step completes from a canvas change, not from earlier stickies", async () => {
    const session = createSession();
    setFormat(session.doc, "software-design");
    addSticky(session.doc, { text: "Old event", kind: "domain-event", x: 0, y: 0 });
    const progress = memoryProgress();
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    expect(panelText()).toContain("Step 2 of 27");
    expect(panelText()).toContain("Not done yet");
    const next = screen.getByRole<HTMLButtonElement>("button", { name: "Next" });
    expect(next.disabled).toBe(true);

    await canvasChange(() => setFormat(session.doc, "big-picture"));
    expect(panelText()).toContain("Step complete");
    expect(next.disabled).toBe(false);
    expect(liveText()).toBe("Step complete: Choose the Big Picture format");

    fireEvent.click(next);
    expect(panelText()).toContain("Step 3 of 27");
    expect(panelText()).toContain("Not done yet");
    expect(progress.saved?.stepId).toBe("seed-milestones");
    expect(progress.saved?.start.stickies).toHaveLength(1);

    await canvasChange(() => {
      addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    });
    expect(panelText()).toContain("Not done yet");
    await canvasChange(() => applyTemplate(session.doc, "big-picture", { milestonesOnly: true }));
    expect(panelText()).toContain("Step complete");
    expect(liveText()).toBe("Step complete: Start from milestones");
  });

  it("Back, Skip step, Restart, and Finish move between steps", async () => {
    const session = createSession();
    setFormat(session.doc, "software-design");
    const progress = memoryProgress();
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    fireEvent.click(screen.getByRole("button", { name: "Start" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip step" }));
    expect(panelText()).toContain("Step 3 of 27");
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(panelText()).toContain("Step 2 of 27");
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(panelText()).toContain("Step 1 of 27");
    expect(screen.queryByRole("button", { name: "Back" })).toBeNull();

    for (let index = 0; index < 5; index += 1) {
      fireEvent.click(screen.getByRole("button", { name: index === 0 ? "Start" : "Skip step" }));
    }
    expect(panelText()).toContain("Step 6 of 27");
    const eventIds: string[] = [];
    await canvasChange(() => {
      eventIds.push(addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 }).id);
      eventIds.push(addSticky(session.doc, { text: "Order paid", kind: "domain-event", x: 300, y: 0 }).id);
    });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    fireEvent.click(screen.getByRole("button", { name: "Skip step" }));
    expect(panelText()).toContain("Step 6 of 27");
    await canvasChange(() => {
      updateSticky(session.doc, eventIds[0]!, { x: 200, y: 0 });
      updateSticky(session.doc, eventIds[1]!, { x: 500, y: 0 });
    });
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(panelText()).toContain("Step 7 of 27");
    // A new canvas starts in Big Picture, so each later step stays open until skipped.
    for (let step = 7; step < 27; step += 1) {
      const skip = screen.queryByRole("button", { name: "Skip step" });
      fireEvent.click(skip ?? screen.getByRole("button", { name: "Next" }));
    }
    expect(panelText()).toContain("Step 27 of 27");
    fireEvent.click(screen.getByRole("button", { name: "Finish" }));
    expect(screen.queryByRole("region", { name: "Tutorial" })).toBeNull();
  });

  it("a reload resumes at the saved step", () => {
    const session = createSession();
    addSticky(session.doc, { text: "Order placed", kind: "domain-event", x: 0, y: 0 });
    const progress = memoryProgress({ stepId: "chaotic-exploration", start: { phase: "big-picture", stickies: [] } });
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    expect(panelText()).toContain("Step 5 of 27");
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
    expect(screen.getByRole("link", { name: "Open a new canvas" }).getAttribute("href")).toBe("/new");
  });
});

describe("0000027 req-002-process-design-steps: the section line", () => {
  it("the panel names the section of the current step", () => {
    const session = createSession();
    const progress = memoryProgress({ stepId: "commands", start: { phase: "process-modelling", stickies: [] } });
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    expect(screen.getByTestId("tutorial-section").textContent).toBe("Process Modelling");
    expect(panelText()).toContain("Step 14 of 27");
    fireEvent.click(screen.getByRole("button", { name: "Restart" }));
    expect(screen.getByTestId("tutorial-section").textContent).toBe("Big Picture");
  });
});

describe("0000028 req-001-collaboration-section: the panel activity", () => {
  it("AC-2: saved progress at the finish opens at the last step", () => {
    const progress = memoryProgress({ stepId: "finish", start: { phase: "big-picture", stickies: [] } });
    render(<CanvasPage canvasId="c1" session={createSession()} tutorialProgress={progress} />);
    openTutorial();

    expect(panelText()).toContain("Step 27 of 27");
    expect(panelText()).toContain("Session complete");
  });

  it("AC-3: events from before the step began do not count", () => {
    const doc = new Y.Doc();
    const start = { phase: "big-picture" as const, stickies: [] };
    const progress = memoryProgress({ stepId: "share-canvas", start });
    const announce = vi.fn();
    const props = { doc, readOnly: false, progress, announce };
    const { rerender } = render(<TutorialPanel {...props} people={1} events={["invite-sent"]} />);
    openTutorial();

    expect(panelText()).toContain("Step 21 of 27");
    expect(screen.getByTestId("tutorial-section").textContent).toBe("Collaboration");
    expect(panelText()).toContain("Not done yet");
    rerender(<TutorialPanel {...props} people={1} events={["invite-sent", "invite-sent"]} />);
    expect(panelText()).toContain("Step complete");
    expect(announce).toHaveBeenCalledWith("Step complete: Share the canvas");

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(panelText()).toContain("See who is here");
    expect(panelText()).toContain("Not done yet");
    rerender(<TutorialPanel {...props} people={2} events={["invite-sent", "invite-sent"]} />);
    expect(panelText()).toContain("Step complete");

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(panelText()).toContain("Read the history");
    expect(panelText()).toContain("Not done yet");
    rerender(<TutorialPanel {...props} people={2} events={["invite-sent", "invite-sent", "history-opened"]} />);
    expect(panelText()).toContain("Step complete");
  });
});

describe("0000028 req-003-presence-step: the person count on the page", () => {
  function presenceSession(actors: PresenceActor[]): CanvasSession & { push(next: PresenceActor[]): void } {
    const listeners = new Set<(next: PresenceActor[]) => void>();
    const session = createSession();
    return {
      ...session,
      presence: actors,
      onPresence: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      push: (next) => listeners.forEach((listener) => listener(next)),
    };
  }
  const person = (id: string): PresenceActor => ({ kind: "human", id, name: id, lastSeenAt: "2026-12-11T00:00:00Z" });
  const agent: PresenceActor = { kind: "agent", id: "a1", name: "Summariser", lastSeenAt: "2026-12-11T00:00:00Z" };

  it("AC-1 and AC-2: a second person completes the step, and an agent does not", () => {
    const session = presenceSession([person("alice"), agent]);
    const progress = memoryProgress({ stepId: "presence", start: { phase: "big-picture", stickies: [] } });
    render(<CanvasPage canvasId="c1" session={session} tutorialProgress={progress} />);
    openTutorial();

    expect(panelText()).toContain("See who is here");
    expect(panelText()).toContain("Not done yet");
    act(() => session.push([person("alice"), person("bob"), agent]));
    expect(panelText()).toContain("Step complete");
  });
});

describe("0000030 req-002-voice-step-check: the heard prop", () => {
  it("AC-1 and AC-2: the voice step completes only while someone hears the learner", () => {
    const doc = new Y.Doc();
    const start = { phase: "big-picture" as const, stickies: [] };
    const progress = memoryProgress({ stepId: "voice-nearby", start });
    const announce = vi.fn();
    const props = { doc, readOnly: false, progress, announce, people: 2 };
    const { rerender } = render(<TutorialPanel {...props} />);
    openTutorial();

    expect(panelText()).toContain("Join voice");
    expect(panelText()).toContain("Not done yet");
    rerender(<TutorialPanel {...props} heard={false} />);
    expect(panelText()).toContain("Not done yet");
    rerender(<TutorialPanel {...props} heard />);
    expect(panelText()).toContain("Step complete");
    expect(announce).toHaveBeenCalledWith("Step complete: Join voice");
  });
});

describe("0000031 req-001-saved-step-actions: the panel keeps step actions", () => {
  const start = { phase: "big-picture" as const, stickies: [] };

  it("AC-2: saved actions restore a finished step with no page events", () => {
    const doc = new Y.Doc();
    const props = { doc, readOnly: false, announce: vi.fn() };
    render(<TutorialPanel {...props} progress={memoryProgress({ stepId: "history", start, events: ["history-opened"] })} />);
    openTutorial();
    expect(panelText()).toContain("Read the history");
    expect(panelText()).toContain("Step complete");
    cleanup();

    render(<TutorialPanel {...props} heard={false} progress={memoryProgress({ stepId: "voice-nearby", start, heard: true })} />);
    openTutorial();
    expect(panelText()).toContain("Join voice");
    expect(panelText()).toContain("Step complete");
  });

  it("AC-2: a new name or heard saves once, and a step change empties the events and keeps heard", () => {
    const doc = new Y.Doc();
    const progress = memoryProgress({ stepId: "history", start });
    const props = { doc, readOnly: false, progress, announce: vi.fn(), people: 1 };
    const { rerender } = render(<TutorialPanel {...props} events={["invite-sent"]} />);
    openTutorial();
    expect(progress.saves).toBe(0);

    rerender(<TutorialPanel {...props} events={["invite-sent", "history-opened"]} />);
    expect(progress.saved).toMatchObject({ stepId: "history", events: ["history-opened"], heard: false });
    expect(progress.saves).toBe(1);
    expect(panelText()).toContain("Step complete");

    rerender(<TutorialPanel {...props} events={["invite-sent", "history-opened", "history-opened"]} />);
    expect(progress.saves).toBe(1);

    rerender(<TutorialPanel {...props} events={["invite-sent", "history-opened", "history-opened"]} heard />);
    expect(progress.saved).toMatchObject({ events: ["history-opened"], heard: true });
    expect(progress.saves).toBe(2);

    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(progress.saved).toMatchObject({ stepId: "proximity", events: [], heard: true });
  });
});

describe("0000036 REQ-002 AC-2: a trimmed start takes a fresh snapshot on open (ADR-0050)", () => {
  it("does not count old stickies, and saves the fresh start with no flag", async () => {
    const doc = new Y.Doc();
    addSticky(doc, { kind: "domain-event", text: "Order placed", x: 0, y: 0 });
    addSticky(doc, { kind: "domain-event", text: "Order paid", x: 200, y: 0 });
    const progress = memoryProgress({
      stepId: "chaotic-exploration",
      start: { phase: "big-picture", stickies: [] },
      startTrimmed: true,
    });
    render(<CanvasPage canvasId="c1" session={createSession(undefined, doc)} tutorialProgress={progress} />);
    // Closed, the panel announces nothing for the trimmed start.
    expect(liveText()).not.toContain("Step complete");

    openTutorial();

    expect(panelText()).toContain("Explore without discussion");
    expect(panelText()).not.toContain("Step complete");
    expect(progress.saved?.startTrimmed).toBeUndefined();
    expect(progress.saved?.start.stickies).toHaveLength(2);
    expect(progress.saved?.stepId).toBe("chaotic-exploration");

    // Five domain events added after the resume complete the step.
    await canvasChange(() => {
      for (let index = 0; index < 5; index += 1) {
        addSticky(doc, { kind: "domain-event", text: `Order shipped ${index}`, x: 400 + index, y: 0 });
      }
    });
    expect(panelText()).toContain("Step complete");
  });
});
