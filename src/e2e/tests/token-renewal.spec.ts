import AxeBuilder from "@axe-core/playwright";
import { randomBytes } from "node:crypto";
import { expect, test, type Page, type Route } from "@playwright/test";
import { closeShare, openAgentForm } from "../auth/board";
import { signIn } from "../auth/signIn";

/**
 * 0000201 (ADR-0211): the Share panel and the Agent tokens page show each token's status and expiry
 * date, rotate an active token, and regenerate an expired one. The test never prints a secret.
 *
 * The server clock can't move forward, so one test marks a live token as expired in the list answer
 * the page reads. Regenerate then calls the real server, which renews the token.
 */

/** The sync server's HTTP base. A local run on other ports sets E2E_SYNC_HTTP. */
const SYNC_HTTP = process.env.E2E_SYNC_HTTP ?? "http://127.0.0.1:1234";
const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const EXPIRED_AT = "2026-12-01T09:00:00.000Z";

async function expectNoBlockingAxe(page: Page): Promise<void> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  const blocking = results.violations.filter((v) => v.impact === "serious" || v.impact === "critical");
  expect(blocking.map((v) => v.id)).toEqual([]);
}

/** The status of an agent call to the board's sticky list: 200 for a live secret, 401 for a dead one. */
async function stickiesStatus(secret: string, canvasId: string): Promise<number> {
  const response = await fetch(`${SYNC_HTTP}/api/v1/canvases/${canvasId}/stickies`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  return response.status;
}

/** Rewrites the list answer, so the token with this name reads as expired. */
function markExpired(name: string, unwrap: (body: unknown) => Record<string, unknown>[]) {
  return async (route: Route) => {
    if (route.request().method() !== "GET") return route.fallback();
    const response = await route.fetch();
    const body: unknown = await response.json();
    for (const token of unwrap(body)) {
      if (token.name === name) Object.assign(token, { status: "expired", expiresAt: EXPIRED_AT });
    }
    await route.fulfill({ response, json: body });
  };
}

test.describe("0000201 agent token status, rotation, and renewal", () => {
  test("REQ-003: the board owner rotates a token in the Share panel, then regenerates an expired one", async ({ page }) => {
    const canvasId = `renew-${randomBytes(4).toString("hex")}`;
    const name = `Rotor ${randomBytes(2).toString("hex")}`;
    await signIn(page, "alice", `/c/${canvasId}`, { stickies: false });
    await expect(page.getByRole("status").filter({ hasText: "Connected" })).toBeVisible();

    await page.getByRole("region", { name: "Sharing" }).getByRole("button", { name: "Share" }).click();
    const agents = page.getByRole("region", { name: "AI agents" });
    await openAgentForm(agents);
    await agents.getByLabel("Agent token name").fill(name);
    await agents.getByRole("button", { name: "Add agent" }).click();
    const first = await agents.getByLabel("New agent token").inputValue();
    expect(first).toMatch(/^esa_/);
    await agents.getByRole("button", { name: "Done" }).click();
    expect(await stickiesStatus(first, canvasId)).toBe(200);

    const row = agents.getByRole("listitem").filter({ hasText: name });
    await expect(row).toContainText("Active");
    await row.getByRole("button", { name: `Rotate ${name}` }).click();
    const form = agents.getByRole("form", { name: `Rotate ${name}` });
    await expect(form).toContainText("The current secret stops at once");
    await form.getByLabel("Ends after").selectOption("30d");
    await expectNoBlockingAxe(page);
    await form.getByRole("button", { name: "Rotate token" }).click();
    await expect(agents.getByText(`Rotated ${name}.`)).toBeVisible();
    const second = await agents.getByLabel("New agent token").inputValue();
    expect(second).toMatch(/^esa_/);
    expect(second === first).toBe(false);
    expect(await stickiesStatus(first, canvasId)).toBe(401);
    expect(await stickiesStatus(second, canvasId)).toBe(200);
    await agents.getByRole("button", { name: "Done" }).click();

    // The list reads the token as expired: Regenerate and Remove replace Rotate and Revoke.
    await page.route(`**/api/v1/canvases/${canvasId}/agent-tokens`, markExpired(name, (body) => body as Record<string, unknown>[]));
    await closeShare(page);
    await page.getByRole("region", { name: "Sharing" }).getByRole("button", { name: "Share" }).click();
    const stale = agents.getByRole("listitem").filter({ hasText: name });
    await expect(stale).toContainText("Expired");
    await expect(stale).toContainText("token expired · 2026-12-01");
    await expect(stale.getByRole("button", { name: `Rotate ${name}` })).toHaveCount(0);
    await expectNoBlockingAxe(page);
    await stale.getByRole("button", { name: `Regenerate ${name}` }).click();
    await agents.getByRole("form", { name: `Regenerate ${name}` }).getByRole("button", { name: "Regenerate token" }).click();
    await expect(agents.getByText(`Regenerated ${name}.`)).toBeVisible();
    const third = await agents.getByLabel("New agent token").inputValue();
    expect(await stickiesStatus(second, canvasId)).toBe(401);
    expect(await stickiesStatus(third, canvasId)).toBe(200);
  });

  test("REQ-004: an Owner rotates and regenerates tokens on the Agent tokens page", async ({ page }) => {
    const name = `Builder ${randomBytes(2).toString("hex")}`;
    await signIn(page, "alice", "/team/agent-tokens");
    const create = page.getByRole("form", { name: "Create a team token" });
    await create.getByLabel("Agent token name").fill(name);
    await create.getByRole("button", { name: "Create team token" }).click();
    const first = await page.getByLabel("New team token").inputValue();
    expect(first).toMatch(/^esa_/);
    await page.getByRole("button", { name: "Done" }).click();

    const table = page.getByRole("table", { name: "Agent tokens" });
    await expect(table.getByRole("columnheader", { name: "Status" })).toBeVisible();
    const row = table.getByRole("row").filter({ hasText: name });
    await expect(row).toContainText("Active");
    await row.getByRole("button", { name: `Rotate ${name}` }).click();
    await expectNoBlockingAxe(page);
    await page.getByRole("form", { name: `Rotate ${name}` }).getByRole("button", { name: "Rotate token" }).click();
    await expect(page.getByText(`Rotated ${name}.`)).toBeVisible();
    const second = await page.getByLabel("New team token").inputValue();
    expect(second === first).toBe(false);
    await page.getByRole("button", { name: "Done" }).click();

    await page.route(
      "**/api/v1/team/agent-tokens",
      markExpired(name, (body) => (body as { tokens: Record<string, unknown>[] }).tokens),
    );
    await page.reload();
    const stale = page.getByRole("table", { name: "Agent tokens" }).getByRole("row").filter({ hasText: name });
    await expect(stale).toContainText("Expired 1 December 2026");
    await expectNoBlockingAxe(page);
    await stale.getByRole("button", { name: `Regenerate ${name}` }).click();
    await page.getByRole("form", { name: `Regenerate ${name}` }).getByRole("button", { name: "Regenerate token" }).click();
    await expect(page.getByText(`Regenerated ${name}.`)).toBeVisible();
    // The list reloads after the regenerate, so the rewrite may still run. Wait for it before the route goes.
    await page.unrouteAll({ behavior: "wait" });

    // Remove the token, so the next run starts with a clean list.
    await page.getByRole("button", { name: "Done" }).click();
    await page.reload();
    const live = page.getByRole("table", { name: "Agent tokens" }).getByRole("row").filter({ hasText: name });
    await live.getByRole("button", { name: `Revoke ${name}` }).click();
    await page.getByRole("dialog", { name: `Revoke ${name}?` }).getByRole("button", { name: "Revoke" }).click();
    await expect(page.getByText(`Revoked ${name}.`)).toBeVisible();
  });
});
