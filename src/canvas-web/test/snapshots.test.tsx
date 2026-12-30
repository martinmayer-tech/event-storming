// 0000198 REQ-004: board snapshots in the History panel, opened read-only and compared (ADR-0210).
import { addSticky, deleteSticky, setCanvasName, snapshotState, updateSticky } from "@event-storming/board-model";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";
import { SnapshotSection, compareRows, snapshotError, snapshotLine } from "../src/Snapshots";
import { SnapshotApiError, createSnapshotApi, isSnapshot, type Snapshot, type SnapshotApi } from "../src/snapshotApi";
import { parseStatelessMessage } from "../src/session";

afterEach(cleanup);

const EARLIER = "6a1f0c3e-1d2b-4c5d-8e9f-0a1b2c3d4e51";
const LATER = "6a1f0c3e-1d2b-4c5d-8e9f-0a1b2c3d4e52";

function snapshot(id: string, name: string, extra: Partial<Snapshot> = {}): Snapshot {
  return {
    id,
    name,
    step: null,
    format: "big-picture",
    automatic: false,
    createdAt: "2026-12-30T10:00:00.000Z",
    createdBy: { kind: "human", name: "Olive" },
    stickies: 2,
    bytes: 400,
    canDelete: true,
    ...extra,
  };
}

/** Two boards: the later one moves one sticky, rewords another, removes a third, and adds a fourth. */
function boards(): Map<string, Uint8Array> {
  const doc = new Y.Doc();
  setCanvasName(doc, "Checkout");
  const placed = addSticky(doc, { text: "Order placed", x: 0, y: 0 });
  const paid = addSticky(doc, { text: "Payment taken", x: 300, y: 0 });
  const emptied = addSticky(doc, { text: "Basket emptied", x: 600, y: 0 });
  const before = snapshotState(doc);
  updateSticky(doc, placed.id, { x: 120 });
  updateSticky(doc, paid.id, { text: "Payment captured" });
  deleteSticky(doc, emptied.id);
  addSticky(doc, { text: "Receipt sent", x: 900, y: 0 });
  return new Map([
    [EARLIER, before],
    [LATER, snapshotState(doc)],
  ]);
}

function fakeApi(list: Snapshot[], states = boards()): SnapshotApi & { removed: string[] } {
  const removed: string[] = [];
  return {
    removed,
    list: vi.fn(async () => list),
    save: vi.fn(async (name?: string) => snapshot(LATER.replace(/2$/, "9"), name ?? "Snapshot")),
    remove: vi.fn(async (id: string) => {
      removed.push(id);
    }),
    state: vi.fn(async (id: string) => {
      const state = states.get(id);
      if (!state) throw new SnapshotApiError(404, "snapshot-not-found");
      return state;
    }),
  };
}

