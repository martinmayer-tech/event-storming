import { act, cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { CanvasPage } from "../src/CanvasPage";
import { HistoryPanel, relativeTime } from "../src/HistoryPanel";
import { createHistoryApi, HistoryApiError, type HistoryApi, type HistoryEntry, type HistoryPage } from "../src/historyApi";
import type { CanvasSession, ConnectionStatus } from "../src/session";
import type { TutorialProgress } from "../src/tutorialProgress";

// jsdom has no WebGL, so the PixiJS scene is replaced with an empty stub.
vi.mock("../src/StickyScene", () => ({
  StickyScene: () => null,
  default: () => null,
}));

afterEach(cleanup);

const NOW = Date.parse("2026-12-10T06:00:00.000Z");
const AGENT = { kind: "agent" as const, id: "7d6f1c1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f", name: "Summariser" };
const ADA = { kind: "human" as const, id: "sub-ada", name: "ada" };

function entry(id: number, overrides: Partial<HistoryEntry> = {}): HistoryEntry {
  return {
    id: String(id),
    at: new Date(NOW - 2 * 60_000).toISOString(),
    actor: id % 2 === 0 ? AGENT : ADA,
    action: "add",
    stickyId: `s${id}`,
    stickyKind: "domain-event",
    excerpt: `Sticky ${id}`,
    ...overrides,
  };
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** A fake history route over `total` entries with ids 1 to `total`, newest first. */
function fakeRoute(total: number) {
  const requests: { url: URL; auth: string | null }[] = [];
  const doFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = new URL(String(input));
    requests.push({ url, auth: new Headers(init?.headers).get("Authorization") });
    const limit = Number(url.searchParams.get("limit") ?? "50");
    const before = url.searchParams.get("before");
    const top = before === null ? total : Number(before) - 1;
    const ids: number[] = [];
    for (let id = top; id >= 1 && ids.length < limit; id -= 1) ids.push(id);
    const last = ids[ids.length - 1];
    const page: HistoryPage = {
      entries: ids.map((id) => entry(id)),
      next: last !== undefined && last > 1 ? String(last) : null,
    };
    return jsonResponse(200, page);
  });
  const api = createHistoryApi("http://sync.test", "canvas-a", () => "token-a", doFetch);
  return { api, requests, doFetch };
}

function openPanel(): void {
  fireEvent.click(screen.getByRole("button", { name: "History" }));
}

function rows(): HTMLElement[] {
  return within(screen.getByRole("list", { name: "History entries" })).queryAllByRole("listitem");
}

describe("req-002-history-panel history client", () => {
  it("calls the history route with the bearer token, the limit, and the cursor", async () => {
    const { api, requests } = fakeRoute(3);

    const page = await api.listHistory({ limit: 50 });
    await api.listHistory({ before: "3", limit: 50 });

    expect(page.entries.map((item) => item.id)).toEqual(["3", "2", "1"]);
    expect(page.next).toBeNull();
    expect(requests[0]?.url.pathname).toBe("/api/v1/canvases/canvas-a/history");
    expect(requests[0]?.url.search).toBe("?limit=50");
    expect(requests[0]?.auth).toBe("Bearer token-a");
    expect(requests[1]?.url.search).toBe("?before=3&limit=50");
  });

  it("refuses a failed read and a page of a bad shape", async () => {
    const failing = createHistoryApi("http://sync.test", "c", () => "t", async () =>
      jsonResponse(403, { error: "forbidden" }),
    );
    await expect(failing.listHistory()).rejects.toEqual(new HistoryApiError(403, "forbidden"));
    const malformed = createHistoryApi("http://sync.test", "c", () => "t", async () =>
      jsonResponse(200, { entries: [{ id: "1" }], next: null }),
    );
    await expect(malformed.listHistory()).rejects.toBeInstanceOf(HistoryApiError);
  });
});

