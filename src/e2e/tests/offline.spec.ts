import { randomBytes } from "node:crypto";
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
  type WebSocketRoute,
} from "@playwright/test";
import { chooseRole, closeShare, openMenu, openStickies } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

const SYNC_SOCKET = "ws://127.0.0.1:1234/**";
const APP_ORIGIN = "http://127.0.0.1:5173";
/** REQ-001 AC-1 and REQ-002 AC-1: the server holds every offline edit within 10 s of the link returning. */
const CONVERGE_MS = 10_000;

function newCanvasId(): string {
  return `offline-${randomBytes(5).toString("hex")}`;
}

/**
 * Sits between the pages of one context and the sync server, so a test cuts the sync link only.
 * Keycloak and Vite stay reachable, so a page still reloads during the cut.
 * During the cut every new socket closes before it opens, as a refused connect does.
 */
class SyncLink {
  private cut = false;
  private readonly open = new Set<{ page: WebSocketRoute; server: WebSocketRoute }>();

  static async attach(context: BrowserContext): Promise<SyncLink> {
    const link = new SyncLink();
    await context.routeWebSocket(SYNC_SOCKET, (page) => link.route(page));
    return link;
  }

  private route(page: WebSocketRoute): void {
    if (this.cut) {
      void page.close({ code: 1011, reason: "link cut" });
      return;
    }
    const pair = { page, server: page.connectToServer() };
    this.open.add(pair);
    page.onClose(() => this.open.delete(pair));
  }

  async cutLink(): Promise<void> {
    this.cut = true;
    const pairs = [...this.open];
    this.open.clear();
    await Promise.all(
      pairs.flatMap(({ page, server }) => [
        server.close({ code: 1011, reason: "link cut" }),
        page.close({ code: 1011, reason: "link cut" }),
      ]),
    );
  }

  restore(): void {
    this.cut = false;
  }
}

