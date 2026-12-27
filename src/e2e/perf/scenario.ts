import { randomBytes } from "node:crypto";
import type { Browser, Page } from "@playwright/test";
import { blockingTime, inputLatency, type MainThreadMetrics, type MainThreadSamples } from "./mainThread";
import { startRemoteEditor } from "./remoteEditor";
import { seedCanvas } from "./seed";
import { signIn } from "../auth/signIn";
import { createTokenSource } from "../auth/tokens";

export const SYNC_URL = "ws://127.0.0.1:1240";

/** The app and sync server one scenario run drives. */
export type ScenarioTarget = {
  /** App origin. Undefined keeps the Playwright config `baseURL`. */
  baseURL?: string;
  syncUrl: string;
};

export const HEAD_TARGET: ScenarioTarget = { syncUrl: SYNC_URL };
/** The base commit's app and sync server in a same-runner run (ADR-0027). */
export const BASE_TARGET: ScenarioTarget = {
  baseURL: "http://127.0.0.1:5181",
  syncUrl: "ws://127.0.0.1:1241",
};
export const STICKY_COUNT = 2000;
export const COLUMNS = 50;

export type PhaseName = "pan-100" | "zoom-sweep" | "pan-25" | "remote-pan" | "panel-remote";

/** The phases whose render times make the frame-time measure, as before ADR-0186. */
export const FRAME_PHASES: readonly PhaseName[] = ["pan-100", "zoom-sweep", "pan-25"];

/** The phases whose main-thread samples make the input latency and blocking time (ADR-0186). */
export const MAIN_THREAD_PHASES: readonly PhaseName[] = ["remote-pan", "panel-remote"];

/** Remote edits per second while the page pans in the main-thread phases. */
export const REMOTE_EDIT_RATE = 20;

export type PhaseSamples = MainThreadSamples & {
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
  /** The main-thread measures of the run (ADR-0186). */
  mainThread: MainThreadMetrics;
  /** The edits the second client made in the main-thread phases. */
  remoteEdits: number;
};

const PAN_MS = 4000;
const MAX_ZOOM_STEPS = 400;
const ZOOM_STEP = 10;

export function newCanvasId(prefix: string): string {
  return `${prefix}-${randomBytes(4).toString("hex")}`;
}

/**
 * Opens a canvas page with perf measures on and waits for the connection.
 * The Stickies panel stays shut, so only the panel phase draws its list (ADR-0186).
 */
export async function openCanvas(page: Page, canvasId: string): Promise<void> {
  await signIn(page, "alice", `/c/${canvasId}?perf=1`, { stickies: false });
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

/**
 * Starts the frame, input, and long task collectors in the page.
 * Each input event's latency runs from its time stamp to a task posted from the next animation frame,
 * which runs once that frame has painted. Events in one frame share that end, as Event Timing has it.
 */
async function startCollector(page: Page): Promise<void> {
  await page.evaluate(() => {
    performance.clearMeasures("canvas-render");
    const state = {
      intervals: [] as number[],
      last: 0,
      running: true,
      inputLatencies: [] as number[],
      longTasks: [] as number[],
      pending: null as number[] | null,
      stop: () => undefined as void,
    };
    (window as unknown as { __perf: typeof state }).__perf = state;
    const tick = (now: number) => {
      if (!state.running) return;
      if (state.last) state.intervals.push(now - state.last);
      state.last = now;
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
    const onInput = (event: Event) => {
      if (!state.running) return;
      if (!state.pending) {
        const batch: number[] = [];
        state.pending = batch;
        requestAnimationFrame(() => {
          state.pending = null;
          const channel = new MessageChannel();
          channel.port1.onmessage = () => {
            const now = performance.now();
            for (const stamp of batch) state.inputLatencies.push(now - stamp);
            channel.port1.close();
          };
          channel.port2.postMessage(0);
        });
      }
      state.pending.push(event.timeStamp);
    };
    const types = ["wheel", "pointerdown", "pointerup", "click", "keydown"];
    for (const type of types) window.addEventListener(type, onInput, { capture: true, passive: true });
    let observer: PerformanceObserver | null = null;
    try {
      observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) state.longTasks.push(entry.duration);
      });
      observer.observe({ type: "longtask" });
    } catch {
      observer = null;
    }
    state.stop = () => {
      for (const type of types) window.removeEventListener(type, onInput, { capture: true });
      if (observer) {
        for (const entry of observer.takeRecords()) state.longTasks.push(entry.duration);
        observer.disconnect();
      }
    };
  });
}

