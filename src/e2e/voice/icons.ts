// Helpers of the voice icon specs (0000219 and 0000220, ADR-0218 and ADR-0219).
import { randomBytes } from "node:crypto";
import AxeBuilder from "@axe-core/playwright";
import { expect, type Browser, type BrowserContext, type Page } from "@playwright/test";
import { HOME_OFFSET } from "../auth/board";
import { signIn, type TestUser } from "../auth/signIn";
import { voicePanel } from "./panel";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const BLOCKING_IMPACTS = new Set(["serious", "critical"]);
const SHOT_DIR = process.env.E2E_SHOT_DIR;
/** Two pages see each other's moves within this time. */
export const SEEN_WITHIN_MS = 10_000;

export interface IconData {
  key: string;
  label: string;
  user: string;
  x: number;
  y: number;
  colour: string;
  own: boolean;
  heading: number;
  speaking: boolean;
}

export function newCanvasId(): string {
  return `voice-icons-${randomBytes(5).toString("hex")}`;
}

export async function blockingViolations(page: Page): Promise<string[]> {
  const results = await new AxeBuilder({ page }).withTags(WCAG_TAGS).analyze();
  return results.violations
    .filter((violation) => BLOCKING_IMPACTS.has(violation.impact ?? ""))
    .map((violation) => `${violation.id} (${violation.impact}, ${violation.nodes.length} nodes)`);
}

/** The icons the page draws, from the layer's hidden copy of their spots. */
export async function icons(page: Page): Promise<IconData[]> {
  return page.locator("[data-testid=voice-icon-data] span").evaluateAll((items) =>
    items.map((item) => {
      const data = (item as HTMLElement).dataset;
      return {
        key: data.key ?? "",
        label: data.label ?? "",
        user: data.user ?? "",
        x: Number(data.x),
        y: Number(data.y),
        colour: data.colour ?? "",
        own: data.own === "true",
        heading: Number(data.heading),
        speaking: data.speaking === "true",
      };
    }),
  );
}

export async function ownIcon(page: Page): Promise<IconData> {
  const found = (await icons(page)).find((icon) => icon.own);
  if (!found) throw new Error("No own icon");
  return found;
}

export async function iconOf(page: Page, label: string): Promise<IconData | undefined> {
  return (await icons(page)).find((icon) => icon.label === label && !icon.own);
}

/** The screen point of a board point at the home view. */
export async function onScreen(page: Page, point: { x: number; y: number }): Promise<{ x: number; y: number }> {
  const box = await page.locator(".sticky-scene canvas").boundingBox();
  if (!box) throw new Error("The canvas has no bounding box");
  return { x: box.x + HOME_OFFSET.x + point.x, y: box.y + HOME_OFFSET.y + point.y };
}

/** Drags this page's own icon to a board point at the home view. */
export async function dragOwnIcon(page: Page, to: { x: number; y: number }): Promise<void> {
  const box = await page.getByRole("button", { name: "Your voice position", exact: true }).boundingBox();
  if (!box) throw new Error("The own icon has no box");
  const end = await onScreen(page, to);
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(end.x, end.y, { steps: 8 });
  await page.mouse.up();
}

export async function closeVoice(page: Page): Promise<void> {
  if (await voicePanel(page).isVisible()) await page.getByRole("button", { name: "Voice", exact: true }).click();
  await expect(voicePanel(page)).toHaveCount(0);
}

export async function shot(page: Page, name: string): Promise<void> {
  if (SHOT_DIR) await page.screenshot({ path: `${SHOT_DIR}/goal20-0219-${name}.png` });
}

/** Opens a board as a person in a new context, which `contexts` keeps for the clean-up. */
export async function openIn(
  contexts: BrowserContext[],
  browser: Browser,
  user: TestUser,
  canvasId: string,
  options: { reducedMotion?: boolean; speaking?: Record<string, number>; before?: (page: Page) => Promise<void> } = {},
): Promise<Page> {
  const context = await browser.newContext({
    // Only Chromium knows the microphone permission. The headphones test runs in every browser.
    ...(browser.browserType().name() === "chromium" ? { permissions: ["microphone"] } : {}),
    viewport: { width: 1280, height: 800 },
    ...(options.reducedMotion ? { reducedMotion: "reduce" as const } : {}),
  });
  contexts.push(context);
  const page = await context.newPage();
  await options.before?.(page);
  if (options.speaking) {
    // The screenshot stub fills the speaking set, as the SDK's speaking list will (ADR-0218).
    await page.addInitScript((levels) => {
      (globalThis as { __eventStormingSpeakingStub?: Record<string, number> }).__eventStormingSpeakingStub = levels;
    }, options.speaking);
  }
  await signIn(page, user, `/c/${canvasId}`, { stickies: false });
  await expect(page.getByRole("status")).toHaveText("Connected");
  await expect(page.getByRole("button", { name: "Reset view" })).toBeEnabled();
  return page;
}
