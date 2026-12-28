import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { chooseRole, pickFormat, chooseKind } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

/** The WCAG rule sets that REQ-005 of 0000011 names. */
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** The impacts that fail the spec. */
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** The sticky kinds of Software Design, by their names in the palette. */
const KIND_NAMES = [
  "Domain event",
  "Command",
  "Actor",
  "Policy",
  "Read model",
  "External system",
  "Aggregate",
  "Hotspot",
];

function newCanvasId(): string {
  return `a11y-${randomBytes(5).toString("hex")}`;
}

/** Scans the page as it stands and returns each serious or critical rule id with its node count. */
async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

async function addSticky(page: Page, kind: string, text: string): Promise<void> {
  await chooseKind(page.getByLabel("Sticky kind"), kind);
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

async function inviteViewer(owner: Page, email: string): Promise<void> {
  const panel = owner.getByRole("region", { name: "Sharing" });
  await panel.getByRole("button", { name: "Share" }).click();
  await panel.getByLabel("Email").fill(email);
  await chooseRole(panel, "viewer");
  await panel.getByRole("button", { name: "Invite", exact: true }).click();
  await expect(panel.getByRole("list", { name: "Pending invites" })).toContainText(email);
  await owner.keyboard.press("Escape");
  await expect(panel.getByLabel("Email")).toHaveCount(0);
}

test.describe("0000011 REQ-005 axe-core checks", () => {
  const contexts: BrowserContext[] = [];

  async function open(browser: Browser, user: TestUser, canvasId: string): Promise<Page> {
    const context = await browser.newContext();
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`);
    await expect(page.getByRole("status")).toHaveText("Connected");
    return page;
  }

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  test("AC-1: each page state has no serious or critical violation", async ({ browser }) => {
    const canvasId = newCanvasId();
    const owner = await open(browser, "alice", canvasId);
    const found: string[] = [];

    async function scan(state: string, page: Page): Promise<void> {
      await test.step(`scan: ${state}`, async () => {
        for (const id of await blockingViolations(page)) {
          found.push(`${state}: ${id}`);
        }
      });
    }

    await scan("empty canvas", owner);

    await pickFormat(owner, "Software Design");
    for (const kind of KIND_NAMES) {
      await addSticky(owner, kind, `${kind} sample`);
    }
    await expect(owner.getByRole("list", { name: "Stickies" }).getByRole("listitem")).toHaveCount(
      KIND_NAMES.length,
    );
    await scan("all 8 kinds at Software Design", owner);

    const edit = owner.getByRole("button", { name: "Edit Command: Command sample", exact: true });
    await edit.click();
    await expect(owner.getByRole("form", { name: "Edit sticky" })).toBeVisible();
    await scan("edit form open", owner);
    await owner.keyboard.press("Escape");
    await expect(owner.getByRole("form", { name: "Edit sticky" })).toHaveCount(0);

    await owner.getByRole("region", { name: "Sharing" }).getByRole("button", { name: "Share" }).click();
    await expect(owner.getByRole("dialog").getByRole("heading", { name: /^Share “/ })).toBeFocused();
    await expect(owner.getByLabel("Email")).toBeVisible();
    await scan("Share dialog open", owner);
    await owner.keyboard.press("Escape");

    await owner.getByRole("button", { name: "History" }).click();
    await expect(owner.getByRole("heading", { name: "History" })).toBeFocused();
    await expect(owner.getByRole("list", { name: "History entries" }).getByRole("listitem").first()).toBeVisible();
    await scan("History panel open", owner);
    await owner.keyboard.press("Escape");

    await owner.getByRole("button", { name: "Pain points" }).click();
    await expect(owner.getByRole("heading", { name: "Pain points" })).toBeFocused();
    await scan("Pain points panel open", owner);
    await owner.keyboard.press("Escape");

    const move = owner.getByRole("button", { name: "Move Command: Command sample", exact: true });
    await move.press("Enter");
    await expect(move).toHaveAttribute("aria-pressed", "true");
    await move.press("ArrowRight");
    await scan("move mode on", owner);
    await move.press("Escape");
    await expect(move).toHaveAttribute("aria-pressed", "false");

    await inviteViewer(owner, "carol@example.test");
    const viewer = await open(browser, "carol", canvasId);
    await expect(viewer.getByText("View only")).toBeVisible();
    await expect(viewer.getByRole("list", { name: "Stickies" }).getByRole("listitem")).toHaveCount(
      KIND_NAMES.length,
    );
    await scan("viewer's canvas", viewer);

    expect(found, `serious or critical axe violations:\n${found.join("\n")}`).toEqual([]);
  });
});
