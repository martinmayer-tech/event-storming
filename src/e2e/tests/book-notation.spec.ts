// 0000171: the book notation, the kind picker with icons, and the rail's kind guides (ADR-0188).
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { chooseKind, openStickies } from "../auth/board";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

function newCanvasId(): string {
  return `book-${randomBytes(5).toString("hex")}`;
}

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

function stickyLabels(page: Page) {
  return page.getByRole("list", { name: "Stickies" }).getByRole("listitem").locator(".sticky-label");
}

test.describe("0000171 book notation", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser): Promise<Page> {
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, "alice", `/c/${newCanvasId()}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("REQ-001 to REQ-005: Big Picture adds the book kinds, the picker works by keyboard, and the rail explains each kind, with no axe violation", async ({
    browser,
  }) => {
    const page = await open(browser);
    const found: string[] = [];
    await openStickies(page);
    const picker = page.getByRole("combobox", { name: "Sticky kind" });

    await test.step("REQ-003 AC-1: the picker shows each kind's icon to the left of its name", async () => {
      await expect(picker).toHaveText("Domain event");
      await picker.click();
      const list = page.getByRole("listbox", { name: "Sticky kind" });
      await expect(list.getByRole("option")).toHaveText([
        "Domain event",
        "Actor",
        "External system",
        "Hotspot",
        "Opportunity",
        "Value created",
        "Value destroyed",
        "Glossary",
      ]);
      const option = list.getByRole("option", { name: "Opportunity" });
      const icon = await option.locator(".kind-picker-icon").boundingBox();
      const name = await option.getByText("Opportunity").boundingBox();
      expect(icon!.x + icon!.width).toBeLessThanOrEqual(name!.x);
      for (const id of await blockingViolations(page)) found.push(`picker open: ${id}`);
      await picker.press("Escape");
      await expect(list).toHaveCount(0);
      await expect(picker).toBeFocused();
      await expect(page.getByRole("region", { name: "Stickies" })).toBeVisible();
    });

    await test.step("REQ-003 AC-2: type-ahead and Enter choose a kind by keyboard", async () => {
      await picker.focus();
      await page.keyboard.press("o");
      await expect(picker).toHaveAttribute("aria-expanded", "true");
      await page.keyboard.press("Enter");
      await expect(picker).toHaveText("Opportunity");
      await page.keyboard.press("Tab");
      await expect(page.getByLabel("Sticky text")).toBeFocused();
      await page.keyboard.type("Self-service returns");
      await page.keyboard.press("Enter");
      await expect(stickyLabels(page)).toHaveText(["Opportunity: Self-service returns"]);
    });

    await test.step("REQ-001 and REQ-002: the other book kinds add, and Pain points lists problems and opportunities", async () => {
      for (const [kind, text] of [
        ["Hotspot", "Who approves refunds?"],
        ["Value created", "Customer saves a trip"],
        ["Value destroyed", "Customer waits a week"],
      ] as const) {
        await chooseKind(picker, kind);
        await page.getByLabel("Sticky text").fill(text);
        await page.getByRole("button", { name: "Add sticky" }).click();
      }
      await expect(stickyLabels(page)).toHaveCount(4);
      await page.getByRole("button", { name: "Pain points", exact: true }).click();
      const pain = page.getByRole("list", { name: "Pain points" });
      // Each item names itself in its own button. The resolve control follows it (ADR-0191).
      await expect(pain.locator(".pain-point")).toHaveCount(2);
      await expect(pain).toContainText("Hotspot: Who approves refunds?");
      await expect(pain).toContainText("Opportunity: Self-service returns");
      for (const id of await blockingViolations(page)) found.push(`pain points: ${id}`);
    });

    await test.step("REQ-004: hover and keyboard focus show the kind guide beside the rail", async () => {
      const tip = page.locator(".es-tooltip");
      const event = page.getByRole("button", { name: "Add Domain event" });
      await event.hover();
      await expect(tip).toBeVisible();
      await expect(tip).toContainText("past tense");
      await expect(event).toHaveAccessibleDescription(/past tense/);
      const button = await event.boundingBox();
      const box = await tip.boundingBox();
      expect(box!.x).toBeGreaterThanOrEqual(button!.x + button!.width);
      await page.mouse.move(640, 450);
      await expect(tip).toBeHidden();

      const opportunity = page.getByRole("button", { name: "Add Opportunity" });
      await opportunity.focus();
      await page.keyboard.press("Shift+Tab");
      await page.keyboard.press("Tab");
      await expect(opportunity).toBeFocused();
      await expect(tip).toBeVisible();
      await expect(tip).toContainText("Green turned square");
      for (const id of await blockingViolations(page)) found.push(`rail tooltip: ${id}`);
      await page.keyboard.press("Escape");
      await expect(tip).toBeHidden();
    });

    expect(found).toEqual([]);
  });
});
