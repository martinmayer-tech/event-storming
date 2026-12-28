// 0000176 U4: the tutorial follows the Big Picture flow of the book.
import {
  addLane,
  addSticky,
  listStickies,
  revealVote,
  setAskedMissing,
  setHoldHotspots,
  setStep,
  startVote,
  updateSticky,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { TutorialPanel } from "../src/TutorialPanel";
import { snapshotCanvas } from "../src/tutorial";
import type { TutorialProgress, TutorialProgressStore } from "../src/tutorialProgress";

function memoryProgress(stepId: string, doc: Y.Doc): TutorialProgressStore & { saved: TutorialProgress | null } {
  const store = {
    saved: { stepId, start: snapshotCanvas(doc), events: [], heard: false } as TutorialProgress | null,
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

function openAt(stepId: string, doc = new Y.Doc(), readOnly = false) {
  const announce = vi.fn();
  const progress = memoryProgress(stepId, doc);
  render(<TutorialPanel doc={doc} readOnly={readOnly} progress={progress} announce={announce} />);
  fireEvent.click(screen.getByRole("button", { name: "Tutorial" }));
  return { doc, announce, progress };
}

function panelText(): string {
  return screen.getByRole("region", { name: "Tutorial" }).textContent ?? "";
}

/** Changes the canvas, then waits a frame, as the open panel reads the canvas once a frame (ADR-0186). */
async function canvasChange(change: () => void): Promise<void> {
  await act(async () => {
    change();
    await new Promise((resolve) => requestAnimationFrame(resolve));
  });
}

afterEach(() => {
  cleanup();
});

describe("0000176 U4 book-tutorial: the panel runs the book's Big Picture flow", () => {
  it("the welcome step says the board starts from milestones", () => {
    openAt("welcome");
    expect(panelText()).toMatch(/milestones/i);
    expect(panelText()).toContain("Step 1 of 27");
  });

  it("an editor adds the milestones with one button, which completes the step and announces it", async () => {
    const { doc, announce } = openAt("seed-milestones");
    expect(panelText()).toContain("Start from milestones");
    expect(panelText()).toContain("Step 3 of 27");
    expect(panelText()).toContain("Not done yet");

    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "Add milestones" }));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    });

    const pivotal = listStickies(doc).filter((sticky) => sticky.kind === "domain-event" && sticky.pivotal);
    expect(pivotal).toHaveLength(4);
    expect(announce).toHaveBeenCalledWith(expect.stringMatching(/milestones added/i));
    expect(panelText()).toContain("Step complete");
    expect(announce).toHaveBeenCalledWith("Step complete: Start from milestones");
    // A finished seed hides the button, so a second click cannot add the milestones twice.
    expect(screen.queryByRole("button", { name: "Add milestones" })).toBeNull();
  });

  it("a viewer sees no Add milestones button", () => {
    openAt("seed-milestones", new Y.Doc(), true);
    expect(panelText()).toContain("Start from milestones");
    expect(screen.queryByRole("button", { name: "Add milestones" })).toBeNull();
  });

  it("the Add milestones button shows on the seed step only", () => {
    openAt("chaotic-exploration");
    expect(screen.queryByRole("button", { name: "Add milestones" })).toBeNull();
  });

  it("hold-hotspots completes when the owner turns on the hold", async () => {
    const { doc } = openAt("hold-hotspots");
    expect(panelText()).toContain("Step 4 of 27");
    expect(panelText()).toContain("Not done yet");
    await canvasChange(() => setHoldHotspots(doc, true));
    expect(panelText()).toContain("Step complete");
  });

  it("pivotal-and-lanes completes on a new pivotal event and a lane", async () => {
    const doc = new Y.Doc();
    const event = addSticky(doc, { text: "Order packed", kind: "domain-event", x: 0, y: 0 });
    openAt("pivotal-and-lanes", doc);
    expect(panelText()).toContain("Step 7 of 27");
    await canvasChange(() => updateSticky(doc, event.id, { pivotal: true }));
    expect(panelText()).toContain("Not done yet");
    await canvasChange(() => addLane(doc, { name: "Refunds", y: 400 }));
    expect(panelText()).toContain("Step complete");
  });

  it("walk-through completes when the group ticks an event as validated", async () => {
    const doc = new Y.Doc();
    const event = addSticky(doc, { text: "Order paid", kind: "domain-event", x: 0, y: 0 });
    openAt("walk-through", doc);
    expect(panelText()).toContain("Step 9 of 27");
    await canvasChange(() => updateSticky(doc, event.id, { validated: true }));
    expect(panelText()).toContain("Step complete");
  });

  it("problems-opportunities completes on a new hotspot and a new opportunity", async () => {
    const { doc } = openAt("problems-opportunities");
    expect(panelText()).toContain("Step 10 of 27");
    await canvasChange(() => {
      setStep(doc, "problems-opportunities");
      addSticky(doc, { text: "Who approves refunds?", kind: "hotspot", x: 0, y: 0 });
    });
    expect(panelText()).toContain("Not done yet");
    await canvasChange(() => {
      addSticky(doc, { text: "Refund in one click", kind: "opportunity", x: 0, y: 0 });
    });
    expect(panelText()).toContain("Step complete");
  });

  it("vote completes once the owner reveals the vote", async () => {
    const { doc } = openAt("vote");
    expect(panelText()).toContain("Step 11 of 27");
    await canvasChange(() => startVote(doc));
    expect(panelText()).toContain("Not done yet");
    await canvasChange(() => revealVote(doc));
    expect(panelText()).toContain("Step complete");
  });

  it("wrap-up-checks completes once the owner ticks that someone asked what is missing", async () => {
    const { doc } = openAt("wrap-up-checks");
    expect(panelText()).toContain("Step 12 of 27");
    expect(panelText()).toContain("Big Picture");
    await canvasChange(() => setAskedMissing(doc, true));
    expect(panelText()).toContain("Step complete");
    fireEvent.click(screen.getByRole("button", { name: "Next" }));
    expect(panelText()).toContain("Move to Process Modelling");
  });
});
