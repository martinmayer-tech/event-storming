// 0000176 bundle 3 (ADR-0193): the shared page hooks that the tutorial, template, and glossary rows build on.
import { STICKY_KINDS, addSticky, getSticky } from "@event-storming/board-model";
import { cleanup, fireEvent, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { KIND_GUIDES } from "../src/kindGuide";
import { badgeKey } from "../src/stickyBadges";
import { STICKY_STYLES } from "../src/stickyStyles";
import { createSession, renderBoard } from "./sceneKit";

const pixi = vi.hoisted(() => ({ fake: null as null | ReturnType<typeof import("./pixiFake").createPixiFake> }));
vi.mock("pixi.js", async () => {
  const { createPixiFake } = await import("./pixiFake");
  pixi.fake = createPixiFake();
  return pixi.fake.module;
});

beforeEach(() => {
  pixi.fake?.apps.splice(0);
});

afterEach(() => {
  cleanup();
});

describe("the glossary kind on the page", () => {
  it("has a style of its own, with a fill no other kind uses", () => {
    const style = STICKY_STYLES.glossary;
    expect(style.name).toBe("Glossary");
    expect(style.bare).toBeUndefined();
    const others = STICKY_KINDS.filter((kind) => kind !== "glossary").map((kind) => STICKY_STYLES[kind].fill.toLowerCase());
    expect(others).not.toContain(style.fill.toLowerCase());
  });

  it("has a kind guide that says where a definition goes", () => {
    expect(KIND_GUIDES.glossary).toMatch(/^Glossary: /);
    expect(KIND_GUIDES.glossary).toMatch(/below the flow/);
  });
});

describe("the rephrase flag in the badge key", () => {
  it("gives a flagged sticky a key, and the key changes with the flag", () => {
    const session = createSession();
    const sticky = addSticky(session.doc, { text: "Payment phase", x: 0, y: 0 });
    expect(badgeKey(sticky, undefined, false)).toBe("");
    const flagged = addSticky(session.doc, { text: "Payment phase", x: 0, y: 0, rephrase: true });
    const key = badgeKey(getSticky(session.doc, flagged.id)!, undefined, false);
    expect(key).not.toBe("");
    expect(key).toContain("f");
  });
});

describe("the wrap-up section", () => {
  it("the Workshop panel holds a Wrap-up check section", async () => {
    await renderBoard(createSession());
    const dock = screen.getByRole("navigation", { name: "Panels" });
    fireEvent.click(within(dock).getByRole("button", { name: "Workshop" }));
    expect(screen.getByRole("heading", { name: "Wrap-up check" })).toBeTruthy();
  });
});
