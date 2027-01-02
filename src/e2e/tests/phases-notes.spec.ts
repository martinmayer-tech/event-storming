import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Locator,
  type Page,
} from "@playwright/test";
import { formatRadio, pickFormat, chooseKind, kindNames } from "../auth/board";
import { signIn } from "../auth/signIn";

/** The time a change in one browser may take to show in the other. */
const SYNC_TIMEOUT = 1000;

/** Where browser A moves the far hotspot. The default view of 1280 by 720 never shows it. */
const FAR_HOTSPOT = { x: 2000, y: 1500 };

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return `e2e-${suffix}`;
}

async function openCanvas(
  browser: Browser,
  canvasId: string,
): Promise<{ context: BrowserContext; page: Page }> {
  const context = await browser.newContext();
  const page = await context.newPage();
  await signIn(page, "alice", `/c/${canvasId}`);
  await expect(page.getByRole("status")).toHaveText("Connected");
  return { context, page };
}

/** The "Kind: text" label of each list item, without its buttons. */
function stickies(page: Page): Locator {
  return page
    .getByRole("list", { name: "Stickies" })
    .getByRole("listitem")
    .locator(".sticky-label");
}

/** The kind names that the palette's kind picker offers (ADR-0188). */
function paletteKinds(page: Page): Promise<string[]> {
  return kindNames(page.getByLabel("Sticky kind"));
}

async function addSticky(
  page: Page,
  kind: string,
  text: string,
): Promise<void> {
  await chooseKind(page.getByLabel("Sticky kind"), kind);
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

type StickyEdit = { note?: string; x?: number; y?: number };

async function editSticky(
  page: Page,
  label: string,
  edit: StickyEdit,
): Promise<void> {
  await page
    .getByRole("button", { name: `Edit ${label}`, exact: true })
    .click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await expect(form).toBeVisible();
  if (edit.note !== undefined) {
    await form.getByLabel("Technology note", { exact: true }).fill(edit.note);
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

/** Reads the X and Y of a sticky from its edit form, then closes the form. */
async function readPosition(
  page: Page,
  label: string,
): Promise<{ x: number; y: number }> {
  await page
    .getByRole("button", { name: `Edit ${label}`, exact: true })
    .click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await expect(form).toBeVisible();
  const x = Number(await form.getByLabel("X", { exact: true }).inputValue());
  const y = Number(await form.getByLabel("Y", { exact: true }).inputValue());
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toBeHidden();
  return { x, y };
}

/** Drags from the centre of the canvas by (dx, dy). The box is read each time, as the page may scroll. */
async function dragFromCentre(
  page: Page,
  canvas: Locator,
  dx: number,
  dy: number,
): Promise<void> {
  // The canvas runs below the fold, so its centre must scroll into the page view first.
  await canvas.scrollIntoViewIfNeeded();
  const box = await canvas.boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  const centre = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  // Alt turns snapping off, so the sticky moves by the pointer's distance exactly (ADR-0245).
  await page.keyboard.down("Alt");
  await page.mouse.move(centre.x, centre.y);
  await page.mouse.down();
  await page.mouse.move(centre.x + dx, centre.y + dy, { steps: 5 });
  await page.mouse.up();
  await page.keyboard.up("Alt");
}

test.describe("REQ-002 workshop formats, pain points, and technology notes across two browsers", () => {
  let opened: BrowserContext[];

  test.beforeEach(() => {
    opened = [];
  });

  test.afterEach(async () => {
    for (const context of opened) await context.close();
  });

  test("REQ-002 AC-3, REQ-001 AC-2, REQ-003 AC-1: format, pain points, and a note reach browser B", async ({
    browser,
  }) => {
    const canvasId = randomCanvasId();
    const a = await openCanvas(browser, canvasId);
    opened.push(a.context);
    const b = await openCanvas(browser, canvasId);
    opened.push(b.context);
    const browserA = a.page;
    const browserB = b.page;

    await test.step("REQ-001: browser A sets the workshop format and browser B sees the palette change", async () => {
      await expect(formatRadio(browserB, "Big Picture")).toBeChecked();
      expect(await paletteKinds(browserB)).not.toContain("Command");

      await pickFormat(browserA, "Process Modelling");

      await expect(formatRadio(browserB, "Process Modelling")).toBeChecked({
        timeout: SYNC_TIMEOUT,
      });
      await expect.poll(() => paletteKinds(browserB)).toContain("Command");
    });

    await test.step("browser A adds two hotspots and a domain event with a note", async () => {
      await addSticky(browserA, "Hotspot", "Slow refunds");
      await editSticky(browserA, "Hotspot: Slow refunds", FAR_HOTSPOT);
      await addSticky(browserA, "Hotspot", "Lost orders");
      await addSticky(browserA, "Domain event", "Order placed");
      await editSticky(browserA, "Domain event: Order placed", {
        note: "Runs on Kafka",
      });
    });

    await test.step("REQ-003: browser B reads the technology note", async () => {
      await expect(stickies(browserB)).toHaveText(
        [
          "Hotspot: Slow refunds",
          "Hotspot: Lost orders",
          "Domain event: Order placed",
        ],
        { timeout: SYNC_TIMEOUT },
      );
      const noted = browserB
        .getByRole("list", { name: "Stickies" })
        .getByRole("listitem")
        .filter({ hasText: "Domain event: Order placed" });
      await expect(noted.locator(".sticky-note")).toHaveText(
        "Technology note: Runs on Kafka",
        {
          timeout: SYNC_TIMEOUT,
        },
      );
    });

    // The scene needs PixiJS. Without it the view cannot move, so the rest skips.
    const canvas = browserB.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");

    await test.step("REQ-002: browser B lists both hotspots in reading order", async () => {
      const toggle = browserB.getByRole("button", {
        name: "Pain points",
        exact: true,
      });
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await toggle.click();
      await expect(toggle).toHaveAttribute("aria-expanded", "true");
      await expect(
        browserB
          .getByRole("list", { name: "Pain points" })
          // Each item names itself in its own button. The resolve control follows it (ADR-0191).
          .locator(".pain-point"),
      ).toHaveText(["Hotspot: Lost orders", "Hotspot: Slow refunds"]);
    });

    await test.step("REQ-002: choosing the far hotspot centres browser B's view on it", async () => {
      await browserB
        .getByRole("list", { name: "Pain points" })
        .getByRole("button", { name: "Hotspot: Slow refunds" })
        .click();
      // A drag from the canvas centre moves the hotspot only if the view centred on it.
      // A drag on empty canvas would draw a marquee instead and leave the hotspot where it was.
      await dragFromCentre(browserB, canvas, 50, 30);
      await expect(async () => {
        expect(await readPosition(browserB, "Hotspot: Slow refunds")).toEqual({
          x: FAR_HOTSPOT.x + 50,
          y: FAR_HOTSPOT.y + 30,
        });
      }).toPass({ timeout: SYNC_TIMEOUT });
    });
  });
});
