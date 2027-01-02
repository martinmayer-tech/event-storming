// REGRESSION-CANDIDATE: covers shared kind, edit, move, and delete across two clients, tagged for human review
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
  type WebSocketRoute,
} from "@playwright/test";
import { HOME_OFFSET, pickFormat, chooseKind } from "../auth/board";
import { signIn } from "../auth/signIn";

/** The time a change in one client may take to show in the other (AC-1 to AC-3). */
const SYNC_TIMEOUT = 1000;

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return `e2e-${suffix}`;
}

/**
 * Holds the sync traffic of one client while closed, so its changes and the
 * other client's changes are made apart. Opening it sends the held messages.
 */
class SyncGate {
  private closed = false;
  private toServer: Array<string | Buffer> = [];
  private toPage: Array<string | Buffer> = [];
  private routes: Array<{ page: WebSocketRoute; server: WebSocketRoute }> = [];

  attach(page: WebSocketRoute): void {
    const server = page.connectToServer();
    this.routes.push({ page, server });
    page.onMessage((message) => {
      if (this.closed) this.toServer.push(message);
      else server.send(message);
    });
    server.onMessage((message) => {
      if (this.closed) this.toPage.push(message);
      else page.send(message);
    });
  }

  close(): void {
    this.closed = true;
  }

  open(): void {
    this.closed = false;
    const [route] = this.routes.slice(-1);
    for (const message of this.toServer.splice(0)) route?.server.send(message);
    for (const message of this.toPage.splice(0)) route?.page.send(message);
  }
}

type Facilitator = { context: BrowserContext; page: Page };

