import { randomBytes } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import { seedCanvas } from "./seed";

export const SYNC_URL = "ws://127.0.0.1:1240";
export const STICKY_COUNT = 2000;
export const COLUMNS = 50;

export type PhaseName = "pan-100" | "zoom-sweep" | "pan-25";

export type PhaseSamples = {
  name: PhaseName;
  /** rAF frame intervals in milliseconds. */
  frameIntervals: number[];
  /** `canvas-render` measure durations in milliseconds. */
  renderDurations: number[];
  /** Zoom readout when the phase ended. */
  zoomLabel: string;
};

export type ScenarioResult = {
  renderer: string;
  calibrationMs: number;
  phases: PhaseSamples[];
};

const PAN_MS = 4000;
const MAX_ZOOM_STEPS = 400;
const ZOOM_STEP = 100;

export function newCanvasId(prefix: string): string {
  return `${prefix}-${randomBytes(4).toString("hex")}`;
}

/** Opens a canvas page with perf measures on and waits for the connection. */
export async function openCanvas(page: Page, canvasId: string): Promise<void> {
  await page.goto(`/c/${canvasId}?perf=1`);
  await page.getByText("Connected", { exact: true }).waitFor({ timeout: 30000 });
}

/** Times a fixed CPU loop in the page. Takes the median of five runs. */
export async function calibrate(page: Page): Promise<number> {
  return page.evaluate(() => {
    const runs: number[] = [];
    for (let i = 0; i < 5; i++) {
      const start = performance.now();
      let x = 0;
      for (let n = 0; n < 3e7; n++) x = (x + n * 7) % 1000003;
      if (x < 0) throw new Error("unreachable");
      runs.push(performance.now() - start);
    }
    runs.sort((a, b) => a - b);
    return runs[2] as number;
  });
}

export async function readRenderer(page: Page): Promise<string> {
  return page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl");
    if (!gl) return "no WebGL";
    const info = gl.getExtension("WEBGL_debug_renderer_info");
    if (!info) return String(gl.getParameter(gl.RENDERER));
    return String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
  });
}

async function startCollector(page: Page): Promise<void> {
  await page.evaluate(() => {
    performance.clearMeasures("canvas-render");
    const state = { intervals: [] as number[], last: 0, running: true };
    (window as unknown as { __perf: typeof state }).__perf = state;
    const tick = (now: number) => {
      if (!state.running) return;
      if (state.last) state.intervals.push(now - state.last);
      state.last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

async function stopCollector(
  page: Page,
  name: PhaseName,
): Promise<PhaseSamples> {
  const data = await page.evaluate(() => {
    const state = (window as unknown as {
      __perf: { intervals: number[]; running: boolean };
    }).__perf;
    state.running = false;
    return {
      frameIntervals: state.intervals,
      renderDurations: performance
        .getEntriesByName("canvas-render")
        .map((entry) => entry.duration),
    };
  });
  const zoomLabel = await readZoom(page);
  return { name, ...data, zoomLabel };
}

async function readZoom(page: Page): Promise<string> {
  return (await page.getByLabel("Zoom level").textContent()) ?? "";
}

async function zoomPercent(page: Page): Promise<number> {
  return Number.parseInt(await readZoom(page), 10);
}

async function panFor(page: Page, ms: number): Promise<void> {
  const end = Date.now() + ms;
  let step = 0;
  while (Date.now() < end) {
    const phase = step++ / 30;
    await page.mouse.wheel(Math.round(40 * Math.cos(phase)), Math.round(40 * Math.sin(phase)));
    await page.waitForTimeout(8);
  }
}

/** Ctrl+wheel until the readout reaches the target. Negative deltaY zooms in. */
async function zoomTo(page: Page, target: number, direction: "out" | "in"): Promise<void> {
  const deltaY = direction === "out" ? ZOOM_STEP : -ZOOM_STEP;
  await page.keyboard.down("Control");
  try {
    for (let i = 0; i < MAX_ZOOM_STEPS; i++) {
      await page.mouse.wheel(0, deltaY);
      await page.waitForTimeout(16);
      const percent = await zoomPercent(page);
      if (direction === "out" ? percent <= target : percent >= target) return;
    }
  } finally {
    await page.keyboard.up("Control");
  }
  throw new Error(`Zoom did not reach ${target}% (now ${await readZoom(page)})`);
}

async function waitForStickies(page: Page, count: number): Promise<void> {
  await page.waitForFunction(
    (n) => document.querySelectorAll('ul[aria-label="Stickies"] > li').length >= n,
    count,
    { timeout: 60000 },
  );
}

/** Seeds 2,000 stickies while the page holds the canvas, then drives the three phases. */
export async function runScenario(browser: Browser, canvasId: string): Promise<ScenarioResult> {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await context.newPage();
  try {
    await openCanvas(page, canvasId);
    await seedCanvas({ url: SYNC_URL, canvasId, count: STICKY_COUNT, columns: COLUMNS });
    await waitForStickies(page, STICKY_COUNT);

    const renderer = await readRenderer(page);
    const calibrationMs = await calibrate(page);
    const canvas = page.locator(".sticky-scene canvas");
    const box = await canvas.boundingBox();
    if (!box) throw new Error("The canvas element has no bounding box");
    await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);

    const phases: PhaseSamples[] = [];

    await startCollector(page);
    await panFor(page, PAN_MS);
    phases.push(await stopCollector(page, "pan-100"));

    await startCollector(page);
    await zoomTo(page, 10, "out");
    await zoomTo(page, 100, "in");
    phases.push(await stopCollector(page, "zoom-sweep"));

    await zoomTo(page, 25, "out");
    await startCollector(page);
    await panFor(page, PAN_MS);
    phases.push(await stopCollector(page, "pan-25"));

    return { renderer, calibrationMs, phases };
  } finally {
    await context.close();
  }
}

/** Times a sticky from client A to the list of client B on one canvas. */
export async function measureSyncLatency(browser: Browser, samples: number): Promise<number[]> {
  const canvasId = newCanvasId("perf-sync");
  const contextA = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const contextB = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  try {
    const a = await contextA.newPage();
    const b = await contextB.newPage();
    await openCanvas(a, canvasId);
    await openCanvas(b, canvasId);
    await a.evaluate(() => {
      document.addEventListener(
        "submit",
        () => {
          (window as unknown as { __sent: number }).__sent = performance.timeOrigin + performance.now();
        },
        true,
      );
    });
    const latencies: number[] = [];
    for (let i = 0; i < samples; i++) {
      const text = `sync-${i}`;
      await b.evaluate((needle) => {
        const w = window as unknown as { __sync: Promise<number> };
        w.__sync = new Promise<number>((resolve) => {
          const list = document.querySelector('ul[aria-label="Stickies"]');
          if (!list) throw new Error("Sticky list missing");
          const watcher = new MutationObserver(() => {
            if ((list.textContent ?? "").includes(needle)) {
              watcher.disconnect();
              resolve(performance.now());
            }
          });
          watcher.observe(list, { childList: true, subtree: true, characterData: true });
        });
      }, text);
      await a.getByLabel("Sticky text").fill(text);
      await a.getByRole("button", { name: "Add sticky" }).click();
      // Both pages share one host clock, so the epoch times compare directly.
      const seenAt = await b.evaluate(
        async () => performance.timeOrigin + (await (window as unknown as { __sync: Promise<number> }).__sync),
      );
      const sentAt = await a.evaluate(() => (window as unknown as { __sent: number }).__sent);
      latencies.push(seenAt - sentAt);
    }
    return latencies;
  } finally {
    await contextA.close();
    await contextB.close();
  }
}
