// 0000195 and 0000196: a person prints the board as a PDF poster and exports the wrap-up report (ADR-0208).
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

/** Loads a long timeline with a lane, a pivotal event, and a hotspot through Import JSON. */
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
  const stickies = Array.from({ length: 16 }, (_, index) => sticky(`Step ${index + 1} done`, 40 + index * 220, 40, index === 7 ? { pivotal: true } : {}));
  stickies.push(sticky("Who approves refunds?", 700, 260, { kind: "hotspot" }));
  const file = {
    format: "eventstorming-canvas",
    version: 2,
    name: "Poster board",
    canvasId,
    exportedAt: new Date().toISOString(),
    stickies,
    lanes: [{ id: randomUUID(), name: "Customer", y: 0, height: 440, createdAt: 1 }],
  };
  const filePath = path.join(tmpdir(), `${canvasId}.json`);
  await writeFile(filePath, JSON.stringify(file));
  const menu = await openMenu(page);
  await menu.getByLabel("Canvas JSON file").setInputFiles(filePath);
  await expect(page.getByText(/Imported 17 stickies/)).toBeVisible({ timeout: 15_000 });
}

async function openDialog(page: Page, name: "Export PDF" | "Export report") {
  const menu = await openMenu(page);
  await menu.getByRole("button", { name }).click();
  const dialog = page.getByRole("dialog", { name });
  await expect(dialog).toBeVisible();
  return dialog;
}

async function blocking(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).include(".export-image-dialog").withTags(WCAG_TAGS).analyze();
  return results.violations.filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? "")).map((violation) => violation.id);
}

test.describe("0000195 Export PDF and 0000196 Export report", () => {
  test("prints tiled pages with a cover as one PDF, and the dialog passes axe", async ({ page }) => {
    const canvasId = `e2e-pdf-${randomBytes(4).toString("hex")}`;
    await signIn(page, "alice", `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status").first()).toHaveText("Connected");
    await seedBoard(page, canvasId);

    const dialog = await openDialog(page, "Export PDF");
    expect(await blocking(page)).toEqual([]);
    await dialog.getByRole("radio", { name: "100%" }).check();
    const line = (await dialog.getByTestId("export-pdf-pages").textContent()) ?? "";
    const pages = Number(line.split(" ")[0]);
    expect(pages).toBeGreaterThan(2);
    const download = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Export" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toBe("poster-board.pdf");
    const pdf = (await readFile(await file.path())).toString("latin1");
    expect(pdf.startsWith("%PDF-")).toBe(true);
    expect(pdf.match(/\/Type \/Page\b(?!s)/g)).toHaveLength(pages);
    expect(pdf).toContain("/FontName /Inter");
    expect(pdf).toContain("/ToUnicode");
    await expect(dialog).toBeHidden();
  });

  test("exports the Markdown report and the CSV of every sticky", async ({ page }) => {
    const canvasId = `e2e-report-${randomBytes(4).toString("hex")}`;
    await signIn(page, "alice", `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status").first()).toHaveText("Connected");
    await seedBoard(page, canvasId);

    let dialog = await openDialog(page, "Export report");
    expect(await blocking(page)).toEqual([]);
    const markdownDownload = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Export" }).click();
    const markdownFile = await markdownDownload;
    expect(markdownFile.suggestedFilename()).toBe("poster-board-report.md");
    const markdown = await readFile(await markdownFile.path(), "utf8");
    expect(markdown.startsWith("# Poster board\n")).toBe(true);
    expect(markdown).toContain("### Lane: Customer (16 events)");
    expect(markdown).toContain('### Before "Step 8 done" (7 events)');
    expect(markdown).toContain('- [ ] "Who approves refunds?", at event "Step 4 done"');
    expect(markdown).toMatch(/!\[Poster board\]\(data:image\/png;base64,[A-Za-z0-9+/=]{100,}\)/);

    dialog = await openDialog(page, "Export report");
    await dialog.getByRole("radio", { name: "CSV of every sticky" }).check();
    const csvDownload = page.waitForEvent("download");
    await dialog.getByRole("button", { name: "Export" }).click();
    const csvFile = await csvDownload;
    expect(csvFile.suggestedFilename()).toBe("poster-board-stickies.csv");
    const csv = (await readFile(await csvFile.path(), "utf8")).replace(/^\uFEFF/, "");
    const rows = csv.split("\r\n");
    expect(rows[0]).toBe("id,kind,text,note,lane,frame,author,event,pivotal,validated,resolved,rephrase,votes,reactions,x,y");
    expect(rows).toHaveLength(17 + 2);
  });
});
