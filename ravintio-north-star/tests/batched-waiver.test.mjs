// req-001-batched-waiver: a dated "Human waiver: Batched markers" line turns check 11
// findings into warnings. Every other check still fails the log (feature 0000170).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { PACK, runScript, tempDir } from "./helpers.mjs";

// The 0000029 fixture with its three GREEN lines moved to one time, so check 11 fires.
function batchedLog(t, extra = "") {
  const text = readFileSync(join(PACK, "tests/fixtures/0000029-build-log.md"), "utf8")
    .replace("GREEN: U1-job (code, 2026-12-06T04:12:16Z)", "GREEN: U1-job (code, 2026-12-06T04:13:27Z)")
    .replace("GREEN: U2-copy (code, 2026-12-06T04:12:41Z)", "GREEN: U2-copy (code, 2026-12-06T04:13:27Z)");
  const log = join(tempDir(t), "build-log.md");
  writeFileSync(log, text + extra);
  return log;
}

const check = (log) => runScript("scripts/build-log-check.mjs", [log]);

test("req-001-batched-waiver: batched markers fail with no waiver", (t) => {
  const r = check(batchedLog(t));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /✖ Batched markers: 3 units share the time 2026-12-06T04:13:27Z/);
});

test("req-001-batched-waiver: a dated waiver with a reason turns the finding into a warning", (t) => {
  const r = check(batchedLog(t, "- Human waiver: Batched markers, 2026-12-27, the human approved it in chat\n"));
  assert.equal(r.status, 0, r.stdout);
  assert.match(r.stdout, /⚠ waived by a human: Batched markers: 3 units share/);
  assert.match(r.stdout, /build-log-check: clean/);
});

test("req-001-batched-waiver: a waiver with no reason is a finding", (t) => {
  const r = check(batchedLog(t, "- Human waiver: Batched markers, 2026-12-27\n"));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /✖ Human waiver: needs a date and a reason/);
});

test("req-001-batched-waiver: a waiver with a bad date is a finding", (t) => {
  const r = check(batchedLog(t, "- Human waiver: Batched markers, yesterday, approved in chat\n"));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /✖ Human waiver: needs a date and a reason/);
});

test("req-001-batched-waiver: a waiver inside a code fence does not count", (t) => {
  const r = check(batchedLog(t, "```\n- Human waiver: Batched markers, 2026-12-27, an example\n```\n"));
  assert.equal(r.status, 1, r.stdout);
  assert.match(r.stdout, /✖ Batched markers/);
});