describe("0000198 REQ-004: the snapshot client", () => {
  it("lists, saves, deletes, and reads the state with the bearer token", async () => {
    const calls: { url: string; method: string; auth: string | null; body: unknown }[] = [];
    const doFetch = vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const headers = new Headers(init?.headers);
      calls.push({ url: String(input), method: init?.method ?? "GET", auth: headers.get("Authorization"), body: init?.body });
      const method = init?.method ?? "GET";
      if (method === "GET" && String(input).endsWith("/state")) return new Response(new Uint8Array([1, 2, 3]));
      if (method === "GET") return Response.json({ snapshots: [snapshot(EARLIER, "One")] });
      if (method === "POST") return Response.json(snapshot(LATER, "Two"), { status: 201 });
      return new Response(null, { status: 204 });
    });
    const api = createSnapshotApi("https://sync.test", "board-1", async () => "tok", doFetch);
    expect((await api.list()).map((entry) => entry.name)).toEqual(["One"]);
    expect((await api.save("Two")).id).toBe(LATER);
    await api.remove(EARLIER);
    expect([...(await api.state(EARLIER))]).toEqual([1, 2, 3]);
    expect(calls.map((call) => `${call.method} ${call.url}`)).toEqual([
      "GET https://sync.test/api/v1/canvases/board-1/snapshots",
      "POST https://sync.test/api/v1/canvases/board-1/snapshots",
      `DELETE https://sync.test/api/v1/canvases/board-1/snapshots/${EARLIER}`,
      `GET https://sync.test/api/v1/canvases/board-1/snapshots/${EARLIER}/state`,
    ]);
    expect(calls.every((call) => call.auth === "Bearer tok")).toBe(true);
    expect(calls[1]?.body).toBe(JSON.stringify({ name: "Two" }));
  });

  it("refuses a bad shape and an id that is no UUID, and keeps the error code", async () => {
    const bad = createSnapshotApi("", "b", async () => "t", async () => Response.json({ snapshots: [{ id: "x" }] }));
    await expect(bad.list()).rejects.toMatchObject({ status: 0, code: "bad-shape" });
    await expect(bad.remove("../image")).rejects.toMatchObject({ code: "bad-id" });
    const full = createSnapshotApi("", "b", async () => "t", async () => Response.json({ error: "snapshot-limit" }, { status: 409 }));
    await expect(full.save()).rejects.toMatchObject({ status: 409, code: "snapshot-limit" });
    expect(snapshotError(new SnapshotApiError(409, "snapshot-limit"), "save")).toMatch(/50 snapshots/);
    expect(snapshotError(new SnapshotApiError(403), "delete")).toBe("You can't delete this snapshot.");
  });

  it("reads a snapshot push with no delete right and drops a bad one", () => {
    const push: Partial<Snapshot> = snapshot(LATER, "End of chaotic exploration", { automatic: true });
    delete push.canDelete;
    expect(isSnapshot(push, true)).toBe(true);
    expect(parseStatelessMessage(JSON.stringify({ type: "snapshot", snapshot: push }))).toMatchObject({
      type: "snapshot",
      snapshot: { id: LATER, automatic: true },
    });
    expect(parseStatelessMessage(JSON.stringify({ type: "snapshot", snapshot: { ...push, name: "" } }))).toBeNull();
  });
});