describe("req-002-history-panel panel", () => {
  it("AC-1: an empty canvas reads No changes yet with no Load older button", async () => {
    const { api, requests } = fakeRoute(0);
    render(<HistoryPanel api={api} now={() => NOW} />);

    const toggle = screen.getByRole("button", { name: "History" });
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    openPanel();
    expect(toggle.getAttribute("aria-expanded")).toBe("true");

    expect(await screen.findByText("No changes yet")).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Load older" })).toBeNull();
    expect(requests).toHaveLength(1);
    expect(requests[0]?.url.searchParams.get("limit")).toBe("50");
  });

  it("AC-2: pages of 50 then 100 then 120 rows, newest first, then hides Load older", async () => {
    const { api, requests } = fakeRoute(120);
    render(<HistoryPanel api={api} now={() => NOW} />);
    openPanel();

    await waitFor(() => expect(rows()).toHaveLength(50));
    fireEvent.click(screen.getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(rows()).toHaveLength(100));
    fireEvent.click(screen.getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(rows()).toHaveLength(120));

    expect(screen.queryByRole("button", { name: "Load older" })).toBeNull();
    const ids = rows().map((row) => row.dataset.entryId);
    expect(ids[0]).toBe("120");
    expect(ids[119]).toBe("1");
    expect(requests.map((request) => request.url.search)).toEqual([
      "?limit=50",
      "?before=71&limit=50",
      "?before=21&limit=50",
    ]);
  });

  it("AC-2: each row shows name, Agent badge, action word, excerpt, and a relative time with the ISO time", async () => {
    const at = new Date(NOW - 2 * 60_000).toISOString();
    const page: HistoryPage = {
      entries: [
        entry(3, { actor: AGENT, action: "delete", excerpt: "Order placed", at }),
        entry(2, { actor: ADA, action: "update", excerpt: "Payment taken", at }),
        entry(1, { actor: AGENT, action: "add", excerpt: "Order placed", at }),
      ],
      next: null,
    };
    const api = createHistoryApi("http://sync.test", "c", () => "t", async () => jsonResponse(200, page));
    render(<HistoryPanel api={api} now={() => NOW} />);
    openPanel();

    await waitFor(() => expect(rows()).toHaveLength(3));
    const [deleted, edited, added] = rows() as [HTMLElement, HTMLElement, HTMLElement];
    expect(within(deleted).getByText("Summariser")).toBeTruthy();
    expect(within(deleted).getByText("Agent")).toBeTruthy();
    expect(within(deleted).getByText("deleted")).toBeTruthy();
    expect(within(edited).getByText("ada")).toBeTruthy();
    expect(within(edited).queryByText("Agent")).toBeNull();
    expect(within(edited).getByText("edited")).toBeTruthy();
    expect(within(edited).getByText("Payment taken")).toBeTruthy();
    expect(within(added).getByText("added")).toBeTruthy();
    const time = within(added).getByText("2 min ago");
    expect(time.getAttribute("title")).toBe(at);
    expect(time.tagName).toBe("TIME");
    expect(time.getAttribute("dateTime")).toBe(at);
  });

  it("renders an excerpt as text, never as HTML", async () => {
    const excerpt = "<img src=x onerror=alert(1)>";
    const api = createHistoryApi("http://sync.test", "c", () => "t", async () =>
      jsonResponse(200, { entries: [entry(1, { excerpt })], next: null }),
    );
    render(<HistoryPanel api={api} now={() => NOW} />);
    openPanel();

    expect(await screen.findByText(excerpt)).toBeTruthy();
    expect(screen.getByRole("list", { name: "History entries" }).querySelector("img")).toBeNull();
  });

  it("AC-2: a pushed entry goes to the top and a merged entry replaces its row in place", async () => {
    const { api } = fakeRoute(3);
    const listeners = new Set<(item: HistoryEntry) => void>();
    const onHistory = (listener: (item: HistoryEntry) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    const emit = (item: HistoryEntry) => {
      for (const listener of listeners) listener(item);
    };
    render(<HistoryPanel api={api} onHistory={onHistory} now={() => NOW} />);
    openPanel();
    await waitFor(() => expect(rows()).toHaveLength(3));

    act(() => emit(entry(4, { excerpt: "Order shipped" })));
    expect(rows().map((row) => row.dataset.entryId)).toEqual(["4", "3", "2", "1"]);
    act(() => emit(entry(2, { action: "update", excerpt: "Sticky 2 merged" })));
    expect(rows().map((row) => row.dataset.entryId)).toEqual(["4", "3", "2", "1"]);
    expect(within(rows()[2] as HTMLElement).getByText("Sticky 2 merged")).toBeTruthy();
    expect(within(rows()[2] as HTMLElement).getByText("edited")).toBeTruthy();
  });

  it("a failed read shows History is unavailable", async () => {
    const api = createHistoryApi("http://sync.test", "c", () => "t", async () => jsonResponse(500, { error: "x" }));
    render(<HistoryPanel api={api} now={() => NOW} />);
    openPanel();

    expect(await screen.findByText("History is unavailable")).toBeTruthy();
    expect(screen.queryByText("No changes yet")).toBeNull();
  });

  it("closes again and keeps the toggle in the tab order", async () => {
    const { api } = fakeRoute(1);
    render(<HistoryPanel api={api} now={() => NOW} />);
    const toggle = screen.getByRole("button", { name: "History" });
    openPanel();
    await waitFor(() => expect(rows()).toHaveLength(1));

    expect(toggle.getAttribute("aria-controls")).toBe(screen.getByRole("region", { name: "History" }).id);
    openPanel();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(screen.queryByRole("region", { name: "History" })).toBeNull();
    expect(toggle.tabIndex).toBe(0);
  });

  it("words the relative time in seconds, minutes, hours, and days", () => {
    expect(relativeTime("2026-12-10T05:59:50.000Z", NOW)).toBe("just now");
    expect(relativeTime("2026-12-10T05:58:00.000Z", NOW)).toBe("2 min ago");
    expect(relativeTime("2026-12-10T03:00:00.000Z", NOW)).toBe("3 h ago");
    expect(relativeTime("2026-12-08T06:00:00.000Z", NOW)).toBe("2 d ago");
  });

  it("the canvas page offers the History button when it has a history client", async () => {
    const { api } = fakeRoute(2);
    const session: CanvasSession = {
      doc: new Y.Doc(),
      status: "connected",
      access: { state: "granted", readOnly: false },
      unsyncedChanges: 0,
      onStatus: () => () => {},
      onAccess: () => () => {},
      onUnsyncedChanges: () => () => {},
      destroy: () => {},
    };
    render(<CanvasPage canvasId="history-canvas" session={session} historyApi={api} />);
    openPanel();

    await waitFor(() => expect(rows()).toHaveLength(2));
  });

  it("0000011 REQ-003: opening focuses the heading and Escape returns focus to the toggle", async () => {
    const { api } = fakeRoute(1);
    render(<HistoryPanel api={api} now={() => NOW} />);
    const toggle = screen.getByRole("button", { name: "History" });
    openPanel();
    const heading = screen.getByRole("heading", { level: 2, name: "History" });
    expect(heading.tabIndex).toBe(-1);
    expect(document.activeElement).toBe(heading);
    await waitFor(() => expect(rows()).toHaveLength(1));
    const list = screen.getByRole("list", { name: "History entries" });
    list.focus();

    fireEvent.keyDown(list, { key: "Escape" });

    expect(screen.queryByRole("region", { name: "History" })).toBeNull();
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(toggle);
  });
});

describe("0000028 req-004-history-step: the open event", () => {
  it("AC-1 and AC-2: each opening calls onOpen, and closing does not", async () => {
    const { api } = fakeRoute(1);
    const onOpen = vi.fn();
    render(<HistoryPanel api={api} now={() => NOW} onOpen={onOpen} />);
    openPanel();
    expect(onOpen).toHaveBeenCalledTimes(1);
    await waitFor(() => expect(rows()).toHaveLength(1));
    openPanel();
    expect(onOpen).toHaveBeenCalledTimes(1);
    openPanel();
    expect(onOpen).toHaveBeenCalledTimes(2);
  });

  it("AC-1: opening History on the page completes the history step", async () => {
    const { api } = fakeRoute(1);
    const doc = new Y.Doc();
    const session: CanvasSession = {
      doc,
      status: "connected",
      access: { state: "granted", readOnly: false },
      unsyncedChanges: 0,
      onStatus: () => () => {},
      onAccess: () => () => {},
      onUnsyncedChanges: () => () => {},
      destroy: () => {},
    };
    let saved: TutorialProgress | null = { stepId: "history", start: { phase: "big-picture", stickies: [] }, events: [], heard: false };
    const progress = {
      load: () => saved,
      save: (next: TutorialProgress) => {
        saved = next;
      },
      clear: () => {
        saved = null;
      },
    };
    render(<CanvasPage canvasId="history-canvas" session={session} historyApi={api} tutorialProgress={progress} />);
    fireEvent.click(screen.getByRole("button", { name: "Tutorial" }));
    const tutorial = screen.getByRole("region", { name: "Tutorial" });
    expect(tutorial.textContent).toContain("Not done yet");
    openPanel();
    await waitFor(() => expect(tutorial.textContent).toContain("Step complete"));
  });
});

describe("0000044 REQ-001 Load older after a close during a load (ADR-0060)", () => {
  it("AC-1: Load older works after the panel closes during an older page load", async () => {
    const { api: route } = fakeRoute(120);
    let releaseOlder: (() => void) | undefined;
    const calls: Array<string | undefined> = [];
    const api: HistoryApi = {
      listHistory: (query) => {
        calls.push(query?.before);
        const answer = route.listHistory(query);
        // Only the first older page waits, so the test can close the panel while it loads.
        if (query?.before !== undefined && releaseOlder === undefined) {
          return new Promise<HistoryPage>((resolve) => {
            releaseOlder = () => void answer.then(resolve);
          });
        }
        return answer;
      },
    };
    render(<HistoryPanel api={api} now={() => NOW} />);
    openPanel();
    await waitFor(() => expect(rows()).toHaveLength(50));

    fireEvent.click(screen.getByRole("button", { name: "Load older" }));
    expect(screen.getByRole("button", { name: "Load older" }).hasAttribute("disabled")).toBe(true);
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    await act(async () => {
      releaseOlder?.();
    });
    openPanel();
    await waitFor(() => expect(rows()).toHaveLength(50));

    const loadOlder = screen.getByRole("button", { name: "Load older" });
    expect(loadOlder.hasAttribute("disabled")).toBe(false);
    fireEvent.click(loadOlder);
    await waitFor(() => expect(rows()).toHaveLength(100));
    const ids = rows().map((row) => row.dataset.entryId);
    expect(new Set(ids).size).toBe(100);
    expect(calls).toEqual([undefined, "71", undefined, "71"]);
  });
});

describe("0000054 REQ-002 history catch-up after a reconnect (ADR-0070)", () => {
  it("AC-1: an open panel lists the newest page and adds each missed entry above the known ones", async () => {
    const older = entry(1, { at: new Date(NOW - 5 * 60_000).toISOString() });
    const missed = entry(2, { at: new Date(NOW - 60_000).toISOString(), excerpt: "Sticky in the gap" });
    const pages: HistoryPage[] = [
      { entries: [older], next: null },
      { entries: [missed, older], next: null },
    ];
    const listHistory = vi.fn(async () => pages.shift() ?? { entries: [], next: null });
    const listeners = new Set<(status: ConnectionStatus) => void>();
    const onStatus = (listener: (status: ConnectionStatus) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    render(<HistoryPanel api={{ listHistory }} onStatus={onStatus} now={() => NOW} />);
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    await waitFor(() => expect(rows()).toHaveLength(1));

    act(() => {
      for (const listener of [...listeners]) listener("connected");
    });
    await waitFor(() => expect(rows()).toHaveLength(2));
    expect(listHistory).toHaveBeenLastCalledWith({ limit: 50 });
    expect(rows().map((row) => row.textContent)).toEqual([
      expect.stringContaining("Sticky in the gap"),
      expect.stringContaining("Sticky 1"),
    ]);
  });
});

describe("0000077 REQ-001 history catch-up upsert (ADR-0093)", () => {
  async function catchUpWith(pages: HistoryPage[]) {
    const listHistory = vi.fn(async () => pages.shift() ?? { entries: [], next: null });
    const listeners = new Set<(status: ConnectionStatus) => void>();
    const onStatus = (listener: (status: ConnectionStatus) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    render(<HistoryPanel api={{ listHistory }} onStatus={onStatus} now={() => NOW} />);
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    await waitFor(() => expect(rows().length).toBeGreaterThan(0));
    act(() => {
      for (const listener of [...listeners]) listener("connected");
    });
    await waitFor(() => expect(listHistory).toHaveBeenCalledTimes(2));
  }

  it("AC-1: a merged entry shows the server's current text after the catch-up", async () => {
    const before = entry(6, { action: "update", excerpt: "Order pl", at: new Date(NOW - 3 * 60_000).toISOString() });
    const after = entry(6, { action: "update", excerpt: "Order placed and paid", at: new Date(NOW - 60_000).toISOString() });
    await catchUpWith([
      { entries: [before], next: null },
      { entries: [after], next: null },
    ]);
    await waitFor(() => expect(rows()[0]?.textContent).toContain("Order placed and paid"));
    expect(rows()).toHaveLength(1);
    expect(rows()[0]?.textContent).not.toContain("Order pl…");
  });

  it("AC-2: rows follow id order, newest first, when a newer id holds an earlier time", async () => {
    const one = entry(1, { at: new Date(NOW - 5 * 60_000).toISOString() });
    const two = entry(2, { at: new Date(NOW - 60_000).toISOString() });
    const three = entry(3, { at: new Date(NOW - 4 * 60_000).toISOString() });
    await catchUpWith([
      { entries: [one], next: null },
      { entries: [three, two, one], next: null },
    ]);
    await waitFor(() => expect(rows()).toHaveLength(3));
    expect(rows().map((row) => row.dataset.entryId)).toEqual(["3", "2", "1"]);
  });
});

describe("0000079 REQ-001 history catch-up gap (ADR-0095)", () => {
  /** A history route whose entry count grows during an outage. Ids run 1 to `state.total`. */
  function growingRoute(state: { total: number }) {
    const calls: (string | undefined)[] = [];
    const listHistory = vi.fn(async ({ before, limit = 50 }: { before?: string; limit?: number }) => {
      calls.push(before);
      const top = before === undefined ? state.total : Number(before) - 1;
      const ids: number[] = [];
      for (let id = top; id >= 1 && ids.length < limit; id -= 1) ids.push(id);
      const last = ids[ids.length - 1];
      return { entries: ids.map((id) => entry(id)), next: last !== undefined && last > 1 ? String(last) : null };
    });
    return { api: { listHistory }, calls };
  }

  async function outage(shown: number, during: number) {
    const state = { total: shown };
    const { api, calls } = growingRoute(state);
    const listeners = new Set<(status: ConnectionStatus) => void>();
    const onStatus = (listener: (status: ConnectionStatus) => void) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    };
    render(<HistoryPanel api={api} onStatus={onStatus} now={() => NOW} />);
    openPanel();
    await waitFor(() => expect(rows()).toHaveLength(shown));
    state.total = shown + during;
    calls.length = 0;
    act(() => {
      for (const listener of [...listeners]) listener("connected");
    });
    return calls;
  }

  it("AC-1: after 60 entries in an outage, the panel shows all 63 with 2 requests", async () => {
    const calls = await outage(3, 60);
    await waitFor(() => expect(rows()).toHaveLength(63));
    expect(rows().map((row) => row.dataset.entryId)).toEqual(Array.from({ length: 63 }, (_, i) => String(63 - i)));
    expect(calls).toEqual([undefined, "14"]);
    expect(screen.queryByRole("button", { name: "Load older" })).toBeNull();
  });

  it("AC-2: after 250 entries in an outage, the panel shows the newest 200, and Load older reads the rest", async () => {
    const calls = await outage(3, 250);
    await waitFor(() => expect(rows()).toHaveLength(200));
    expect(calls).toEqual([undefined, "204", "154", "104"]);
    expect(rows()[0]?.dataset.entryId).toBe("253");
    expect(rows()[199]?.dataset.entryId).toBe("54");

    fireEvent.click(screen.getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(rows()).toHaveLength(250));
    expect(calls.at(-1)).toBe("54");
    fireEvent.click(screen.getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(rows()).toHaveLength(253));
    expect(new Set(rows().map((row) => row.dataset.entryId)).size).toBe(253);
  });

  it("AC-3: an empty panel reads one page after an outage and offers Load older", async () => {
    const calls = await outage(0, 60);
    await waitFor(() => expect(rows()).toHaveLength(50));
    expect(calls).toEqual([undefined]);
    fireEvent.click(screen.getByRole("button", { name: "Load older" }));
    await waitFor(() => expect(rows()).toHaveLength(60));
  });
});

// 0000131 REQ-001: a catch-up after a failed first load clears the alert (ADR-0146).
describe("0000131 REQ-001 history catch-up after a failed load (ADR-0146)", () => {
  it("AC-1: clears the alert and shows Load older once the catch-up returns rows", async () => {
    let calls = 0;
    const listHistory = vi.fn(async (): Promise<HistoryPage> => {
      calls += 1;
      if (calls === 1) throw new Error("offline");
      return { entries: [entry(3), entry(2)], next: "2" };
    });
    const listeners = new Set<(status: ConnectionStatus) => void>();
    render(
      <HistoryPanel
        api={{ listHistory } as unknown as HistoryApi}
        onStatus={(listener) => {
          listeners.add(listener);
          return () => listeners.delete(listener);
        }}
        now={() => NOW}
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "History" }));
    await screen.findByRole("alert");

    await act(async () => {
      for (const listener of listeners) listener("connected");
    });

    await waitFor(() => expect(screen.getAllByRole("listitem")).toHaveLength(2));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(screen.getByRole("button", { name: "Load older" })).toBeTruthy();
  });
});

describe("0000229 REQ-004 AC-1: history follows a rename (ADR-0234)", () => {
  it("shows the board's current name for an actor, and the stored name when the board has none", async () => {
    const { api } = fakeRoute(2);
    render(<HistoryPanel api={api} now={() => NOW} nameOf={(id) => (id === ADA.id ? "ada-lovelace" : null)} />);
    openPanel();
    await waitFor(() => expect(rows()).toHaveLength(2));
    const names = rows().map((row) => row.querySelector(".history-actor")?.textContent);
    expect(names).toEqual(["Summariser", "ada-lovelace"]);
  });
});
