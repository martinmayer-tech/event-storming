import { randomBytes } from "node:crypto";
import { readFile } from "node:fs/promises";
import { listStickies } from "@event-storming/board-model";
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
  type WebSocket,
} from "@playwright/test";
import * as Y from "yjs";
import { formatRadio, stickiesToggle } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/** The keyboard nudges that REQ-002 AC-3 times. */
const NUDGES = 50;

/** The p95 limit of a nudge from the owner's key press to the viewer's browser. */
const NUDGE_P95_LIMIT_MS = 200;

/** The most Tab presses a walk to one control may take. */
const MAX_TABS = 80;

function newCanvasId(): string {
  return `keys-${randomBytes(5).toString("hex")}`;
}

function stickyLabels(page: Page): Locator {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

async function isFocused(target: Locator): Promise<boolean> {
  return target.evaluate((element) => element === document.activeElement).catch(() => false);
}

/** Tells whether the target comes before the focused element in page order. */
async function precedesFocus(target: Locator): Promise<boolean> {
  return target.evaluate((element) => {
    const focused = document.activeElement;
    if (!focused || focused === document.body || focused === element) return false;
    return Boolean(element.compareDocumentPosition(focused) & Node.DOCUMENT_POSITION_FOLLOWING);
  });
}

/**
 * Presses Tab until a later target holds focus, or Shift+Tab for an earlier one.
 * Headless Firefox never wraps Tab, so no search relies on a wrap (ADR-0138).
 */
async function tabTo(page: Page, target: Locator): Promise<void> {
  await expect(target).toBeVisible();
  const key = (await precedesFocus(target)) ? "Shift+Tab" : "Tab";
  for (let presses = 0; presses < MAX_TABS; presses += 1) {
    if (await isFocused(target)) {
      return;
    }
    await page.keyboard.press(key);
  }
  await expect(target).toBeFocused();
}

/** Opens the focused kind picker, arrows to the wanted kind, and chooses it with Enter. */
async function arrowToOption(page: Page, picker: Locator, value: string): Promise<void> {
  // The kind picker is a select-only combobox (ADR-0188). ArrowDown opens it, and Enter chooses.
  await expect(picker).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(picker).toHaveAttribute("aria-expanded", "true");
  const active = async () => (await picker.getAttribute("aria-activedescendant")) ?? "";
  for (let presses = 0; presses < 12 && !(await active()).endsWith(`-${value}`); presses += 1) {
    await page.keyboard.press("ArrowDown");
  }
  await page.keyboard.press("Enter");
  await expect(picker).toHaveAttribute("aria-expanded", "false");
  await expect(picker).toHaveAttribute("value", value);
}

/** Presses ArrowRight in the focused radio group until the target radio is checked. */
async function arrowToRadio(page: Page, target: Locator): Promise<void> {
  for (let presses = 0; presses < 10 && !(await target.isChecked()); presses += 1) {
    await page.keyboard.press("ArrowRight");
  }
  await expect(target).toBeChecked();
  await expect(target).toBeFocused();
}

/** Opens the Stickies side panel by keyboard, where the add form and the sticky list live (ADR-0183). */
async function openStickiesByKeyboard(page: Page): Promise<void> {
  const toggle = stickiesToggle(page);
  await tabTo(page, toggle);
  await page.keyboard.press("Enter");
  await expect(toggle).toHaveAttribute("aria-expanded", "true");
}

/** Opens the board's user menu by keyboard. Focus stays on its button. */
async function openMenuByKeyboard(page: Page): Promise<void> {
  const trigger = page.getByTestId("user-menu").getByRole("button", { name: /^Your menu/ });
  await tabTo(page, trigger);
  await page.keyboard.press("Enter");
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
}

/** The pixels of the Canvas view, which show pan and zoom. */
async function canvasPixels(page: Page): Promise<string> {
  // The canvas can sit at a fractional offset, so each shot starts from the same scroll position.
  await page.evaluate(() => window.scrollTo(0, 0));
  // The board chrome floats over the canvas (ADR-0183), so the shot takes only the open board between it.
  // The page policy blocks the style tag that the screenshot style option would add.
  // A focused icon button shows its tooltip (ADR-0185). The shot compares the board, so it hides the tooltip.
  const clip = await page.evaluate(() => {
    const tip = document.querySelector<HTMLElement>(".es-tooltip");
    if (tip) tip.hidden = true;
    const box = (selector: string) => document.querySelector(selector)?.getBoundingClientRect();
    const rail = box(".tool-rail");
    const top = box(".board-top-bar");
    const dock = box(".panel-dock");
    const panel = box(".side-panels > *");
    const left = (rail?.right ?? 0) + 8;
    const y = (top?.bottom ?? 0) + 8;
    const right = (panel?.left ?? window.innerWidth) - 8;
    const bottom = (dock?.top ?? window.innerHeight) - 8;
    return { x: left, y, width: right - left, height: bottom - y };
  });
  const shot = await page.screenshot({ clip });
  return shot.toString("base64");
}

/** Reads one unsigned LEB128 number, as lib0 encodes it. */
function readVarUint(bytes: Uint8Array, at: { pos: number }): number {
  let value = 0;
  let shift = 0;
  for (;;) {
    const byte = bytes[at.pos++];
    if (byte === undefined) throw new RangeError("Truncated message");
    value += (byte & 0x7f) * 2 ** shift;
    if (byte < 0x80) return value;
    shift += 7;
  }
}

/** The Hocuspocus message types that carry a Yjs sync message. */
const SYNC_TYPES = new Set([0, 4]);

/** The y-protocols sync steps that carry document content: step 2 and update. */
const CONTENT_STEPS = new Set([1, 2]);

/**
 * Mirrors the canvas document from the frames the viewer's browser receives.
 * Each frame names the document, then a message type, then a sync step and its update.
 */
function mirrorViewerSocket(page: Page): Y.Doc {
  const doc = new Y.Doc();
  page.on("websocket", (socket: WebSocket) => {
    socket.on("framereceived", ({ payload }) => {
      if (typeof payload === "string") return;
      const bytes = new Uint8Array(payload);
      const at = { pos: 0 };
      const nameLength = readVarUint(bytes, at);
      at.pos += nameLength;
      if (!SYNC_TYPES.has(readVarUint(bytes, at))) return;
      if (!CONTENT_STEPS.has(readVarUint(bytes, at))) return;
      const length = readVarUint(bytes, at);
      Y.applyUpdate(doc, bytes.subarray(at.pos, at.pos + length));
    });
  });
  return doc;
}

/** Resolves with the time the mirrored document first holds the sticky at the position. */
function whenAt(doc: Y.Doc, text: string, x: number, y: number): Promise<number> {
  const arrived = () =>
    listStickies(doc).some((sticky) => sticky.text === text && sticky.x === x && sticky.y === y);
  return new Promise((resolve, reject) => {
    if (arrived()) return resolve(performance.now());
    const timer = setTimeout(() => {
      doc.off("update", check);
      reject(new Error(`The viewer did not receive ${text} at (${x}, ${y})`));
    }, 5000);
    function check(): void {
      if (!arrived()) return;
      clearTimeout(timer);
      doc.off("update", check);
      resolve(performance.now());
    }
    doc.on("update", check);
  });
}

function p95(samples: number[]): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.ceil(sorted.length * 0.95) - 1] ?? Number.NaN;
}