describe("0000198 REQ-004 AC-1: the Snapshots section", () => {
  const list = [
    snapshot(LATER, "After the timeline", { createdAt: "2026-12-30T11:00:00.000Z" }),
    snapshot(EARLIER, "End of chaotic exploration", { automatic: true, step: "chaotic-exploration", canDelete: false }),
  ];

  it("an editor saves a named snapshot, and the list shows it first with a status message", async () => {
    const api = fakeApi(list);
    const announce = vi.fn();
    render(<SnapshotSection api={api} canvasId="board-1" canSave announce={announce} />);
    await screen.findByRole("list", { name: "Snapshots" });
    fireEvent.change(screen.getByLabelText("Snapshot name"), { target: { value: "  Before lunch " } });
    fireEvent.click(screen.getByRole("button", { name: "Save snapshot" }));
    await waitFor(() => expect(api.save).toHaveBeenCalledWith("Before lunch"));
    const rows = within(screen.getByRole("list", { name: "Snapshots" })).getAllByRole("listitem");
    expect(rows[0]?.textContent).toContain("Before lunch");
    expect(announce).toHaveBeenCalledWith("Saved snapshot Before lunch");
  });

  it("a name past 80 characters is refused before any request", async () => {
    const api = fakeApi(list);
    render(<SnapshotSection api={api} canvasId="board-1" canSave />);
    fireEvent.change(screen.getByLabelText("Snapshot name"), { target: { value: "x".repeat(90) } });
    expect((screen.getByRole("button", { name: "Save snapshot" })) as HTMLButtonElement).toHaveProperty("disabled", true);
    expect(screen.getByLabelText("Snapshot name").getAttribute("aria-invalid")).toBe("true");
  });

  it("a viewer gets no save form, and Delete shows only where the person may delete", async () => {
    const api = fakeApi(list);
    render(<SnapshotSection api={api} canvasId="board-1" canSave={false} />);
    await screen.findByRole("list", { name: "Snapshots" });
    expect(screen.queryByLabelText("Snapshot name")).toBeNull();
    expect(screen.getByRole("button", { name: "Delete snapshot After the timeline" })).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Delete snapshot End of chaotic exploration" })).toBeNull();
    expect(screen.getByText(/Saved at a step change, .*Chaotic exploration, 2 stickies/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Delete snapshot After the timeline" }));
    await waitFor(() => expect(api.removed).toEqual([LATER]));
    expect(screen.queryByText("After the timeline")).toBeNull();
  });

  it("a step change push reads the list again", async () => {
    const api = fakeApi(list);
    let push: ((entry: Snapshot) => void) | undefined;
    const onSnapshot = (listener: (entry: Snapshot) => void) => {
      push = listener;
      return () => undefined;
    };
    render(<SnapshotSection api={api} canvasId="board-1" canSave onSnapshot={onSnapshot} />);
    await screen.findByRole("list", { name: "Snapshots" });
    push?.(list[0] as Snapshot);
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  });
});

describe("0000198 REQ-004 AC-2 and AC-4: a snapshot opens read-only", () => {
  it("shows the shared renderer's picture, zooms, offers the exports, and closes with Escape", async () => {
    const api = fakeApi([snapshot(EARLIER, "End of chaotic exploration")]);
    render(<SnapshotSection api={api} canvasId="board-1" canSave />);
    const open = await screen.findByRole("button", { name: "Open snapshot End of chaotic exploration" });
    open.focus();
    fireEvent.click(open);
    const dialog = await screen.findByRole("dialog", { name: "Snapshot: End of chaotic exploration" });
    const picture = await within(dialog).findByRole("img", { name: /snapshot End of chaotic exploration/ });
    const svg = decodeURIComponent((picture.getAttribute("src") ?? "").replace(/^data:image\/svg\+xml;charset=utf-8,/, ""));
    expect(svg).toContain("Basket emptied");
    expect(svg).not.toContain("Receipt sent");
    expect(within(dialog).getByText(/3 stickies/)).toBeTruthy();
    expect(within(dialog).queryByRole("textbox")).toBeNull();
    fireEvent.click(within(dialog).getByRole("button", { name: "Zoom in" }));
    expect(within(dialog).getByText("150%")).toBeTruthy();
    for (const name of ["Export image", "Export PDF", "Export report", "Export canvas file"]) {
      expect((within(dialog).getByRole("button", { name })) as HTMLButtonElement).toHaveProperty("disabled", false);
    }
    fireEvent.click(within(dialog).getByRole("button", { name: "Export image" }));
    expect(await screen.findByRole("dialog", { name: "Export image" })).toBeTruthy();
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Export image" }), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog", { name: "Export image" })).toBeNull());
    fireEvent.keyDown(screen.getByRole("dialog", { name: /^Snapshot:/ }), { key: "Escape" });
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Open snapshot End of chaotic exploration" }));
  });

  it("a deleted snapshot says it is gone", async () => {
    const api = fakeApi([snapshot("6a1f0c3e-1d2b-4c5d-8e9f-0a1b2c3d4e5f", "Gone")]);
    render(<SnapshotSection api={api} canvasId="board-1" canSave />);
    fireEvent.click(await screen.findByRole("button", { name: "Open snapshot Gone" }));
    expect((await screen.findByRole("alert")).textContent).toContain("That snapshot is gone.");
  });
});

