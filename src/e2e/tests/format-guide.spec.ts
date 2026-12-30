// 0000205 (ADR-0207): the Guide panel leads a board from Big Picture to Process Modelling to Software
// Design. Each format shows its own legend, steps, and hints, and only a person's press moves it on.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Locator, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** The open Guide panel of the given format. */
function guidePanel(page: Page, label: string): Locator {
  return page.locator("section").filter({ has: page.getByRole("heading", { level: 2, name: `${label} guide`, exact: true }) });
}

/** Ticks every step that its board check has not met. */
async function tickAll(panel: Locator): Promise<void> {
  const boxes = panel.getByRole("checkbox", { name: "Mark done" });
  const count = await boxes.count();
  for (let index = 0; index < count; index += 1) await boxes.nth(index).check();
}

test.describe("0000205 workshop formats that guide the work", () => {
  test("the guide moves a board through the three formats by a person's choice, with no axe violation", async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page, "alice", `/c/formats-${randomBytes(5).toString("hex")}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    const format = page.getByRole("group", { name: "Workshop format" });
    const toggle = page.getByRole("navigation", { name: "Panels" }).getByRole("button", { name: "Guide", exact: true });

    await test.step("REQ-002 AC-1 and AC-2: the keyboard opens the Big Picture guide with its legend and steps", async () => {
      await toggle.focus();
      await page.keyboard.press("Enter");
      const panel = guidePanel(page, "Big Picture");
      await expect(panel.getByRole("heading", { level: 2 })).toBeFocused();
      await expect(panel.getByRole("list", { name: "Big Picture grammar" }).getByRole("listitem")).toHaveCount(3);
      await expect(panel.getByRole("list", { name: "Big Picture steps" }).getByRole("listitem")).toHaveCount(6);
      await expect(panel.getByRole("button", { name: /^Switch to/ })).toHaveCount(0);
      expect(await blockingViolations(page)).toEqual([]);
    });

    await test.step("REQ-001 AC-5: once every step is done, the guide offers Process Modelling and waits for the press", async () => {
      const panel = guidePanel(page, "Big Picture");
      await tickAll(panel);
      await expect(panel.getByText("You have finished every Big Picture step. Process Modelling comes next.")).toBeVisible();
      await expect(format.getByRole("radio", { name: "Big Picture" })).toBeChecked();
      await panel.getByRole("button", { name: "Switch to Process Modelling" }).click();
      await expect(format.getByRole("radio", { name: "Process Modelling" })).toBeChecked();
    });

    await test.step("REQ-001 AC-4: the Process Modelling guide counts an event with no command", async () => {
      const panel = guidePanel(page, "Process Modelling");
      await expect(panel.getByRole("list", { name: "Process Modelling grammar" }).getByRole("listitem")).toHaveCount(6);
      await page.getByRole("button", { name: "Add Domain event", exact: true }).click();
      await page.keyboard.type("Order placed");
      await page.keyboard.press("Escape");
      await expect(panel.getByRole("list", { name: "Process Modelling hints" })).toContainText("1 event has no command");
      await tickAll(panel);
      await panel.getByRole("button", { name: "Switch to Software Design" }).click();
      await expect(format.getByRole("radio", { name: "Software Design" })).toBeChecked();
    });

    await test.step("REQ-001 AC-2: the Software Design legend reads actor, command, aggregate, event, and policy", async () => {
      const panel = guidePanel(page, "Software Design");
      await expect(panel.getByRole("list", { name: "Software Design grammar" }).getByRole("listitem")).toHaveText([
        "Actor",
        "Command",
        "Aggregate",
        "Domain event",
        "Policy",
      ]);
      await expect(panel.getByRole("list", { name: "Software Design hints" })).toContainText("1 event has no aggregate");
      expect(await blockingViolations(page)).toEqual([]);
      await panel.getByRole("heading", { level: 2 }).focus();
      await page.keyboard.press("Escape");
      await expect(toggle).toBeFocused();
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
    });
  });
});
