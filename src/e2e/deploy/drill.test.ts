// 0000208: the restore drill proves each daily backup (ADR-0214).
// Stand-ins replace the PostgreSQL tools. The canvas checker runs for real with Yjs. `pnpm rehearse` runs the real tools.
import { spawnSync } from "node:child_process";
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, symlinkSync, utimesSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import * as Y from "yjs";

const server = path.resolve(import.meta.dirname, "../../../deploy/server");
const yjsFolder = path.dirname(realpathSync(createRequire(import.meta.url).resolve("yjs/package.json")));

const TOOLS = {
  initdb: '[ -z "$INITDB_FAIL" ]',
  pg_ctl: '[ -z "$PG_CTL_FAIL" ] || [ "$*" = "${*%start}" ]',
  // The dump named in RESTORE_FAIL does not restore.
  pg_restore: 'if [ -n "$RESTORE_FAIL" ]; then case "$*" in *"$RESTORE_FAIL"*) exit 1 ;; esac; fi',
  psql: [
    'for sql; do :; done',
    'case $sql in',
    '  "create database"*) ;;',
    '  *schema_migrations*) [ -z "$NO_MIGRATIONS" ] && echo "${MIGRATIONS:-12}" ;;',
    '  *"encode(state"*) cat "$STATES" ;;',
    '  *canvas_documents*) echo "${CANVASES:-2}" ;;',
    "  *\"from realm\"*) echo \"${REALMS:-1}\" ;;",
    '  *user_entity*) echo 3 ;;',
    "  *) exit 1 ;;",
    "esac",
  ].join("\n"),
  pg_dump: 'while [ "$1" != -f ]; do shift; done; [ -z "$DUMP_FAIL" ] && echo dump >"$2"',
  timeout: 'shift; exec "$@"',
};

let dir: string;
const at = (...parts: string[]) => path.join(dir, ...parts);
const record = () => readFileSync(at("backups", "T-drill.txt"), "utf8");

function hexOf(build: (doc: Y.Doc) => void): string {
  const doc = new Y.Doc();
  build(doc);
  return Buffer.from(Y.encodeStateAsUpdate(doc)).toString("hex");
}
const BOARD = hexOf((doc) => {
  doc.getMap("stickies").set("a", new Y.Map());
  doc.getMap("stickies").set("b", new Y.Map());
});

function env(settings: Record<string, string>) {
  return {
    PATH: `${at("bin")}:${process.env.PATH}`,
    TMPDIR: at("tmp"),
    STATES: at("states"),
    DRILL_CHECKER: at("drill", "check-canvases.mjs"),
    ...settings,
  };
}

function drill(states: string[], settings: Record<string, string> = {}) {
  writeFileSync(at("states"), states.map((line) => `${line}\n`).join(""));
  return spawnSync("sh", [path.join(server, "drill.sh"), at("canvas.part"), at("identity.part"), at("backups", "T-drill.txt")], {
    encoding: "utf8",
    env: env(settings),
  });
}

beforeEach(() => {
  dir = mkdtempSync(path.join(tmpdir(), "es-drill-"));
  for (const name of ["bin", "backups", "tmp", "drill/node_modules"]) mkdirSync(at(name), { recursive: true });
  for (const [name, body] of Object.entries(TOOLS)) {
    writeFileSync(at("bin", name), `#!/bin/sh\n${body}\n`);
    chmodSync(at("bin", name), 0o755);
  }
  // The image installs Yjs beside the checker, so the test does the same.
  copyFileSync(path.join(server, "check-canvases.mjs"), at("drill", "check-canvases.mjs"));
  symlinkSync(yjsFolder, at("drill", "node_modules", "yjs"));
});
afterEach(() => rmSync(dir, { recursive: true, force: true }));

