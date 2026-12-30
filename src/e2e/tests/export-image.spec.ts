// 0000194 REQ-002: a person exports the board as PNG and SVG from the board menu (ADR-0203).
import { randomBytes, randomUUID } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { openMenu } from "../auth/board";
import { signIn } from "../auth/signIn";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
const PNG_SIGNATURE = [137, 80, 78, 71, 13, 10, 26, 10];

/** Loads a small board with a lane and a pivotal event through Import JSON. */
async function seedBoard(page: Page, canvasId: string): Promise<void> {
  let at = 1;
  const sticky = (text: string, x: number, y: number, extra: Record<string, unknown> = {}) => ({
    id: randomUUID(),
    kind: "domain-event",
    text,
    x,
    y,
    createdAt: at++,
    ...extra,
  });
  const file = {
    format: "eventstorming-canvas",
    version: 2,
    name: "Export board",
    canvasId,
    exportedAt: new Date().toISOString(),
    stickies: [
      sticky("Cart filled", 40, 40),
      sticky("Order placed", 260, 30, { pivotal: true }),
      sticky("Who approves refunds?", 540, 40, { kind: "hotspot" }),
    ],
    lanes: [{ id: randomUUID(), name: "Customer", y: 0, height: 240, createdAt: 1 }],
  };
  const filePath = path.join(tmpdir(), `${canvasId}.json`);
  await writeFile(filePath, JSON.stringify(file));
  const menu = await openMenu(page);
  await menu.getByLabel("Canvas JSON file").setInputFiles(filePath);
  await expect(page.getByText(/Imported 3 stickies/)).toBeVisible({ timeout: 15_000 });
}

async function openExport(page: Page) {
  const menu = await openMenu(page);
  await menu.getByRole("button", { name: "Export image" }).click();
  const dialog = page.getByRole("dialog", { name: "Export image" });
  await expect(dialog).toBeVisible();
  return dialog;
}

test.describe("0000194 Export image", () => {
  test("exports an SVG and a PNG of the whole board, and the dialog passes axe", async ({ page }) => {
    const canvasId = `e2e-img-${randomBytes(4).toString("hex")}`;
    await signIn(page, "alice", `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status").first()).toHaveText("Connected");
    await seedBoard(page, canvasId);

    let dialog = await openExport(page);
    const results = await new AxeBuilder({ page }).include(".export-image-dialog").withTags(WCAG_TAGS).analyze();
    expect(results.violations.filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? "")).map((violation) => violation.id)).toEqual([]);
    await dialog.getByRole("radio", { name: "SVG" }).check();
    const svgDownload = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Export" }).click();
    const svgFile = await svgDownload;
    expect(svgFile.suggestedFilename()).toBe("export-board.svg");
    const svg = await readFile(await svgFile.path(), "utf8");
    expect(svg).toContain('class="pivotal-line"');
    expect(svg).toContain(">Customer</tspan>");
    await expect(dialog).toBeHidden();

    dialog = await openExport(page);
    await dialog.getByRole("radio", { name: "1x" }).check();
    const size = await dialog.getByTestId("export-image-size").textContent();
    const [width, height] = (size ?? "").replace(/,/g, "").match(/\d+/g)!.map(Number) as [number, number];
    const pngDownload = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Export" }).click();
    const pngFile = await pngDownload;
    expect(pngFile.suggestedFilename()).toBe("export-board.png");
    const png = await readFile(await pngFile.path());
    expect([...png.subarray(0, 8)]).toEqual(PNG_SIGNATURE);
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([width, height]);
  });

  test("Escape closes the dialog and gives focus back to the menu button", async ({ page }) => {
    const canvasId = `e2e-img-${randomBytes(4).toString("hex")}`;
    await signIn(page, "alice", `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status").first()).toHaveText("Connected");
    const dialog = await openExport(page);
    await expect(dialog.getByRole("radio", { name: "PNG" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(page.getByTestId("user-menu").getByRole("button", { name: /^Your menu/ })).toBeFocused();
  });
});
