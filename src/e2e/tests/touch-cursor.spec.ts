// 0000231 and 0000232 (ADR-0238, ADR-0239): a phone shares the centre of its view as its cursor,
// and a touch never moves it. The avatar tooltip names the person by username and full name.
import { randomBytes } from "node:crypto";
import { expect, test, type Browser, type BrowserContext, type CDPSession, type Page } from "@playwright/test";
import { chooseRole, closeShare } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";

type Box = { x: number; y: number };

test.describe("0000231 the centre cursor of a touch device", () => {
  const contexts: BrowserContext[] = [];

  test.beforeEach(({ browserName }) => {
    // Phone emulation and CDP touch input exist in Chromium only. The unit tests cover every engine.
    test.skip(browserName !== "chromium", "phone emulation and CDP touch input run in Chromium only");
  });

  test.afterEach(async () => {
    await Promise.all(contexts.splice(0).map((context) => context.close()));
  });

  async function open(browser: Browser, user: TestUser, canvasId: string, phone: boolean): Promise<Page> {
    const context = await browser.newContext(
      phone ? { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } : {},
    );
    contexts.push(context);
    const page = await context.newPage();
    await signIn(page, user, `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");
    await expect(page.getByRole("button", { name: /^Reset view/ })).toBeEnabled();
    return page;
  }

  async function send(cdp: CDPSession, type: "touchStart" | "touchMove" | "touchEnd", points: Array<Box & { id: number }>) {
    await cdp.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  }

  test("REQ-001, REQ-002, and REQ-004: the centre cursor, a tap that moves nothing, and the avatar tooltip", async ({ browser }) => {
    test.setTimeout(120_000);
    const canvasId = `touch-${randomBytes(5).toString("hex")}`;
    const alice = await open(browser, "alice", canvasId, false);
    const drawn = await alice
      .locator(".sticky-scene canvas")
      .waitFor({ state: "visible", timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    test.skip(!drawn, "PixiJS did not start in this browser");
    await alice.getByRole("button", { name: "Share", exact: true }).click();
    const dialog = alice.getByRole("dialog", { name: /^Share “/ });
    await dialog.getByLabel("Invite by email").fill("bob@example.test");
    await chooseRole(dialog, "editor");
    await dialog.getByRole("button", { name: "Invite", exact: true }).click();
    await expect(dialog.getByRole("list", { name: "Pending invites" })).toContainText("bob@example.test");
    await closeShare(alice);

    const bob = await open(browser, "bob", canvasId, true);
    expect(await bob.evaluate(() => matchMedia("(pointer: coarse)").matches && !matchMedia("(any-pointer: fine)").matches)).toBe(true);
    const cursor = alice.locator(".live-cursor", { hasText: "bob" });
    const where = async (): Promise<Box> => {
      const box = await cursor.boundingBox();
      if (!box) throw new Error("Bob's cursor has no box");
      return { x: Math.round(box.x), y: Math.round(box.y) };
    };

    let start: Box = { x: 0, y: 0 };
    await test.step("REQ-001 AC-1: Alice sees Bob's cursor with no touch from Bob", async () => {
      // A cursor at rest hides after 5 seconds, so a small pan wakes it if the open took long.
      await expect(cursor).toBeVisible({ timeout: 10_000 });
      await expect(async () => {
        const first = await where();
        await alice.waitForTimeout(300);
        expect(await where()).toEqual(first);
      }).toPass({ timeout: 5000 });
      start = await where();
    });

    const cdp = await bob.context().newCDPSession(bob);
    await test.step("REQ-002 AC-2: a tap by Bob moves nothing", async () => {
      await send(cdp, "touchStart", [{ x: 30, y: 350, id: 1 }]);
      await send(cdp, "touchMove", [{ x: 34, y: 354, id: 1 }]);
      await send(cdp, "touchEnd", []);
      await alice.waitForTimeout(600);
      await expect(cursor).toBeVisible();
      const after = await where();
      expect(Math.abs(after.x - start.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(after.y - start.y)).toBeLessThanOrEqual(2);
    });

    await test.step("REQ-001 AC-2: a two-finger pan by Bob moves his cursor to his new centre", async () => {
      // Both fingers move (-60, -40) on the screen, so the board under Bob's centre moves (+60, +40).
      // They press open board above the tool rail, which holds the draw tools from 0000235.
      const a = { x: 150, y: 300 };
      const b = { x: 250, y: 300 };
      await send(cdp, "touchStart", [{ ...a, id: 1 }]);
      await send(cdp, "touchStart", [{ ...a, id: 1 }, { ...b, id: 2 }]);
      for (let step = 1; step <= 6; step += 1) {
        const dx = (-60 * step) / 6;
        const dy = (-40 * step) / 6;
        await send(cdp, "touchMove", [{ x: a.x + dx, y: a.y + dy, id: 1 }, { x: b.x + dx, y: b.y + dy, id: 2 }]);
      }
      await send(cdp, "touchEnd", []);
      await expect(async () => {
        const after = await where();
        expect(Math.abs(after.x - (start.x + 60))).toBeLessThanOrEqual(3);
        expect(Math.abs(after.y - (start.y + 40))).toBeLessThanOrEqual(3);
      }).toPass({ timeout: 5000 });
    });

    await test.step("REQ-004 AC-1: Alice's avatar of Bob names his username and full name", async () => {
      const avatar = alice.getByRole("list", { name: "People on this canvas" }).locator(".presence-human", { hasText: "bob" });
      await expect(avatar).toHaveAttribute("title", "bob (Bob Test)");
    });
  });
});
