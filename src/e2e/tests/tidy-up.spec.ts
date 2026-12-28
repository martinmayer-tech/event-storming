// 0000191 REQ-007 (ADR-0197): Tidy up places a messy board on a clean grid, with no two stickies on top of each other.
import { randomBytes } from "node:crypto";
import { STICKY_SIZES, type StickyKind } from "@event-storming/board-model";
import { expect, test, type Page } from "@playwright/test";
import { chooseKind, openStickies, stickiesToggle } from "../auth/board";
import { signIn } from "../auth/signIn";

type Seed = { text: string; kind: StickyKind; name: string; x: number; y: number };

/** A messy board: events piled on each other and out of time order, with people and problems nearby. */
const SEEDS: readonly Seed[] = [
  { text: "Order placed", kind: "domain-event", name: "Domain event", x: 300, y: 40 },
  { text: "Order paid", kind: "domain-event", name: "Domain event", x: 320, y: 60 },
  { text: "Basket filled", kind: "domain-event", name: "Domain event", x: 20, y: 80 },
  { text: "Order shipped", kind: "domain-event", name: "Domain event", x: 340, y: 70 },
  { text: "Shopper", kind: "actor", name: "Actor", x: 310, y: 30 },
  { text: "Card declined?", kind: "hotspot", name: "Hotspot", x: 330, y: 90 },
  { text: "Courier", kind: "external-system", name: "External system", x: 350, y: 50 },
];

function newCanvasId(): string {
  return `tidy-up-${randomBytes(5).toString("hex")}`;
}

function labelOf(seed: Seed): string {
  return `${seed.name}: ${seed.text}`;
}

/** Sets a sticky's X and Y through its edit form in the Stickies panel. */
async function place(page: Page, label: string, at: { x: number; y: number }): Promise<void> {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  await form.getByLabel("X", { exact: true }).fill(String(at.x));
  await form.getByLabel("Y", { exact: true }).fill(String(at.y));
  await form.getByRole("button", { name: "Save" }).click();
  await expect(form).toHaveCount(0);
}

/** Reads a sticky's X and Y from its edit form in the Stickies panel, then closes the form. */
async function readPosition(page: Page, label: string): Promise<{ x: number; y: number }> {
  await page.getByRole("button", { name: `Edit ${label}`, exact: true }).click();
  const form = page.getByRole("form", { name: "Edit sticky" });
  const x = Number(await form.getByLabel("X", { exact: true }).inputValue());
  const y = Number(await form.getByLabel("Y", { exact: true }).inputValue());
  await form.getByRole("button", { name: "Cancel" }).click();
  await expect(form).toHaveCount(0);
  return { x, y };
}

async function readAll(page: Page): Promise<Map<string, { x: number; y: number }>> {
  await openStickies(page);
  const spots = new Map<string, { x: number; y: number }>();
  for (const seed of SEEDS) spots.set(seed.text, await readPosition(page, labelOf(seed)));
  return spots;
}

test.describe("0000191 Tidy up", () => {
  test("REQ-007: Tidy up leaves no two stickies on top of each other, and one undo brings the old layout back", async ({ page }, testInfo) => {
    test.setTimeout(150_000);
    await signIn(page, "alice", `/c/${newCanvasId()}`, { stickies: false });
    await expect(page.getByRole("status")).toHaveText("Connected");

    await test.step("seed a messy board through the Stickies panel", async () => {
      await openStickies(page);
      for (const seed of SEEDS) {
        await chooseKind(page.getByLabel("Sticky kind"), seed.name);
        await page.getByLabel("Sticky text").fill(seed.text);
        await page.getByRole("button", { name: "Add sticky" }).click();
        await place(page, labelOf(seed), { x: seed.x, y: seed.y });
      }
    });

    await testInfo.attach("before tidy up", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });

    await test.step("Tidy up from the Structure panel", async () => {
      await stickiesToggle(page).click();
      await page.getByRole("button", { name: "Structure", exact: true }).click();
      await page.getByRole("button", { name: "Tidy up", exact: true }).click();
      await expect(page.locator('[aria-live="polite"].visually-hidden')).toHaveText("Board tidied");
      await page.getByRole("button", { name: "Structure", exact: true }).click();
    });

    await testInfo.attach("after tidy up", { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });

    await test.step("no two sticky boxes overlap, and the events run in time order", async () => {
      const spots = await readAll(page);
      const boxes = SEEDS.map((seed) => {
        const spot = spots.get(seed.text)!;
        const size = STICKY_SIZES[seed.kind];
        return { text: seed.text, x: spot.x, y: spot.y, width: size.width, height: size.height };
      });
      const clashes: string[] = [];
      for (let i = 0; i < boxes.length; i += 1) {
        for (let j = i + 1; j < boxes.length; j += 1) {
          const a = boxes[i]!;
          const b = boxes[j]!;
          if (a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height) {
            clashes.push(`${a.text} and ${b.text}`);
          }
        }
      }
      expect(clashes).toEqual([]);
      const events = ["Basket filled", "Order placed", "Order paid", "Order shipped"].map((text) => spots.get(text)!);
      expect(events.map((spot) => spot.x)).toEqual([...events.map((spot) => spot.x)].sort((a, b) => a - b));
      expect(new Set(events.map((spot) => spot.y)).size).toBe(1);
    });

    await test.step("one undo brings the old layout back", async () => {
      await page.getByRole("button", { name: "Undo tidy up" }).click();
      const spots = await readAll(page);
      for (const seed of SEEDS) expect(spots.get(seed.text)).toEqual({ x: seed.x, y: seed.y });
    });
  });
});