async function openCanvas(
  browser: Browser,
  canvasId: string,
  gate?: SyncGate,
): Promise<Facilitator> {
  const context = await browser.newContext();
  const page = await context.newPage();
  if (gate) {
    // Only the sync socket goes through the gate. The proximity service and LiveKit stay direct (ADR-0213).
    const syncPort = new URL(process.env.E2E_SYNC_HTTP ?? "http://127.0.0.1:1234").port;
    await page.routeWebSocket(
      (url) => url.port === syncPort,
      (route) => gate.attach(route),
    );
  }
  await signIn(page, "alice", `/c/${canvasId}`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  // Big Picture offers no Command or Policy, so each client moves to Software Design.
  await pickFormat(page, "Software Design");
  return { context, page };
}

/** The "Kind: text" label of each list item, without its buttons. */
function stickies(page: Page) {
  return page
    .getByRole("list", { name: "Stickies" })
    .getByRole("listitem")
    .locator(".sticky-label");
}

async function addSticky(page: Page, kind: string, text: string): Promise<void> {
  await chooseKind(page.getByLabel("Sticky kind"), kind);
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

type StickyEdit = { text?: string; kind?: string; x?: number; y?: number };

function editForm(page: Page) {
  return page.getByRole("form", { name: "Edit sticky" });
}

async function openEditForm(page: Page, label: string) {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = editForm(page);
  await expect(form).toBeVisible();
  return form;
}

async function editSticky(page: Page, label: string, edit: StickyEdit): Promise<void> {
  const form = await openEditForm(page, label);
  if (edit.text !== undefined) {
    await form.getByLabel("Text", { exact: true }).fill(edit.text);
  }
  if (edit.kind !== undefined) {
    await chooseKind(form.getByLabel("Kind", { exact: true }), edit.kind);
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

/** Opens the edit form, expects the position, and closes the form again. */
async function expectPosition(
  page: Page,
  label: string,
  position: { x: number; y: number },
): Promise<void> {
  const form = await openEditForm(page, label);
  try {
    await expect(form.getByLabel("X", { exact: true })).toHaveValue(String(position.x), {
      timeout: 0,
    });
    await expect(form.getByLabel("Y", { exact: true })).toHaveValue(String(position.y), {
      timeout: 0,
    });
  } finally {
    await form.getByRole("button", { name: "Cancel" }).click();
    await expect(form).toBeHidden();
  }
}

test.describe("req-004-shared-changes-e2e", () => {
  let canvasId: string;
  let opened: Facilitator[];

  test.beforeEach(() => {
    canvasId = randomCanvasId();
    opened = [];
  });

  test.afterEach(async () => {
    for (const { context } of opened) await context.close();
  });

  async function open(browser: Browser, gate?: SyncGate): Promise<Page> {
    const facilitator = await openCanvas(browser, canvasId, gate);
    opened.push(facilitator);
    return facilitator.page;
  }

  test("AC-1: a kind reaches the second client", async ({ browser }) => {
    const facilitatorA = await open(browser);
    const facilitatorB = await open(browser);

    await addSticky(facilitatorA, "Command", "Place order");

    await expect(stickies(facilitatorB)).toHaveText(["Command: Place order"], {
      timeout: SYNC_TIMEOUT,
    });
    await expect(stickies(facilitatorB).locator(".sticky-kind")).toHaveText(["Command:"]);
  });

  test("AC-2: an edit and a move reach the first client", async ({ browser }) => {
    const facilitatorA = await open(browser);
    const facilitatorB = await open(browser);
    await addSticky(facilitatorA, "Command", "Place order");
    await expect(stickies(facilitatorB)).toHaveText(["Command: Place order"]);

    await test.step("text, kind, and position in one save", async () => {
      await editSticky(facilitatorB, "Command: Place order", {
        text: "Submit order",
        kind: "Policy",
        x: 300,
        y: 200,
      });
      await expect(stickies(facilitatorA)).toHaveText(["Policy: Submit order"], {
        timeout: SYNC_TIMEOUT,
      });
      await expectPosition(facilitatorA, "Policy: Submit order", { x: 300, y: 200 });
    });

    await test.step("a move alone through the edit form X and Y", async () => {
      await editSticky(facilitatorB, "Policy: Submit order", { x: 520, y: 340 });
      await expect(async () => {
        await expectPosition(facilitatorA, "Policy: Submit order", { x: 520, y: 340 });
      }).toPass({ timeout: SYNC_TIMEOUT, intervals: [50] });
    });
  });

  test("AC-3: a delete reaches the other client", async ({ browser }) => {
    const facilitatorA = await open(browser);
    const facilitatorB = await open(browser);
    await addSticky(facilitatorA, "Command", "Submit order");
    await expect(stickies(facilitatorB)).toHaveText(["Command: Submit order"]);

    await deleteSticky(facilitatorB, "Command: Submit order");

    await expect(stickies(facilitatorB)).toHaveCount(0);
    await expect(stickies(facilitatorA)).toHaveCount(0, { timeout: SYNC_TIMEOUT });
  });

  test("a concurrent delete and edit converge to one list", async ({ browser }) => {
    const gate = new SyncGate();
    const facilitatorA = await open(browser, gate);
    const facilitatorB = await open(browser);
    await addSticky(facilitatorA, "Domain event", "Order placed");
    await addSticky(facilitatorA, "Command", "Place order");
    const both = ["Domain event: Order placed", "Command: Place order"];
    await expect(stickies(facilitatorB)).toHaveText(both);

    // A edits the sticky while B deletes it, and neither sees the other.
    gate.close();
    await editSticky(facilitatorA, "Command: Place order", { text: "Submit order" });
    await deleteSticky(facilitatorB, "Command: Place order");
    await expect(stickies(facilitatorA)).toHaveText([
      "Domain event: Order placed",
      "Command: Submit order",
    ]);
    await expect(stickies(facilitatorB)).toHaveText(["Domain event: Order placed"]);
    gate.open();

    // The delete wins over the edit of the deleted sticky in both clients.
    const converged = ["Domain event: Order placed"];
    await expect(stickies(facilitatorA)).toHaveText(converged, { timeout: SYNC_TIMEOUT });
    await expect(stickies(facilitatorB)).toHaveText(converged, { timeout: SYNC_TIMEOUT });
  });

  test("a drag on the canvas reaches the other client", async ({ browser }) => {
    const facilitatorA = await open(browser);
    const facilitatorB = await open(browser);
    await addSticky(facilitatorA, "Command", "Place order");
    await expect(stickies(facilitatorB)).toHaveText(["Command: Place order"]);

    // The list stays when PixiJS cannot start; the edit form covers the move then.
    const canvas = facilitatorA.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    const canvasBox = await canvas.boundingBox();
    if (!canvasBox) throw new Error("The canvas has no bounding box");
    // The board opens with the canvas origin clear of the rail and the top bar (ADR-0183).
    const box = { x: canvasBox.x + HOME_OFFSET.x, y: canvasBox.y + HOME_OFFSET.y };

    // The first sticky sits at (40, 40). Grab it at (60, 60) and drag by (100, 60).
    // A grab before the scene draws the sticky misses it, so the drag repeats.
    // Alt turns snapping off, so the sticky moves by the pointer's distance exactly (ADR-0245).
    await expect(async () => {
      await facilitatorA.keyboard.down("Alt");
      await facilitatorA.mouse.move(box.x + 60, box.y + 60);
      await facilitatorA.mouse.down();
      await facilitatorA.mouse.move(box.x + 160, box.y + 120, { steps: 5 });
      await facilitatorA.mouse.up();
      await facilitatorA.keyboard.up("Alt");
      await expectPosition(facilitatorA, "Command: Place order", { x: 140, y: 100 });
    }).toPass({ timeout: 5000 });

    await expect(async () => {
      await expectPosition(facilitatorB, "Command: Place order", { x: 140, y: 100 });
    }).toPass({ timeout: SYNC_TIMEOUT, intervals: [50] });
  });
});
