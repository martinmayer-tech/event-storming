// 0000175, 0000177, 0000179, and 0000180 (ADR-0191): arrow voting, facilitator controls, walk-through
// progress, and authors and pins on the board.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
/** The window widths the layout check walks, from a wide desktop to a tablet. */
const WIDTHS = [1600, 1280, 1024, 900, 768, 640] as const;

function newCanvasId(): string {
  return `workshop-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** Adds a sticky from the rail, types its text, and leaves it selected with its overlay open. */
async function addFromRail(page: Page, kind: string, text: string): Promise<void> {
  await page.getByRole("button", { name: `Add ${kind}`, exact: true }).click();
  await page.keyboard.type(text);
  await page.keyboard.press("Escape");
}

/** Opens a dock panel by its button name. It does nothing if the panel is open. */
async function openDock(page: Page, name: string): Promise<void> {
  const toggle = page.getByRole("button", { name, exact: true });
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
}

function workshopRegion(page: Page): Locator {
  return page.locator(".side-panel").filter({ has: page.getByRole("heading", { name: "Workshop", exact: true }) });
}

type Box = { x: number; y: number; width: number; height: number };

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

test.describe("0000175 workshop running", () => {
  test("a vote, the strip, the timer, a validated tick, a resolved hotspot, and a pin, with no axe violation", async ({
    page,
  }) => {
    test.setTimeout(150_000);
    await signIn(page, "alice", `/c/${newCanvasId()}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    const canvas = page.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    const found: string[] = [];

    await test.step("REQ-006 and REQ-007: a validated tick and a pin on a domain event", async () => {
      await addFromRail(page, "Domain event", "Order placed");
      const validated = page.getByRole("button", { name: "Validated", exact: true });
      await validated.click();
      await expect(validated).toHaveAttribute("aria-pressed", "true");
      const pin = page.getByRole("button", { name: "Pin my interest", exact: true });
      await pin.click();
      await expect(pin).toHaveAttribute("aria-pressed", "true");
      await addFromRail(page, "Hotspot", "Slow refunds");
    });

    await test.step("REQ-005: the facilitator sets a step and starts a timer, and the strip shows both", async () => {
      await openDock(page, "Workshop");
      const panel = workshopRegion(page);
      await expect(panel).toBeVisible();
      await panel.getByRole("radio", { name: "Walk-through" }).check();
      const strip = page.getByRole("group", { name: "Workshop steps" });
      await expect(strip).toContainText("Walk-through");
      await panel.getByLabel("Timer minutes").fill("2");
      await panel.getByRole("button", { name: "Start timer" }).click();
      await expect(strip.locator(".workshop-strip-timer")).toHaveText(/\d:\d\d/);
      await expect(panel.getByRole("region", { name: "Progress" })).toContainText("Validated events: 1 of 1");
      await expect(panel.getByRole("region", { name: "Progress" })).toContainText("Open hotspots: 1 of 1");
      for (const id of await blockingViolations(page)) found.push(`facilitation: ${id}`);
    });

    await test.step("REQ-004: a vote opens, a person votes, and the reveal ranks the result", async () => {
      const panel = workshopRegion(page);
      await panel.getByRole("button", { name: "Start vote" }).click();
      await expect(panel.getByRole("button", { name: "Reveal votes" })).toBeVisible();
      await openDock(page, "Pain points");
      const pain = page.getByRole("list", { name: "Pain points" });
      await pain.getByRole("button", { name: "Vote for Slow refunds" }).click();
      await expect(pain).toContainText("Your votes: 1");
      for (const id of await blockingViolations(page)) found.push(`vote open: ${id}`);
      await openDock(page, "Workshop");
      await workshopRegion(page).getByRole("button", { name: "Reveal votes" }).click();
      await openDock(page, "Pain points");
      await expect(page.getByRole("list", { name: "Pain points" })).toContainText("1 vote");
    });

    await test.step("REQ-006: the group resolves the hotspot", async () => {
      const pain = page.getByRole("list", { name: "Pain points" });
      await pain.getByRole("button", { name: "Mark Slow refunds resolved" }).click();
      await expect(pain.locator(".walkthrough-status-word")).toHaveText("Resolved");
      for (const id of await blockingViolations(page)) found.push(`resolved: ${id}`);
    });

    expect(found).toEqual([]);
  });

  test("REQ-008 AC-2: the dock, the strip, and the Tutorial button stay clear at every width", async ({ page }) => {
    test.setTimeout(90_000);
    await signIn(page, "alice", `/c/${newCanvasId()}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await openDock(page, "Workshop");
    await workshopRegion(page).getByRole("radio", { name: "Kick-off" }).check();
    const strip = page.getByRole("group", { name: "Workshop steps" });
    const tutorial = page.getByRole("button", { name: "Tutorial", exact: true });
    const workshop = page.getByRole("button", { name: "Workshop", exact: true });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      for (const control of [strip, tutorial, workshop]) await expect(control).toBeInViewport({ ratio: 1 });
      const boxes = await Promise.all([strip, tutorial, workshop].map((control) => control.boundingBox()));
      const [stripBox, tutorialBox, workshopBox] = boxes;
      if (!stripBox || !tutorialBox || !workshopBox) throw new Error(`A control has no box at ${width} px`);
      expect(overlaps(stripBox, tutorialBox), `the strip covers Tutorial at ${width} px`).toBe(false);
      expect(overlaps(stripBox, workshopBox), `the strip covers Workshop at ${width} px`).toBe(false);
      expect(overlaps(tutorialBox, workshopBox), `Workshop covers Tutorial at ${width} px`).toBe(false);
    }
  });
});