function stickies(page: Page) {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

async function sortedLabels(page: Page): Promise<string[]> {
  return (await stickies(page).allTextContents()).sort();
}

async function addSticky(page: Page, text: string): Promise<void> {
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

async function openEditForm(page: Page, label: string, timeout?: number) {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await expect(form).toBeVisible({ timeout });
  return form;
}

async function editSticky(page: Page, label: string, edit: { text?: string; x?: number; y?: number }) {
  const form = await openEditForm(page, label);
  if (edit.text !== undefined) {
    await form.getByLabel("Text", { exact: true }).fill(edit.text);
  }
  if (edit.x !== undefined) {
    await form.getByLabel("X", { exact: true }).fill(String(edit.x));
  }
  if (edit.y !== undefined) {
    await form.getByLabel("Y", { exact: true }).fill(String(edit.y));
  }
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toBeHidden();
}

async function deleteSticky(page: Page, label: string): Promise<void> {
  await page.getByRole("button", { name: `Delete ${label}`, exact: true }).click();
}

async function share(owner: Page, email: string, role: "editor" | "viewer"): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  if ((await panel.getByLabel("Email").count()) === 0) {
    await panel.getByRole("button", { name: "Share" }).click();
  }
  await panel.getByLabel("Email").fill(email);
  await chooseRole(panel, role);
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
  // The share dialog is modal, so it closes before the spec goes back to the board.
  await closeShare(owner);
}

/** Records each link state the page shows, so a short Reconnecting state is not missed. */
async function recordStatus(page: Page): Promise<() => Promise<string[]>> {
  await page.evaluate(() => {
    const seen: string[] = [];
    const read = () => document.querySelector('[role="status"]')?.textContent ?? "";
    seen.push(read());
    new MutationObserver(() => {
      const text = read();
      if (text !== seen[seen.length - 1]) {
        seen.push(text);
      }
    }).observe(document.body, { subtree: true, childList: true, characterData: true });
    Object.assign(window, { __statusHistory: seen });
  });
  return () => page.evaluate(() => (window as unknown as { __statusHistory: string[] }).__statusHistory);
}

/** Lists the local canvas copies in the page's origin. */
async function localCopies(page: Page): Promise<string[]> {
  return page.evaluate(async () =>
    (await indexedDB.databases())
      .map((database) => database.name ?? "")
      .filter((name) => name.startsWith("es-canvas:")),
  );
}

/**
 * Reads the local copy of a canvas: the stored role and the number of stored document updates.
 * The page creates the database first and writes the role and the state after it, so a test
 * that cuts the link waits on this, not on the database alone.
 */
async function localCopyState(page: Page, canvasId: string): Promise<{ role: unknown; updates: number }> {
  return page.evaluate(async (id) => {
    const empty = { role: null, updates: 0 };
    const name = (await indexedDB.databases())
      .map((database) => database.name ?? "")
      .find((candidate) => candidate.startsWith("es-canvas:") && candidate.endsWith(`:${id}`));
    if (!name) return empty;
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open(name);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
    try {
      if (!db.objectStoreNames.contains("custom") || !db.objectStoreNames.contains("updates")) return empty;
      const tx = db.transaction(["custom", "updates"], "readonly");
      const read = <T>(request: IDBRequest<T>) =>
        new Promise<T>((resolve, reject) => {
          request.onsuccess = () => resolve(request.result);
          request.onerror = () => reject(request.error);
        });
      const [role, updates] = await Promise.all([
        read(tx.objectStore("custom").get("role")),
        read(tx.objectStore("updates").count()),
      ]);
      return { role: role ?? null, updates };
    } finally {
      db.close();
    }
  }, canvasId);
}

test.describe("0000006 sync resilience in the browser", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string) {
    const context = await browser.newContext();
    contexts.push(context);
    const link = await SyncLink.attach(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    // Connected shows once the socket opens. The access arrives with the server's answer after that.
    await expect(page.getByRole("button", { name: "Add sticky" }).or(page.getByText("View only"))).toBeVisible();
    return { page, link, context };
  }

  /** Opens alice's canvas and bob as an invited editor. Both pages show Connected. */
  async function aliceAndBob(browser: Browser) {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await share(alice.page, "bob@example.test", "editor");
    const bob = await open(browser, "bob", canvasId);
    return { canvasId, alice, bob };
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001 AC-1 and AC-3: two pages edit through a cut link and converge within 10 s", async ({
    browser,
  }) => {
    const { alice, bob } = await aliceAndBob(browser);
    const a = alice.page;
    const b = bob.page;
    for (const text of ["Seed one", "Seed two", "Seed three"]) {
      await addSticky(a, text);
    }
    await expect(stickies(b)).toHaveText([
      "Domain event: Seed one",
      "Domain event: Seed two",
      "Domain event: Seed three",
    ]);
    await expect(a.getByTestId("unsynced-count")).toHaveText("0 unsynced changes");

    const statusHistory = await recordStatus(a);
    await alice.link.cutLink();
    await expect(a.getByRole("status")).toHaveText("Offline");
    expect(await statusHistory()).toEqual(["Connected", "Reconnecting", "Offline"]);

    // Add sticky stays enabled, and the count shows each offline edit.
    await addSticky(a, "A first");
    await addSticky(a, "A second");
    await expect(a.getByRole("status")).toHaveText("Offline");
    await expect(a.getByTestId("unsynced-count")).toHaveText("2 unsynced changes");
    await editSticky(a, "Domain event: Seed one", { text: "Seed one by A" });
    await editSticky(a, "Domain event: Seed three", { x: 600, y: 400 });
    await deleteSticky(a, "Domain event: Seed two");
    await expect(a.getByTestId("unsynced-count")).toHaveText("5 unsynced changes");

    // Bob deletes the sticky alice edits, and edits the text of the sticky alice moves.
    await addSticky(b, "B first");
    await deleteSticky(b, "Domain event: Seed one");
    await editSticky(b, "Domain event: Seed three", { text: "Seed three by B" });
    await expect(b.getByRole("status")).toHaveText("Connected");

    alice.link.restore();
    const restoredAt = Date.now();
    const remaining = () => Math.max(0, CONVERGE_MS - (Date.now() - restoredAt));
    // A delete wins over a concurrent edit. A move and a text edit of one sticky merge.
    const expected = [
      "Domain event: A first",
      "Domain event: A second",
      "Domain event: B first",
      "Domain event: Seed three by B",
    ];
    for (const page of [a, b]) {
      await expect.poll(() => sortedLabels(page), { timeout: remaining() }).toEqual(expected);
      await expect(page.getByRole("status")).toHaveText("Connected", { timeout: remaining() });
    }
    await expect(a.getByTestId("unsynced-count")).toHaveText("0 unsynced changes", { timeout: remaining() });
    expect(Date.now() - restoredAt).toBeLessThanOrEqual(CONVERGE_MS);
    expect(await statusHistory()).toContain("Reconnecting");

    // An open edit form locks the sticky for the other person (ADR-0209). Each page closes its form,
    // and the next page tries again until the lock ends.
    for (const page of [a, b]) {
      await expect(async () => {
        await openEditForm(page, "Domain event: Seed three by B", 1000);
      }).toPass({ timeout: 10_000 });
      const form = page.getByRole("form", { name: "Edit sticky" });
      await expect(form.getByLabel("X", { exact: true })).toHaveValue("600");
      await expect(form.getByLabel("Y", { exact: true })).toHaveValue("400");
      await form.getByRole("button", { name: "Cancel" }).click();
      await expect(form).toHaveCount(0);
    }
  });

  test("REQ-001 AC-3: the browser offline and online events drive the link state", async ({ browser }) => {
    const alice = await open(browser, "alice", newCanvasId());
    const a = alice.page;
    await alice.context.setOffline(true);
    await expect(a.getByRole("status")).toHaveText("Offline");
    // Only Chromium closes open sockets on setOffline. Cut the link too, so edits stay local in every engine (ADR-0137).
    await alice.link.cutLink();
    await addSticky(a, "Written offline");
    await addSticky(a, "Written offline too");
    await expect(a.getByTestId("unsynced-count")).toHaveText("2 unsynced changes");
    alice.link.restore();
    await alice.context.setOffline(false);
    // The page reconnects on the online event, well before the 5 s backoff.
    await expect(a.getByRole("status")).toHaveText("Connected", { timeout: 3000 });
    await expect(a.getByTestId("unsynced-count")).toHaveText("0 unsynced changes", { timeout: 3000 });
  });

  test("REQ-002 AC-1: an unsynced sticky survives a reload while the link is cut", async ({ browser }) => {
    const { canvasId, alice, bob } = await aliceAndBob(browser);
    const a = alice.page;
    // The session stores an owner as editor. Cut the link only once the copy holds that role.
    await expect
      .poll(async () => {
        const state = await localCopyState(a, canvasId);
        return state.role === "editor" && state.updates > 0;
      })
      .toBe(true);
    await alice.link.cutLink();
    await expect(a.getByRole("status")).toHaveText("Offline");
    const saved = (await localCopyState(a, canvasId)).updates;
    await addSticky(a, "Kept locally");
    await expect(stickies(a)).toHaveText(["Domain event: Kept locally"]);
    // The local copy writes after the edit, so a reload waits until IndexedDB holds it.
    await expect.poll(async () => (await localCopyState(a, canvasId)).updates).toBeGreaterThan(saved);

    await a.reload();
    await expect(a.getByTestId("user-menu")).toContainText("alice");
    await openStickies(a);
    await expect(stickies(a)).toHaveText(["Domain event: Kept locally"]);
    await expect(a.getByRole("status")).not.toHaveText("Connected");
    // The last known role is owner or editor, so the page allows edits with no server.
    await expect(a.getByRole("button", { name: "Add sticky" })).toBeVisible();
    const copies = await localCopies(a);
    expect(copies.filter((name) => name.endsWith(`:${canvasId}`))).toHaveLength(1);
    await expect(stickies(bob.page)).toHaveCount(0);

    alice.link.restore();
    await expect(stickies(bob.page)).toHaveText(["Domain event: Kept locally"], { timeout: CONVERGE_MS });
    await expect(a.getByRole("status")).toHaveText("Connected", { timeout: CONVERGE_MS });
  });

  test("REQ-002 AC-2: a viewer's offline load shows the local copy read-only", async ({ browser }) => {
    const canvasId = newCanvasId();
    const alice = await open(browser, "alice", canvasId);
    await addSticky(alice.page, "Shared view");
    await share(alice.page, "carol@example.test", "viewer");
    const carol = await open(browser, "carol", canvasId);
    const c = carol.page;
    await expect(stickies(c)).toHaveText(["Domain event: Shared view"]);
    // Cut the link only once the copy holds the role and the sticky.
    await expect
      .poll(async () => {
        const state = await localCopyState(c, canvasId);
        return state.role === "viewer" && state.updates > 0;
      })
      .toBe(true);

    await carol.link.cutLink();
    await c.reload();
    await expect(c.getByTestId("user-menu")).toContainText("carol");
    await openStickies(c);
    await expect(stickies(c)).toHaveText(["Domain event: Shared view"]);
    await expect(c.getByRole("status")).not.toHaveText("Connected");
    await expect(c.getByText("View only")).toBeVisible();
    await expect(c.getByRole("button", { name: "Add sticky" })).toHaveCount(0);
  });

  test("REQ-002 AC-3: sign-out deletes every local canvas copy", async ({ browser }) => {
    const first = newCanvasId();
    const second = newCanvasId();
    const alice = await open(browser, "alice", first);
    const a = alice.page;
    await addSticky(a, "First canvas");
    await expect.poll(() => localCopies(a)).toHaveLength(1);
    await a.goto(`/c/${second}`);
    await expect(a.getByRole("status")).toHaveText("Connected");
    await openStickies(a);
    await addSticky(a, "Second canvas");
    await expect
      .poll(async () => (await localCopies(a)).map((name) => name.split(":").pop()).sort())
      .toEqual([first, second].sort());

    await (await openMenu(a)).getByRole("button", { name: "Sign out" }).click();
    await expect(a.locator("#username")).toBeVisible({ timeout: 30_000 });

    // IndexedDB is per origin, and the app origin now redirects to Keycloak, so a blank page reads it.
    await alice.context.route(`${APP_ORIGIN}/__offline-probe`, (route) =>
      route.fulfill({ contentType: "text/html", body: "<!doctype html><title>probe</title>" }),
    );
    const probe = await alice.context.newPage();
    await probe.goto(`${APP_ORIGIN}/__offline-probe`);
    expect(await localCopies(probe)).toEqual([]);
  });
});