async function stopCollector(
  page: Page,
  name: PhaseName,
): Promise<PhaseSamples> {
  // Two frames let the latency of the last inputs land.
  await page.evaluate(
    () => new Promise<void>((resolve) => requestAnimationFrame(() => requestAnimationFrame(() => setTimeout(resolve, 0)))),
  );
  const data = await page.evaluate(() => {
    const state = (window as unknown as {
      __perf: { intervals: number[]; running: boolean; inputLatencies: number[]; longTasks: number[]; stop: () => void };
    }).__perf;
    state.running = false;
    state.stop();
    return {
      frameIntervals: state.intervals,
      renderDurations: performance
        .getEntriesByName("canvas-render")
        .map((entry) => entry.duration),
      inputLatencies: state.inputLatencies,
      longTasks: state.longTasks,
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

/** Whether the Stickies panel lists `count` stickies. */
function listed(count: number): boolean {
  return document.querySelectorAll('ul[aria-label="Stickies"] > li').length >= count;
}

function stickiesToggle(page: Page) {
  return page.getByRole("navigation", { name: "Panels" }).getByRole("button", { name: "Stickies", exact: true });
}

/** Waits until the page holds `count` stickies: the Stickies panel opens to count them, then shuts. */
async function waitForStickies(page: Page, count: number): Promise<void> {
  const toggle = stickiesToggle(page);
  await toggle.click();
  await page.waitForFunction(listed, count, { timeout: 60000 });
  await toggle.click();
  await page.waitForFunction(() => document.querySelector('ul[aria-label="Stickies"]') === null, undefined, {
    timeout: 60000,
  });
}

/**
 * Presses the Stickies button and gives the ms until the frame after the panel lists every sticky.
 * The press runs in the page, so the time holds the React render and the paint, and no driver round trip.
 */
async function openStickiesPanel(page: Page, count: number): Promise<number> {
  return page.evaluate(async (n) => {
    const button = Array.from(document.querySelectorAll<HTMLButtonElement>('nav[aria-label="Panels"] button')).find(
      (candidate) => candidate.textContent?.trim() === "Stickies",
    );
    if (!button) throw new Error("The Stickies button is missing");
    if (button.getAttribute("aria-expanded") === "true") throw new Error("The Stickies panel is open already");
    const start = performance.now();
    button.click();
    await new Promise<void>((resolve, reject) => {
      const deadline = start + 60000;
      const check = () => {
        if (document.querySelectorAll('ul[aria-label="Stickies"] > li').length >= n) {
          requestAnimationFrame(() => setTimeout(resolve, 0));
        } else if (performance.now() > deadline) {
          reject(new Error("The Stickies panel did not list every sticky"));
        } else {
          requestAnimationFrame(check);
        }
      };
      check();
    });
    return performance.now() - start;
  }, count);
}

/** Pans for `ms` while a second client edits the canvas `REMOTE_EDIT_RATE` times a second. */
async function panWithRemoteEdits(page: Page, target: ScenarioTarget, canvasId: string, ms: number): Promise<number> {
  const editor = await startRemoteEditor(
    { url: target.syncUrl, canvasId, token: createTokenSource("alice"), rate: REMOTE_EDIT_RATE },
    COLUMNS,
  );
  try {
    await panFor(page, ms);
  } catch (error) {
    await editor.stop().catch(() => 0);
    throw error;
  }
  // The count comes back once the server takes the last edit.
  return editor.stop();
}

/** Seeds 2,000 stickies while the page holds the canvas, then drives the five phases. */
export async function runScenario(
  browser: Browser,
  canvasId: string,
  target: ScenarioTarget = HEAD_TARGET,
): Promise<ScenarioResult> {
  const context = await browser.newContext({
    viewport: { width: 1280, height: 800 },
    ...(target.baseURL ? { baseURL: target.baseURL } : {}),
  });
  const page = await context.newPage();
  try {
    await openCanvas(page, canvasId);
    await seedCanvas({
      url: target.syncUrl,
      canvasId,
      count: STICKY_COUNT,
      columns: COLUMNS,
      token: createTokenSource("alice"),
    });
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

    // ADR-0186: a second client edits while the page pans, with the Stickies panel shut and then open.
    await zoomTo(page, 100, "in");
    let remoteEdits = 0;
    await startCollector(page);
    remoteEdits += await panWithRemoteEdits(page, target, canvasId, PAN_MS);
    phases.push(await stopCollector(page, "remote-pan"));

    await startCollector(page);
    const panelOpenMs = await openStickiesPanel(page, STICKY_COUNT);
    await page.mouse.move(box.x + box.width / 3, box.y + box.height / 2);
    remoteEdits += await panWithRemoteEdits(page, target, canvasId, PAN_MS);
    phases.push(await stopCollector(page, "panel-remote"));

    const measured = phases.filter((phase) => MAIN_THREAD_PHASES.includes(phase.name));
    const mainThread: MainThreadMetrics = {
      inputLatencyMs: inputLatency(measured),
      blockingTimeMs: blockingTime(measured),
      panelOpenMs,
    };
    return { renderer, calibrationMs, phases, mainThread, remoteEdits };
  } finally {
    await context.close();
  }
}