test.describe("0000011 REQ-005 and REQ-002 keyboard access", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string, mirror = false) {
    const context = await browser.newContext({ acceptDownloads: true });
    contexts.push(context);
    const page = await context.newPage();
    const doc = mirror ? mirrorViewerSocket(page) : null;
    // Sign-in on the Keycloak page is out of scope, so it keeps the shared helper.
    await signIn(page, user, `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await openStickiesByKeyboard(page);
    return { page, doc };
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-005 AC-2: the spec source calls no pointer or fill method", async () => {
    const source = await readFile(new URL(import.meta.url), "utf8");
    // The patterns are built from parts, so this line does not match itself.
    const banned = ["cli" + "ck(", "fi" + "ll(", "page." + "mouse", ".che" + "ck(", "select" + "Option("];
    expect(banned.filter((pattern) => source.includes(pattern))).toEqual([]);
  });

  test("REQ-005 AC-2 and REQ-002 AC-3: an owner drives every canvas action by keyboard", async ({
    browser,
  }) => {
    test.setTimeout(180_000);
    const canvasId = newCanvasId();
    const { page: owner } = await open(browser, "alice", canvasId);
    const keys = owner.keyboard;

    await test.step("share invite and role: the owner invites a viewer", async () => {
      const sharing = owner.getByRole("region", { name: "Sharing" });
      await tabTo(owner, sharing.getByRole("button", { name: "Share" }));
      await keys.press("Enter");
      await expect(owner.getByRole("dialog").getByRole("heading", { name: /^Share “/ })).toBeFocused();
      const email = sharing.getByLabel("Email");
      await expect(email).toBeVisible();
      // The board name copy button and Close sit beside the heading. The board id copy button comes next,
      // so the email field comes fourth (ADR-0197).
      await keys.press("Tab");
      await expect(sharing.getByRole("button", { name: "Copy board name", exact: true })).toBeFocused();
      await keys.press("Tab");
      await expect(sharing.getByRole("button", { name: "Close", exact: true })).toBeFocused();
      await keys.press("Tab");
      await expect(sharing.getByRole("button", { name: "Copy board id", exact: true })).toBeFocused();
      await keys.press("Tab");
      await expect(email).toBeFocused();
      await keys.type("carol@example.test");
      await keys.press("Tab");
      await expect(sharing.getByRole("radio", { name: "Editor", exact: true })).toBeFocused();
      await arrowToRadio(owner, sharing.getByRole("radio", { name: "Viewer", exact: true }));
      await keys.press("Tab");
      await expect(sharing.getByRole("button", { name: "Invite", exact: true })).toBeFocused();
      await keys.press("Enter");
      const invites = sharing.getByRole("list", { name: "Pending invites" });
      await expect(invites).toContainText("carol@example.test");
      await expect(invites).toContainText("Viewer");
      await keys.press("Escape");
      await expect(sharing.getByRole("button", { name: "Share" })).toBeFocused();
    });

    const { page: viewer, doc: seen } = await open(browser, "carol", canvasId, true);
    await expect(viewer.getByText("View only")).toBeVisible();
    // Firefox gives focus to the newest window, so the owner window takes it back (ADR-0137).
    await owner.bringToFront();

    await test.step("set workshop format: Software Design", async () => {
      await tabTo(owner, formatRadio(owner, "Big Picture"));
      await arrowToRadio(owner, formatRadio(owner, "Software Design"));
      await expect(formatRadio(viewer, "Software Design")).toBeChecked();
    });

    // The server merges an add and an edit within 5 s into one history row. The edit follows the
    // add at once, and the Hotspot comes after the edit, so a slow runner keeps that window.
    await test.step("choose kind and add: a Command", async () => {
      const kind = owner.getByRole("combobox", { name: "Sticky kind" });
      await tabTo(owner, kind);
      await arrowToOption(owner, kind, "command");
      await keys.press("Tab");
      await expect(owner.getByLabel("Sticky text")).toBeFocused();
      await keys.type("Place order");
      await keys.press("Enter");
      await expect(stickyLabels(viewer)).toHaveText(["Command: Place order"]);
    });

    await test.step("edit text and note", async () => {
      const edit = owner.getByRole("button", { name: "Edit Command: Place order", exact: true });
      await tabTo(owner, edit);
      await keys.press("Enter");
      const form = owner.getByRole("form", { name: "Edit sticky" });
      await expect(form.getByLabel("Text")).toBeFocused();
      await keys.type(" now");
      await tabTo(owner, form.getByLabel("Technology note"));
      await keys.type("Runs on Kafka");
      await tabTo(owner, form.getByRole("button", { name: "Save" }));
      await keys.press("Enter");
      await expect(form).toHaveCount(0);
      await expect(
        owner.getByRole("button", { name: "Edit Command: Place order now", exact: true }),
      ).toBeFocused();
      await expect(stickyLabels(viewer).first()).toHaveText("Command: Place order now");
      await expect(viewer.getByText("Technology note: Runs on Kafka")).toBeVisible();
    });

    await test.step("choose kind and add: a Hotspot", async () => {
      const kind = owner.getByRole("combobox", { name: "Sticky kind" });
      await tabTo(owner, kind);
      await arrowToOption(owner, kind, "hotspot");
      await keys.press("Tab");
      await expect(owner.getByLabel("Sticky text")).toBeFocused();
      await keys.type("Slow payment");
      await keys.press("Enter");
      await expect(stickyLabels(viewer)).toHaveText(["Command: Place order now", "Hotspot: Slow payment"]);
    });

    await test.step("move: 50 nudges reach the viewer with p95 below 200 ms", async () => {
      await expect(viewer.getByRole("button", { name: /^Move / })).toHaveCount(0);
      const move = owner.getByRole("button", { name: "Move Command: Place order now", exact: true });
      await tabTo(owner, move);
      await keys.press("Enter");
      await expect(move).toHaveAttribute("aria-pressed", "true");
      let x = 40;
      let y = 40;
      const latencies: number[] = [];
      for (let nudge = 0; nudge < NUDGES; nudge += 1) {
        const right = nudge % 2 === 0;
        if (right) x += 10;
        else y += 10;
        const arrival = whenAt(seen!, "Place order now", x, y);
        const pressedAt = performance.now();
        await keys.press(right ? "ArrowRight" : "ArrowDown");
        latencies.push((await arrival) - pressedAt);
      }
      await expect(owner.locator("[aria-live=polite]").last()).toHaveText(
        `Command Place order now at x ${x}, y ${y}`,
      );
      await keys.press("Escape");
      await expect(move).toHaveAttribute("aria-pressed", "false");
      await expect(move).toBeFocused();
      const measured = p95(latencies);
      test.info().annotations.push({ type: "nudge p95 ms", description: measured.toFixed(1) });
      expect(measured).toBeLessThan(NUDGE_P95_LIMIT_MS);
      await expect(viewer.getByRole("button", { name: /^Move / })).toHaveCount(0);
    });

    await test.step("pan, zoom in, zoom out, and reset", async () => {
      const region = owner.getByRole("region", { name: "Canvas view" });
      const level = owner.getByLabel("Zoom level");
      await tabTo(owner, region);
      const start = await canvasPixels(owner);
      await keys.press("ArrowRight");
      await expect.poll(() => canvasPixels(owner)).not.toBe(start);
      await tabTo(owner, owner.getByRole("button", { name: "Zoom in" }));
      await keys.press("Enter");
      await expect(level).toHaveText("125%");
      await tabTo(owner, owner.getByRole("button", { name: "Zoom out" }));
      await keys.press("Space");
      await keys.press("Space");
      await expect(level).toHaveText("80%");
      await tabTo(owner, owner.getByRole("button", { name: "Reset view" }));
      await keys.press("Enter");
      await expect(level).toHaveText("100%");
      await expect.poll(() => canvasPixels(owner)).toBe(start);
    });

    await test.step("pain points go-to: the view centres on the hotspot", async () => {
      const before = await canvasPixels(owner);
      await tabTo(owner, owner.getByRole("button", { name: "Pain points" }));
      await keys.press("Enter");
      await expect(owner.getByRole("heading", { name: "Pain points" })).toBeFocused();
      await keys.press("Tab");
      await expect(owner.getByRole("button", { name: "Hotspot: Slow payment", exact: true })).toBeFocused();
      await keys.press("Enter");
      await expect.poll(() => canvasPixels(owner)).not.toBe(before);
      await keys.press("Escape");
      await expect(owner.getByRole("button", { name: "Pain points" })).toBeFocused();
    });

    await test.step("history: the panel lists the owner's changes", async () => {
      await tabTo(owner, owner.getByRole("button", { name: "History" }));
      await keys.press("Enter");
      await expect(owner.getByRole("heading", { name: "History" })).toBeFocused();
      const entries = owner.getByRole("list", { name: "History entries" });
      // The server merges updates within 5 s into one row, so the row shows the edited text.
      await expect(entries).toContainText("addedPlace order now");
      await expect(entries).toContainText("addedSlow payment");
      await keys.press("Escape");
      await expect(owner.getByRole("button", { name: "History" })).toBeFocused();
    });

    await test.step("export JSON holds the moved sticky, and Import JSON takes focus", async () => {
      await openMenuByKeyboard(owner);
      await tabTo(owner, owner.getByRole("button", { name: "Export JSON" }));
      const downloading = owner.waitForEvent("download");
      await keys.press("Enter");
      const exported = JSON.parse(await readFile(await (await downloading).path(), "utf8"));
      const moved = exported.stickies.find((s: { text: string }) => s.text === "Place order now");
      expect(moved).toMatchObject({ kind: "command", note: "Runs on Kafka", x: 290, y: 290 });
      // Export closes the menu, so the menu opens again to reach Import JSON.
      await openMenuByKeyboard(owner);
      await tabTo(owner, owner.getByRole("button", { name: "Import JSON" }));
      await expect(owner.getByRole("button", { name: "Import JSON" })).toBeFocused();
      await keys.press("Escape");
    });

    await test.step("delete: the viewer loses the hotspot", async () => {
      await tabTo(owner, owner.getByRole("button", { name: "Delete Hotspot: Slow payment", exact: true }));
      await keys.press("Enter");
      await expect(stickyLabels(viewer)).toHaveText(["Command: Place order now"]);
    });

    await test.step("sign out", async () => {
      await openMenuByKeyboard(owner);
      await tabTo(owner, owner.getByRole("button", { name: "Sign out" }));
      await keys.press("Enter");
      await expect(owner.locator("#username")).toBeVisible({ timeout: 30_000 });
    });
  });
});
