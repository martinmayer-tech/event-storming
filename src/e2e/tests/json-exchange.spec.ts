// REGRESSION-CANDIDATE: covers JSON export and import across two clients, tagged for human review
import { readFile } from "node:fs/promises";
import {
  expect,
  test,
  type Browser,
  type BrowserContext,
  type Page,
} from "@playwright/test";
import { openMenu } from "../auth/board";
import { signIn } from "../auth/signIn";

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return `e2e-${suffix}`;
}

async function openCanvas(
  context: BrowserContext,
  canvasId: string,
): Promise<Page> {
  const page = await context.newPage();
  await signIn(page, "alice", `/c/${canvasId}`);
  await expect(page.getByRole("status").first()).toHaveText(
    "Connected",
  );
  return page;
}

async function addSticky(page: Page, text: string): Promise<void> {
  await page.getByLabel("Sticky text").fill(text);
  await page.getByRole("button", { name: "Add sticky" }).click();
}

/** The "Kind: text" label of each list item, without its buttons. */
function stickies(page: Page) {
  return page
    .getByRole("list", { name: "Stickies" })
    .getByRole("listitem")
    .locator(".sticky-label");
}

test.describe("req-003 req-004 JSON exchange", () => {
  let contexts: BrowserContext[];

  test.beforeEach(() => {
    contexts = [];
  });

  test.afterEach(async () => {
    for (const context of contexts) await context.close();
  });

  async function newContext(browser: Browser) {
    const context = await browser.newContext();
    contexts.push(context);
    return context;
  }

  test("export, import, repeat import, and invalid file", async ({
    browser,
  }) => {
    const canvasId = randomCanvasId();
    const importId = randomCanvasId();
    const contextA = await newContext(browser);
    const contextB = await newContext(browser);
    const facilitatorA = await openCanvas(contextA, canvasId);
    const facilitatorB = await openCanvas(contextB, canvasId);
    let exportedPath = "";

    await test.step("req-003: A exports both stickies as a file", async () => {
      await addSticky(facilitatorA, "Order placed");
      await addSticky(facilitatorA, "Payment taken");
      await expect(stickies(facilitatorB)).toHaveCount(2);

      const downloading = facilitatorA.waitForEvent("download");
      await (await openMenu(facilitatorA)).getByRole("button", { name: "Export JSON" }).click();
      const download = await downloading;

      expect(download.suggestedFilename()).toBe(`${canvasId}.json`);
      exportedPath = await download.path();
      const exported = JSON.parse(await readFile(exportedPath, "utf8"));
      expect(exported.format).toBe("eventstorming-canvas");
      expect(exported.version).toBe(2);
      const texts = exported.stickies.map((s: { text: string }) => s.text);
      expect(texts).toEqual(
        expect.arrayContaining(["Order placed", "Payment taken"]),
      );
    });

    const facilitatorC = await openCanvas(contextA, importId);
    const facilitatorD = await openCanvas(contextB, importId);

    await test.step("req-004: C imports the file and D sees it", async () => {
      await facilitatorC
        .getByLabel("Canvas JSON file")
        .setInputFiles(exportedPath);
      await expect(facilitatorC.getByRole("status").filter({ hasText: "Imported" })).toHaveText(
        "Imported 2 stickies. Skipped 0.",
      );
      await expect(stickies(facilitatorC)).toHaveCount(2);
      await expect(stickies(facilitatorD)).toHaveCount(2);
    });

    await test.step("req-004: a repeat import adds nothing", async () => {
      await facilitatorC
        .getByLabel("Canvas JSON file")
        .setInputFiles(exportedPath);
      await expect(facilitatorC.getByRole("status").filter({ hasText: "Imported" })).toHaveText(
        "Imported 0 stickies. Skipped 2.",
      );
      await expect(stickies(facilitatorC)).toHaveCount(2);
      await expect(stickies(facilitatorD)).toHaveCount(2);
    });

    await test.step("req-004: an invalid file shows an alert", async () => {
      await facilitatorC.getByLabel("Canvas JSON file").setInputFiles({
        name: "bad.json",
        mimeType: "application/json",
        buffer: Buffer.from('{"format":"nope"}'),
      });
      await expect(facilitatorC.getByRole("alert")).toHaveText(
        /^Import failed:/,
      );
      await expect(stickies(facilitatorC)).toHaveCount(2);
      await expect(stickies(facilitatorD)).toHaveCount(2);
    });
  });
});
