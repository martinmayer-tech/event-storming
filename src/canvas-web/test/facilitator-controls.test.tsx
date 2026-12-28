// 0000175 bundle 2 (ADR-0191), unit U5: the workshop strip in the top bar and the facilitator controls.
import {
  WORKSHOP_ROOT,
  WORKSHOP_STEPS,
  readWorkshop,
  setNarrator,
  setPersonName,
  setStep,
  startTimer,
} from "@event-storming/board-model";
import { act, cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { CanvasSession, SelfInfo } from "../src/session";
import { createSession, renderBoard } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

const ALICE = "0f8fad5b-d9cb-469f-a165-70867728950e";
const BOB = "7c9e6679-7425-40de-944b-e07fc1f90ae7";
const OWNER: SelfInfo = { id: ALICE, name: "Alice", role: "owner" };
const EDITOR: SelfInfo = { id: BOB, name: "Bob", role: "editor" };

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

function sessionAs(self: SelfInfo): CanvasSession {
  return { ...createSession(), self, onSelf: () => () => {} };
}

function strip(): HTMLElement {
  return screen.getByRole("group", { name: "Workshop steps" });
}

function liveText(): string {
  return document.querySelector('main > div.visually-hidden[aria-live="polite"]')?.textContent ?? "";
}

function openWorkshopPanel(): HTMLElement {
  const dock = screen.getByRole("navigation", { name: "Panels" });
  fireEvent.click(within(dock).getByRole("button", { name: "Workshop" }));
  const heading = screen.getByRole("heading", { name: "Facilitation" });
  return heading.closest("section") as HTMLElement;
}

describe("the workshop strip", () => {
  it("shows one dot per step and marks the current step", async () => {
    const session = sessionAs(EDITOR);
    setStep(session.doc, "enforce-timeline");
    await renderBoard(session);
    const group = strip();
    for (const [index, step] of WORKSHOP_STEPS.entries()) {
      expect(within(group).getByText(`Step ${index + 1}: ${step.name}`, { exact: false })).toBeTruthy();
    }
    const current = group.querySelectorAll('[aria-current="step"]');
    expect(current).toHaveLength(1);
    expect(current[0]?.textContent ?? current[0]?.getAttribute("aria-label")).toContain("Enforce the timeline");
  });

  it("says no step is set before the facilitator picks one", async () => {
    await renderBoard(sessionAs(EDITOR));
    expect(within(strip()).getByText("No step set")).toBeTruthy();
  });

  it("lets the owner set a step from the strip and announces it", async () => {
    const session = sessionAs(OWNER);
    await renderBoard(session);
    const button = within(strip()).getByRole("button", { name: "Step 2: Chaotic exploration" });
    expect(button.getAttribute("title")).toBe(WORKSHOP_STEPS[1].hint);
    fireEvent.click(button);
    expect(readWorkshop(session.doc).step).toBe("chaotic-exploration");
    expect(button.getAttribute("aria-current")).toBe("step");
    expect(liveText()).toContain("Chaotic exploration");
  });

  it("gives an editor no step buttons", async () => {
    await renderBoard(sessionAs(EDITOR));
    expect(within(strip()).queryAllByRole("button")).toHaveLength(0);
  });

  it("counts the timer down and announces when the time is up", async () => {
    vi.useFakeTimers({ toFake: ["setInterval", "clearInterval", "setTimeout", "clearTimeout", "Date"] });
    vi.setSystemTime(new Date("2026-12-28T10:00:00Z"));
    const session = sessionAs(EDITOR);
    startTimer(session.doc, 90);
    await renderBoard(session);
    expect(within(strip()).getByText("01:30 left")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(30_000);
    });
    expect(within(strip()).getByText("01:00 left")).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(61_000);
    });
    expect(within(strip()).getByText("Time is up")).toBeTruthy();
    expect(liveText()).toBe("Time is up");
  });

  it("shows whom the page follows and stops following", async () => {
    const session = sessionAs(EDITOR);
    setPersonName(session.doc, ALICE, "Alice");
    setNarrator(session.doc, ALICE);
    await renderBoard(session);
    expect(within(strip()).getByText("Following Alice")).toBeTruthy();
    fireEvent.click(within(strip()).getByRole("button", { name: "Stop following" }));
    expect(within(strip()).queryByText("Following Alice")).toBeNull();
    fireEvent.click(within(strip()).getByRole("button", { name: "Follow Alice" }));
    expect(within(strip()).getByText("Following Alice")).toBeTruthy();
  });
});

describe("the facilitator controls", () => {
  it("lets the owner set the step and move to the next one", async () => {
    const session = sessionAs(OWNER);
    await renderBoard(session);
    const section = openWorkshopPanel();
    fireEvent.click(within(section).getByRole("radio", { name: "Kick-off" }));
    expect(readWorkshop(session.doc).step).toBe("kick-off");
    fireEvent.click(within(section).getByRole("button", { name: "Next step" }));
    expect(readWorkshop(session.doc).step).toBe("chaotic-exploration");
    expect(liveText()).toContain("Chaotic exploration");
  });

  it("starts, extends, and stops a timer", async () => {
    const session = sessionAs(OWNER);
    await renderBoard(session);
    const section = openWorkshopPanel();
    const minutes = within(section).getByRole("spinbutton", { name: /minutes/i }) as HTMLInputElement;
    expect(minutes.value).toBe("10");
    fireEvent.change(minutes, { target: { value: "5" } });
    fireEvent.click(within(section).getByRole("button", { name: "Start timer" }));
    expect(readWorkshop(session.doc).timer?.seconds).toBe(300);
    fireEvent.click(within(section).getByRole("button", { name: "Add a minute" }));
    expect(readWorkshop(session.doc).timer?.seconds).toBe(360);
    fireEvent.click(within(section).getByRole("button", { name: "Stop timer" }));
    expect(readWorkshop(session.doc).timer).toBeNull();
  });

  it("toggles follow-me in the workshop root", async () => {
    const session = sessionAs(OWNER);
    await renderBoard(session);
    const section = openWorkshopPanel();
    const toggle = within(section).getByRole("button", { name: "Follow me" });
    expect(toggle.getAttribute("aria-pressed")).toBe("false");
    fireEvent.click(toggle);
    expect(session.doc.getMap(WORKSHOP_ROOT).get("narrator")).toBe(ALICE);
    expect(within(section).getByRole("button", { name: "Follow me" }).getAttribute("aria-pressed")).toBe("true");
    fireEvent.click(within(section).getByRole("button", { name: "Follow me" }));
    expect(readWorkshop(session.doc).narrator).toBeNull();
  });

  it("holds hotspots, and the editor then has no Add Hotspot button", async () => {
    const owner = sessionAs(OWNER);
    await renderBoard(owner);
    const section = openWorkshopPanel();
    fireEvent.click(within(section).getByRole("checkbox", { name: "Hold hotspots until the problems step" }));
    expect(readWorkshop(owner.doc).holdHotspots).toBe(true);
    expect(liveText()).not.toBe("");
    cleanup();
    const editor = sessionAs(EDITOR);
    editor.doc.getMap(WORKSHOP_ROOT).set("holdHotspots", true);
    await renderBoard(editor);
    expect(screen.queryByRole("button", { name: "Add Hotspot" })).toBeNull();
    const editorSection = openWorkshopPanel();
    expect(within(editorSection).getByText("The facilitator holds hotspots until the problems step.")).toBeTruthy();
    expect(within(editorSection).queryByRole("checkbox")).toBeNull();
    expect(within(editorSection).queryByRole("button", { name: "Next step" })).toBeNull();
  });
});