describe("0000198 REQ-004 AC-3: two snapshots compare", () => {
  it("lists the added, removed, moved, and changed stickies under headings, with a marked picture", async () => {
    const api = fakeApi([
      snapshot(LATER, "After the timeline", { createdAt: "2026-12-30T11:00:00.000Z" }),
      snapshot(EARLIER, "End of chaotic exploration"),
    ]);
    render(<SnapshotSection api={api} canvasId="board-1" canSave />);
    await screen.findByRole("list", { name: "Snapshots" });
    expect(screen.getByLabelText("From")).toHaveProperty("value", EARLIER);
    expect(screen.getByLabelText("To")).toHaveProperty("value", LATER);
    fireEvent.click(screen.getByRole("button", { name: "Compare" }));
    const dialog = await screen.findByRole("dialog", { name: "Compare snapshots" });
    await within(dialog).findByRole("heading", { name: "Added (1)" });
    expect(within(dialog).getByRole("list", { name: "Added (1)" })?.textContent).toContain("Domain event: Receipt sent");
    expect(within(dialog).getByRole("list", { name: "Removed (1)" })?.textContent).toContain("Basket emptied");
    expect(within(dialog).getByRole("list", { name: "Moved (1)" })?.textContent).toContain("Order placed, from 0, 0 to 120, 0");
    expect(within(dialog).getByRole("list", { name: "Changed (1)" })?.textContent).toContain("text from “Payment taken” to “Payment captured”");
    expect(within(dialog).getByText(/1 added, 1 removed, 1 moved, 1 changed\. 0 stayed the same\./)).toBeTruthy();
    const picture = within(dialog).getByRole("img", { name: /with a mark on each change/ });
    expect(decodeURIComponent(picture.getAttribute("src") ?? "")).toContain('class="compare-marks"');
  });

  it("0000216: the first paint of the list already shows the two newest snapshots, oldest first", async () => {
    const api = fakeApi([snapshot(LATER, "B", { createdAt: "2026-12-30T11:00:00.000Z" }), snapshot(EARLIER, "A")]);
    // The observer reads the choices as the list first reaches the page, before any effect runs.
    const firstPaint: string[] = [];
    const observer = new MutationObserver(() => {
      const choice = document.querySelector<HTMLSelectElement>(".snapshot-compare select");
      if (choice && firstPaint.length === 0) firstPaint.push(choice.value);
    });
    observer.observe(document.body, { childList: true, subtree: true });
    render(<SnapshotSection api={api} canvasId="board-1" canSave />);
    await screen.findByRole("list", { name: "Snapshots" });
    await waitFor(() => expect(firstPaint).toHaveLength(1));
    observer.disconnect();
    expect(firstPaint).toEqual([EARLIER]);
  });

  it("the same snapshot twice disables Compare", async () => {
    const api = fakeApi([snapshot(LATER, "B"), snapshot(EARLIER, "A")]);
    render(<SnapshotSection api={api} canvasId="board-1" canSave />);
    await screen.findByRole("list", { name: "Snapshots" });
    fireEvent.change(screen.getByLabelText("From"), { target: { value: LATER } });
    expect((screen.getByRole("button", { name: "Compare" })) as HTMLButtonElement).toHaveProperty("disabled", true);
    expect(screen.getByText("Choose two different snapshots.")).toBeTruthy();
  });

  it("writes each kind of change as words", () => {
    const diff = {
      added: [],
      removed: [{ id: "a", kind: "hotspot" as const, text: "" }],
      moved: [],
      changed: [
        { id: "b", kind: "domain-event" as const, text: "Paid", fields: ["pivotal" as const], before: { pivotal: false }, after: { pivotal: true } },
      ],
      unchanged: 0,
    };
    expect(compareRows(diff, "removed")).toEqual(["Hotspot with no text"]);
    expect(compareRows(diff, "changed")).toEqual(["Domain event: Paid, pivotal from off to on"]);
    expect(snapshotLine(snapshot(EARLIER, "x", { stickies: 1 }))).toMatch(/^Saved by Olive, .*, 1 sticky$/);
  });
});
