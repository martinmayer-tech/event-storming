import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CanvasPage } from "../src/CanvasPage";
import { PresenceList } from "../src/PresenceList";
import { fullNamesOf } from "../src/useFullNames";
import {
  connectCanvas,
  parseStatelessMessage,
  type CanvasSession,
  type PresenceActor,
  type ProviderConfig,
} from "../src/session";
import { openStickies } from "./boardHelpers";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

afterEach(cleanup);

const ADA: PresenceActor = { kind: "human", id: "sub-ada", name: "ada", lastSeenAt: "2026-12-10T05:00:00.000Z" };
const SUMMARISER: PresenceActor = {
  kind: "agent",
  id: "7d6f1c1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f",
  name: "Summariser",
  lastSeenAt: "2026-12-10T05:00:01.000Z",
};

function presenceList(): HTMLElement {
  return screen.getByRole("list", { name: "People on this canvas" });
}

/** Opens a session on a stub provider and returns the provider config the session built. */
function openSession(): { session: CanvasSession; config: ProviderConfig } {
  let captured: ProviderConfig | undefined;
  const session = connectCanvas("canvas-a", "ws://sync.test", async () => "token-a", {
    target: new EventTarget(),
    isOnline: () => true,
    createProvider(config) {
      captured = config;
      return {
        connect: vi.fn(),
        disconnect: vi.fn(),
        authenticate: vi.fn(async () => {}),
        setAwarenessField: vi.fn(),
        destroy: vi.fn(),
      };
    },
  });
  if (!captured) throw new Error("expected a provider config");
  return { session, config: captured };
}

function push(config: ProviderConfig, message: unknown): void {
  config.onStateless?.({ payload: typeof message === "string" ? message : JSON.stringify(message) });
}

