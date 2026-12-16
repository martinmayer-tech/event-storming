// 0000124 REQ-001 AC-1: people and agents on one canvas, with a latency and convergence report (ADR-0139).
import { mkdirSync, writeFileSync } from "node:fs";
import { randomBytes } from "node:crypto";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { createTokenSource } from "../auth/tokens";
import { LOAD_AGENTS, LOAD_PEOPLE, LOAD_ROUNDS, renderLoadMarkdown, runLoad } from "./load";

const REPORT_DIR = path.resolve(import.meta.dirname, "../perf-report");

/** Reads a whole number from the environment, or the default when unset. */
function sizeFrom(name: string, fallback: number): number {
  const raw = process.env[name];
  return raw === undefined || raw === "" ? fallback : Number(raw);
}

test("canvas load: people and agents converge on one canvas", async () => {
  const report = await runLoad({
    url: "ws://127.0.0.1:1242",
    apiUrl: "http://127.0.0.1:1242",
    canvasId: `load-${randomBytes(5).toString("hex")}`,
    token: createTokenSource("alice"),
    people: sizeFrom("LOAD_PEOPLE", LOAD_PEOPLE),
    agents: sizeFrom("LOAD_AGENTS", LOAD_AGENTS),
    rounds: sizeFrom("LOAD_ROUNDS", LOAD_ROUNDS),
  });
  mkdirSync(REPORT_DIR, { recursive: true });
  writeFileSync(path.join(REPORT_DIR, "load-report.json"), `${JSON.stringify(report, null, 2)}\n`);
  const markdown = renderLoadMarkdown(report);
  writeFileSync(path.join(REPORT_DIR, "load-report.md"), markdown);
  console.log(markdown);
  expect(report.mismatches, "copies that differ from GET /stickies").toBe(0);
  expect(report.pass).toBe(true);
});
