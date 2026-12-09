// REGRESSION-CANDIDATE: covers two-client sticky sync over the sync server, tagged for human review
import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

function randomCanvasId(): string {
  const letters = "abcdefghijklmnopqrstuvwxyz";
  let suffix = "";
  for (let i = 0; i < 10; i += 1) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return `e2e-${suffix}`;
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

test.describe("req-004-two-client-e2e", () => {
  let contextA: BrowserContext;
  let contextB: BrowserContext;
  let facilitatorA: Page;
  let facilitatorB: Page;

  test.beforeEach(async ({ browser }) => {
    const canvasId = randomCanvasId();
    contextA = await browser.newContext();
    contextB = await browser.newContext();
    facilitatorA = await contextA.newPage();
    facilitatorB = await contextB.newPage();

    await signIn(facilitatorA, "alice", `/c/${canvasId}`);
    await signIn(facilitatorB, "alice", `/c/${canvasId}`);

    await expect(facilitatorA.getByRole("status")).toHaveText("Connected");
    await expect(facilitatorB.getByRole("status")).toHaveText("Connected");
  });

  test.afterEach(async () => {
    await contextA?.close();
    await contextB?.close();
  });

  test("AC-1 and AC-2: a sticky reaches the other client in both directions", async () => {
    await test.step("AC-1: sticky reaches the second client within 1 s", async () => {
      await addSticky(facilitatorA, "Order placed");
      await expect(stickies(facilitatorB)).toHaveText(["Domain event: Order placed"], {
        timeout: 1000,
      });
    });

    await test.step("AC-2: both directions", async () => {
      await addSticky(facilitatorB, "Payment taken");
      await expect(stickies(facilitatorA)).toHaveText([
        "Domain event: Order placed",
        "Domain event: Payment taken",
      ]);
    });
  });
});