describe("req-001-presence-list browser list", () => {
  it("AC-1: a lone person sees only their own name with no Agent badge", () => {
    render(<PresenceList actors={[ADA]} />);

    const items = within(presenceList()).getAllByRole("listitem");
    expect(items).toHaveLength(1);
    expect(items[0]?.textContent).toBe("ada");
    expect(within(presenceList()).queryByText("Agent")).toBeNull();
  });

  it("AC-2: an agent item carries a text Agent badge after the person", () => {
    render(<PresenceList actors={[ADA, SUMMARISER]} />);

    const items = within(presenceList()).getAllByRole("listitem");
    expect(items.map((item) => item.textContent)).toEqual(["ada", "SummariserAgent"]);
    expect(within(items[1] as HTMLElement).getByText("Agent")).toBeTruthy();
  });

  it("0000232 REQ-004: the tooltip adds the full name to the username when the page knows it (ADR-0239)", () => {
    const fullNames = new Map([["sub-ada", "Ada Lovelace"]]);
    render(<PresenceList actors={[ADA, { ...ADA, id: "sub-bo", name: "bo" }]} fullNameOf={(id) => fullNames.get(id)} />);

    const items = within(presenceList()).getAllByRole("listitem");
    expect(items.map((item) => item.getAttribute("title"))).toEqual(["ada (Ada Lovelace)", "bo"]);
    expect(items[0]?.textContent).toBe("ada");
  });

  it("0000232 REQ-004: the page knows the full names of its peers and its own", () => {
    const peers = [{ user: { id: "sub-bo", name: "bo", fullName: "Bo Diaz" } }, { user: { id: "sub-cy", name: "cy" } }];
    expect([...fullNamesOf(peers, { id: "sub-ada", fullName: "Ada Lovelace" })]).toEqual([
      ["sub-bo", "Bo Diaz"],
      ["sub-ada", "Ada Lovelace"],
    ]);
    expect(fullNamesOf([], null).size).toBe(0);
  });

  it("renders a name as text, never as HTML", () => {
    const name = "<img src=x onerror=alert(1)>";
    render(<PresenceList actors={[{ ...ADA, name }]} />);

    expect(within(presenceList()).getByText(name)).toBeTruthy();
    expect(presenceList().querySelector("img")).toBeNull();
  });

  it("parses a presence push and a history push", () => {
    expect(parseStatelessMessage(JSON.stringify({ type: "presence", actors: [ADA] }))).toEqual({
      type: "presence",
      actors: [ADA],
    });
    const entry = {
      id: "42",
      at: "2026-12-10T05:00:00.000Z",
      actor: { kind: "agent", id: SUMMARISER.id, name: "Summariser" },
      action: "add",
      stickyId: "s1",
      stickyKind: "domain-event",
      excerpt: "Order placed",
    };
    expect(parseStatelessMessage(JSON.stringify({ type: "history", entry }))).toEqual({ type: "history", entry });
  });

  it("security finding S-001: counts name and excerpt limits in code points, as the server does", () => {
    const wide = { ...ADA, name: "\u{1F600}".repeat(64) };
    expect(parseStatelessMessage(JSON.stringify({ type: "presence", actors: [wide] }))).toEqual({
      type: "presence",
      actors: [wide],
    });
    const entry = {
      id: "43",
      at: "2026-12-10T05:00:00.000Z",
      actor: { kind: "agent", id: SUMMARISER.id, name: "\u{1F916}".repeat(64) },
      action: "add",
      stickyId: "s1",
      stickyKind: "domain-event",
      excerpt: "\u{1F600}".repeat(80),
    };
    expect(parseStatelessMessage(JSON.stringify({ type: "history", entry }))).toEqual({ type: "history", entry });
    const tooLong = { ...entry, excerpt: "\u{1F600}".repeat(81) };
    expect(parseStatelessMessage(JSON.stringify({ type: "history", entry: tooLong }))).toBeNull();
  });

  it("ignores a push of an unknown type or a bad shape", () => {
    expect(parseStatelessMessage("not json")).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "cursor", x: 1 }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "presence", actors: "ada" }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "presence", actors: [{ ...ADA, kind: "robot" }] }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "presence", actors: [{ ...ADA, name: "" }] }))).toBeNull();
    expect(parseStatelessMessage(JSON.stringify({ type: "history", entry: { id: "x" } }))).toBeNull();
    expect(parseStatelessMessage("null")).toBeNull();
  });

  it("AC-2: the session passes each presence push to its listeners and keeps the last one", () => {
    const { session, config } = openSession();
    const seen: PresenceActor[][] = [];
    const stop = session.onPresence?.((actors) => seen.push(actors));

    push(config, { type: "presence", actors: [ADA, SUMMARISER] });
    push(config, { type: "cursor", x: 1 });
    push(config, "{broken");
    push(config, { type: "presence", actors: [ADA] });

    expect(seen).toEqual([[ADA, SUMMARISER], [ADA]]);
    expect(session.presence).toEqual([ADA]);
    stop?.();
    push(config, { type: "presence", actors: [] });
    expect(seen).toHaveLength(2);
    session.destroy();
  });

  it("CI perf gate: a history push with no listener skips parsing, so a bulk import costs the page little", () => {
    const { session, config } = openSession();
    const parse = vi.spyOn(JSON, "parse");
    const entry = {
      id: "7",
      at: "2026-12-10T05:00:00.000Z",
      actor: { kind: "agent", id: SUMMARISER.id, name: "Summariser" },
      action: "add",
      stickyId: "s1",
      stickyKind: "domain-event",
      excerpt: "Order placed",
    };
    push(config, { type: "history", entry });
    expect(parse).not.toHaveBeenCalled();
    const seen: unknown[] = [];
    const stop = session.onHistory?.((item) => seen.push(item));
    push(config, { type: "history", entry });
    expect(seen).toEqual([entry]);
    stop?.();
    parse.mockRestore();
    session.destroy();
  });

  it("AC-2: the canvas toolbar shows actors as they join and leave", () => {
    const { session, config } = openSession();
    render(<CanvasPage canvasId="presence-canvas" session={session} />);
    openStickies();

    expect(within(presenceList()).queryAllByRole("listitem")).toHaveLength(0);
    act(() => push(config, { type: "presence", actors: [ADA, SUMMARISER] }));
    expect(within(presenceList()).getAllByRole("listitem").map((item) => item.textContent)).toEqual([
      "ada",
      "SummariserAgent",
    ]);
    act(() => push(config, { type: "presence", actors: [ADA] }));
    expect(within(presenceList()).getAllByRole("listitem").map((item) => item.textContent)).toEqual(["ada"]);
    // The existing lists keep their own names beside the presence list.
    expect(screen.getByRole("list", { name: "Stickies" })).toBeTruthy();
    session.destroy();
  });
});
