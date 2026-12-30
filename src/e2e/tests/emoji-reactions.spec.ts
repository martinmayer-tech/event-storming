// 0000204 (ADR-0206): a person reacts to a sticky with an emoji, reads the pill by its name, takes the
// reaction back, and the facilitator hides the reactions while a vote is open.
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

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

async function react(page: Page, choice: string): Promise<void> {
  await page.getByRole("button", { name: "Add a reaction", exact: true }).click();
  await page.getByRole("group", { name: "Reactions", exact: true }).getByRole("button", { name: choice, exact: true }).click();
}

test.describe("0000204 emoji reactions", () => {
  test("a reaction from the picker, its named pill, a diamond's turned pill, and the hide rule, with no axe violation", async ({ page }) => {
    test.setTimeout(120_000);
    await signIn(page, "alice", `/c/reactions-${randomBytes(5).toString("hex")}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    const drawn = await page
      .locator(".sticky-scene canvas")
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");

    await test.step("REQ-003 AC-1 and AC-2: a pick adds a pill with an accessible name, and a press takes it back", async () => {
      await addFromRail(page, "Domain event", "Order placed");
      await react(page, "👍 Thumbs up");
      const pills = page.getByRole("group", { name: "Reactions on Order placed" });
      const mine = pills.getByRole("button", { name: "👍 1, you reacted", exact: true });
      await expect(mine).toHaveAttribute("aria-pressed", "true");
      await react(page, "🔥 Fire");
      await expect(pills.getByRole("button", { name: "🔥 1, you reacted", exact: true })).toBeVisible();
      expect(await blockingViolations(page)).toEqual([]);
      await mine.click();
      await expect(pills.getByRole("button", { name: /^👍/ })).toHaveCount(0);
    });

    await test.step("REQ-002 AC-2: a hotspot's pill turns with the diamond", async () => {
      await addFromRail(page, "Hotspot", "Slow refunds");
      await react(page, "❓ Question");
      const pill = page.getByRole("group", { name: "Reactions on Slow refunds" }).getByRole("button", { name: "❓ 1, you reacted" });
      await expect(pill).toHaveCSS("transform", /matrix\(0\.707/);
    });

    await test.step("REQ-005: the facilitator hides the reactions while a vote is open", async () => {
      const toggle = page.getByRole("button", { name: "Workshop", exact: true });
      if ((await toggle.getAttribute("aria-expanded")) !== "true") await toggle.click();
      const vote = page.locator("section").filter({ has: page.getByRole("heading", { name: "Vote", exact: true }) });
      await vote.getByRole("checkbox", { name: "Hide reactions during the vote" }).check();
      await vote.getByRole("button", { name: "Start vote" }).click();
      await expect(vote.getByText("Reactions stay hidden until the facilitator reveals the votes.")).toBeVisible();
      await expect(page.getByRole("group", { name: "Reactions on Slow refunds" })).toHaveCount(0);
      await expect(page.getByRole("button", { name: "Add a reaction", exact: true })).toHaveCount(0);
      await vote.getByRole("button", { name: "Reveal votes" }).click();
      await expect(page.getByRole("button", { name: "Add a reaction", exact: true })).toBeVisible();
    });
  });
});
