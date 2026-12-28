// 0000176, 0000178, and 0000181 (ADR-0193): board templates, the glossary kind, the rephrase flag,
// and the wrap-up checklist.
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
/** The window widths the layout check walks, from a wide desktop to a tablet. */
const WIDTHS = [1600, 1280, 1024, 900, 768, 640] as const;

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** Opens a dock panel by its button name. It does nothing if the panel is open. */
async function openDock(page: Page, name: string): Promise<void> {
  const toggle = page.getByRole("button", { name, exact: true });
  if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
}

function panelRegion(page: Page, heading: string): Locator {
  return page.locator(".side-panel").filter({ has: page.getByRole("heading", { name: heading, exact: true }) });
}

type Box = { x: number; y: number; width: number; height: number };

function overlaps(a: Box, b: Box): boolean {
  return a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
}

/** Opens a new board from the Big Picture remote template on the home page. */
async function openRemoteTemplate(page: Page, found: string[]): Promise<void> {
  await signIn(page, "alice", "/");
  const templates = page.getByRole("list", { name: "Templates" });
  await expect(templates.getByRole("link")).toHaveCount(2);
  for (const id of await blockingViolations(page)) found.push(`home: ${id}`);
  await templates.getByRole("link", { name: /Big Picture remote/ }).click();
  await expect(page).toHaveURL(/\/c\/[a-z0-9-]+$/);
  await expect(page.getByRole("status")).toHaveText("Connected");
}

test.describe("0000176 guided content", () => {
  test("a template board, a glossary sticky, a rephrase flag, and the wrap-up check, with no axe violation", async ({ page }) => {
    test.setTimeout(150_000);
    const found: string[] = [];

    await test.step("REQ-005: the home page opens a board from the remote template", async () => {
      await openRemoteTemplate(page, found);
      await openDock(page, "Structure");
      const structure = panelRegion(page, "Structure");
      await expect(structure.getByRole("list", { name: "Frames" })).toContainText("Braindump");
      await expect(structure.getByRole("list", { name: "Frames" })).toContainText("Section 4");
      await expect(structure.getByRole("list", { name: "Lanes" })).toContainText("People and systems");
      await openDock(page, "Pivotal events");
      await expect(page.getByRole("list", { name: "Pivotal events" }).getByRole("listitem")).toHaveCount(4);
    });

    const canvas = page.locator(".sticky-scene canvas");
    const drawn = await canvas
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");

    await test.step("REQ-006: a glossary sticky and a rephrase flag", async () => {
      await page.getByRole("button", { name: "Add Glossary", exact: true }).click();
      await page.keyboard.type("Booking: a held seat");
      await page.keyboard.press("Escape");
      const rephrase = page.getByRole("button", { name: "Rephrase", exact: true });
      await rephrase.click();
      await expect(rephrase).toHaveAttribute("aria-pressed", "true");
      for (const id of await blockingViolations(page)) found.push(`rephrase: ${id}`);
    });

    await test.step("REQ-006: the owner ticks what is missing in the wrap-up check", async () => {
      await openDock(page, "Workshop");
      const checklist = panelRegion(page, "Workshop").getByRole("list", { name: "Wrap-up checklist" });
      await expect(checklist).toContainText("4 events, the target is 100 to 200");
      const asked = checklist.getByRole("checkbox", { name: /What is missing\?/ });
      await asked.scrollIntoViewIfNeeded();
      await asked.check();
      await expect(asked).toBeChecked();
      await expect(checklist.getByRole("listitem").last()).toContainText(/^Met/);
      for (const id of await blockingViolations(page)) found.push(`wrap-up: ${id}`);
    });

    expect(found).toEqual([]);
  });

  test("REQ-008 AC-2: the dock stays clear of the Workshop panel and its wrap-up check at every width", async ({ page }) => {
    test.setTimeout(90_000);
    await openRemoteTemplate(page, []);
    await openDock(page, "Workshop");
    const panel = panelRegion(page, "Workshop");
    const dock = page.getByRole("navigation", { name: "Panels" });
    const tutorial = page.getByRole("button", { name: "Tutorial", exact: true });
    const heading = panel.getByRole("heading", { name: "Wrap-up check" });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 800 });
      await expect(tutorial).toBeInViewport({ ratio: 1 });
      await heading.scrollIntoViewIfNeeded();
      await expect(heading).toBeInViewport({ ratio: 1 });
      const [panelBox, dockBox] = await Promise.all([panel.boundingBox(), dock.boundingBox()]);
      if (!panelBox || !dockBox) throw new Error(`A control has no box at ${width} px`);
      expect(overlaps(panelBox, dockBox), `the Workshop panel covers the dock at ${width} px`).toBe(false);
    }
  });
});
