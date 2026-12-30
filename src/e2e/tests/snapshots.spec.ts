// 0000198: a person saves the board at points in time, opens a snapshot read-only, and compares two (ADR-0210).
import { randomBytes, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openMenu } from "../auth/board";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);

/** Adds stickies through Import JSON, which merges them into the board. */
async function importStickies(page: Page, canvasId: string, texts: string[], from: number): Promise<void> {
  const stickies = texts.map((text, index) => ({
    id: randomUUID(),
    kind: "domain-event",
    text,
    x: 40 + (from + index) * 220,
    y: 40,
    createdAt: from + index + 1,
  }));
  const file = { format: "eventstorming-canvas", version: 2, name: "Snapshot board", canvasId, exportedAt: new Date().toISOString(), stickies };
  const filePath = path.join(tmpdir(), `${canvasId}-${from}.json`);
  await writeFile(filePath, JSON.stringify(file));
  const menu = await openMenu(page);
  await menu.getByLabel("Canvas JSON file").setInputFiles(filePath);
  await expect(page.getByText(new RegExp(`Imported ${texts.length} stick`))).toBeVisible({ timeout: 15_000 });
  await page.keyboard.press("Escape");
}

async function blocking(page: Page, selector: string): Promise<string[]> {
  const results = await new AxeBuilder({ page }).include(selector).withTags(WCAG_TAGS).analyze();
  return results.violations.filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? "")).map((violation) => violation.id);
}

test.describe("0000198 board snapshots", () => {
  test("saves two snapshots, opens one read-only, and compares them by keyboard, with axe on each part", async ({ page }) => {
    const canvasId = `e2e-snap-${randomBytes(4).toString("hex")}`;
    await signIn(page, "alice", `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status").first()).toHaveText("Connected");
    await importStickies(page, canvasId, ["Order placed", "Payment taken"], 0);

    await page.getByRole("button", { name: "History", exact: true }).click();
    const section = page.locator(".snapshots");
    await expect(section.getByRole("heading", { name: "Snapshots" })).toBeVisible();
    await expect(section.getByText("No snapshots yet")).toBeVisible();

    // The save form works by keyboard: type a name and press Enter.
    await section.getByLabel("Snapshot name").fill("Before the refunds");
    await section.getByLabel("Snapshot name").press("Enter");
    const list = section.getByRole("list", { name: "Snapshots" });
    await expect(list.getByRole("listitem")).toHaveCount(1);

    await importStickies(page, canvasId, ["Refund paid"], 2);
    await section.getByLabel("Snapshot name").fill("After the refunds");
    await section.getByRole("button", { name: "Save snapshot" }).click();
    await expect(list.getByRole("listitem")).toHaveCount(2);
    await expect(list.getByRole("listitem").first()).toContainText("After the refunds");
    expect(await blocking(page, ".snapshots")).toEqual([]);

    // Open the earlier snapshot read-only. It shows the board as it stood, with no Refund paid.
    const open = section.getByRole("button", { name: "Open snapshot Before the refunds" });
    await open.focus();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Snapshot: Before the refunds" });
    await expect(dialog.getByRole("img", { name: /Before the refunds/ })).toBeVisible();
    await expect(dialog.getByText("2 stickies, 0 lanes, and 0 frames.")).toBeVisible();
    expect(await blocking(page, ".snapshot-dialog")).toEqual([]);
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Export canvas file" }).click();
    expect((await download).suggestedFilename()).toBe(`${canvasId}-snapshot.json`);
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(open).toBeFocused();

    // Compare by keyboard. The two newest snapshots are the default choice, oldest first.
    await section.getByRole("button", { name: "Compare" }).focus();
    await page.keyboard.press("Enter");
    const compare = page.getByRole("dialog", { name: "Compare snapshots" });
    await expect(compare.getByRole("heading", { name: "Added (1)" })).toBeVisible();
    await expect(compare.getByRole("list", { name: "Added (1)" })).toContainText("Refund paid");
    await expect(compare.getByRole("heading", { name: "Removed (0)" })).toBeVisible();
    await expect(compare.getByText(/2 stayed the same/)).toBeVisible();
    expect(await blocking(page, ".snapshot-compare-dialog")).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(compare).toBeHidden();
  });
});