describe("0000208 the restore drill", () => {
  it("passes a backup whose dumps restore and whose canvases load, and records the counts", () => {
    const { status, stderr } = drill([`board-a ${BOARD}`, `board-b ${hexOf(() => {})}`]);
    expect(stderr).toBe("");
    expect(status).toBe(0);
    expect(record()).toMatch(/^result=passed\nmigrations=12\ncanvases=2\nstickies=2\nusers=3\nchecked_at=\S+Z\n$/);
    // The scratch server goes away afterwards.
    expect(readdirSync(at("tmp"))).toEqual([]);
  });

  it.each([
    ["the scratch server cannot be created", { INITDB_FAIL: "1" }, "the scratch server could not be created"],
    ["the scratch server does not start", { PG_CTL_FAIL: "1" }, "the scratch server did not start"],
    ["the canvas dump does not restore", { RESTORE_FAIL: "canvas.part" }, "the canvas dump does not restore"],
    ["the identity dump does not restore", { RESTORE_FAIL: "identity.part" }, "the identity dump does not restore"],
    ["the canvas dump has no migrations", { MIGRATIONS: "0" }, "the canvas dump has no migrations"],
    ["the canvas dump has no migrations table", { NO_MIGRATIONS: "1" }, "the canvas dump has no migrations table"],
    ["the realm is missing", { REALMS: "0" }, "the identity dump holds no eventstorming realm"],
    ["the checker misses a canvas", { CANVASES: "3" }, "the checker loaded a different number of canvases than the dump holds"],
  ])("fails when %s, and names the reason", (_name, settings, reason) => {
    const { status, stderr } = drill([`board-a ${BOARD}`, `board-b ${BOARD}`], settings);
    expect(status).not.toBe(0);
    expect(stderr).toContain(reason);
    expect(record()).toContain(`result=failed\nreason=${reason}\n`);
    expect(readdirSync(at("tmp"))).toEqual([]);
  });

  it.each([
    ["a state that is not Yjs", "0105deadbeef", "canvas board-b does not load: Unexpected end of array"],
    ["a state that is not hex", "zz", "canvas board-b does not load: the state is empty or not hex"],
    ["an empty state", "", "canvas board-b does not load: the state is empty or not hex"],
  ])("fails on %s, and names the canvas", (_name, state, reason) => {
    const { status } = drill([`board-a ${BOARD}`, `board-b ${state}`]);
    expect(status).not.toBe(0);
    expect(record()).toContain(`reason=${reason}`);
  });

  it("fails on a state that misses parts it refers to", () => {
    const doc = new Y.Doc();
    doc.getMap("stickies").set("a", new Y.Map());
    const before = Y.encodeStateVector(doc);
    doc.getMap("stickies").set("b", new Y.Map());
    // Only the second change, without the first that it builds on.
    const partial = Buffer.from(Y.encodeStateAsUpdate(doc, before)).toString("hex");
    const { status } = drill([`board-a ${partial}`], { CANVASES: "1" });
    expect(status).not.toBe(0);
    expect(record()).toContain("reason=canvas board-a does not load: the state misses parts");
  });

  it("leaves no half-written record", () => {
    drill([`board-a ${BOARD}`], { CANVASES: "1" });
    expect(readdirSync(at("backups"))).toEqual(["T-drill.txt"]);
  });
});

describe("0000208 the daily backup with its drill", () => {
  function backup(settings: Record<string, string> = {}) {
    return spawnSync("sh", [path.join(server, "backup.sh"), "now"], {
      encoding: "utf8",
      env: env({ BACKUPS: at("backups"), DRILL: path.join(server, "drill.sh"), KEEP_DAYS: "14", CANVAS_DB_PASSWORD: "x", IDENTITY_DB_PASSWORD: "x", ...settings }),
    });
  }

  it("names the backup only after its drill, and prints only its name", () => {
    writeFileSync(at("states"), `board-a ${BOARD}\n`);
    const { status, stdout, stderr } = backup({ CANVASES: "1" });
    expect(status).toBe(0);
    const stamp = stdout.trim();
    expect(stamp).toMatch(/^\d{8}T\d{6}Z$/);
    expect(stderr).toContain("restore drill passed");
    expect(readdirSync(at("backups")).sort()).toEqual([`${stamp}-canvas.dump`, `${stamp}-drill.txt`, `${stamp}-identity.dump`]);
    expect(readFileSync(at("backups", `${stamp}-drill.txt`), "utf8")).toMatch(/^result=passed\n/);
  });

  it("keeps a backup whose drill failed, records the failure, and ends with 3", () => {
    writeFileSync(at("states"), "board-a 00\n");
    const { status, stdout } = backup({ CANVASES: "1" });
    expect(status).toBe(3);
    const stamp = stdout.trim();
    expect(existsSync(at("backups", `${stamp}-canvas.dump`))).toBe(true);
    expect(readFileSync(at("backups", `${stamp}-drill.txt`), "utf8")).toMatch(/^result=failed\n/);
  });

  it("ends with another code when the save fails, so the loop tries again in an hour", () => {
    const { status } = backup({ DUMP_FAIL: "1" });
    expect(status).not.toBe(0);
    expect(status).not.toBe(3);
  });

  it("removes drill records with their backups after the days kept", () => {
    const old = Date.now() / 1000 - 15 * 86400;
    for (const name of ["20261201T030000Z-canvas.dump", "20261201T030000Z-identity.dump", "20261201T030000Z-drill.txt"]) {
      writeFileSync(at("backups", name), "old");
      utimesSync(at("backups", name), old, old);
    }
    writeFileSync(at("states"), `board-a ${BOARD}\n`);
    const { stdout } = backup({ CANVASES: "1" });
    expect(readdirSync(at("backups")).filter((name) => name.startsWith("20261201"))).toEqual([]);
    expect(readdirSync(at("backups"))).toHaveLength(3);
    expect(stdout.trim()).not.toBe("");
  });
});
