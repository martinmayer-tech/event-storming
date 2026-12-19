import { randomBytes } from "node:crypto";
import { expect, test, type Page } from "@playwright/test";
import { signIn } from "../auth/signIn";

/** Collects each request or script that the policy of the app page blocks. */
async function watchPolicy(page: Page, origin: string): Promise<string[]> {
  const blocked: string[] = [];
  await page.exposeFunction("reportBlocked", (from: string, what: string) => {
    if (from === origin) blocked.push(what);
  });
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      const report = (window as unknown as { reportBlocked: (from: string, what: string) => void }).reportBlocked;
      report(window.location.origin, `${event.effectiveDirective} ${event.blockedURI}`);
    });
  });
  return blocked;
}

test.describe("0000139 req-001 browser security headers", () => {
  test("AC-1: the page sends the four headers", async ({ request }) => {
    const headers = (await request.get("/c/security-headers")).headers();
    expect(headers["content-security-policy"]).toContain("script-src 'self';");
    expect(headers["content-security-policy"]).not.toContain("unsafe");
    expect(headers["x-frame-options"]).toBe("DENY");
    expect(headers["x-content-type-options"]).toBe("nosniff");
    expect(headers["referrer-policy"]).toBe("no-referrer");
  });

  test("AC-2 and AC-3: normal use blocks nothing, and the policy blocks foreign code", async ({ page, baseURL }) => {
    const blocked = await watchPolicy(page, baseURL ?? "");
    await signIn(page, "alice", `/c/headers-${randomBytes(5).toString("hex")}`);
    await expect(page.getByRole("status").filter({ hasText: "Connected" })).toBeVisible({ timeout: 15_000 });
    await page.getByLabel("Sticky text").fill("Order placed");
    await page.getByRole("button", { name: "Add sticky" }).click();
    await expect(page.getByRole("listitem").filter({ hasText: "Order placed" })).toBeVisible();
    // The zoom buttons turn on once PixiJS draws.
    await expect(page.getByRole("button", { name: "Zoom in" })).toBeEnabled();
    expect(blocked).toEqual([]);

    const outcome = await page.evaluate(async () => {
      const inline = document.createElement("script");
      inline.textContent = "window.inlineRan = true;";
      document.body.append(inline);
      // A string timer runs after this call. The browser lets code from the test tool itself use `eval`.
      window.setTimeout("window.stringRan = true;", 0);
      await new Promise((resolve) => setTimeout(resolve, 200));
      const sent = await fetch("https://elsewhere.example/collect").then(() => true, () => false);
      return { inlineRan: "inlineRan" in window, stringRan: "stringRan" in window, sent };
    });
    expect(outcome).toEqual({ inlineRan: false, stringRan: false, sent: false });
    await expect.poll(() => blocked.some((entry) => entry.startsWith("connect-src https://elsewhere.example"))).toBe(true);
  });
});
