// 0000059 REQ-002: each component coverage doc adds up and lists every test file (ADR-0075).
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");
const SKIP_DIRS = new Set(["node_modules", "dist", "test-results", "tests-verify", "playwright-report"]);
const TEST_FILE = /\.(test\.tsx?|spec\.ts|perf\.ts)$/;
const FILE_CELL = /^`(src\/[^`]+)`$/;

function cells(row: string): string[] {
  return row.split("|").slice(1, -1).map((cell) => cell.trim());
}

/** Splits Markdown into tables, each a list of rows that start with a pipe. */
function tables(text: string): string[][] {
  const found: string[][] = [];
  let current: string[] = [];
  for (const line of text.split("\n")) {
    if (line.startsWith("|")) {
      current.push(line);
    } else if (current.length > 0) {
      found.push(current);
      current = [];
    }
  }
  if (current.length > 0) found.push(current);
  return found;
}

/** The leading whole number of a cell, as in "100, one per seed". */
function leadingNumber(cell: string | undefined): number | undefined {
  const match = /^(\d+)\b/.exec(cell ?? "");
  return match ? Number(match[1]) : undefined;
}

/** Returns one message per broken rule. An empty list means the doc adds up. */
function checkCoverageDoc(doc: string, text: string, testFiles: string[]): string[] {
  const problems: string[] = [];
  const totals: number[] = [];
  const listed = new Set<string>();
  let unit: number | undefined;
  let integration: number | undefined;

  for (const table of tables(text)) {
    let sum = 0;
    let fileRows = 0;
    let total: number | undefined;
    for (const row of table) {
      const [first, second, third] = cells(row);
      const file = FILE_CELL.exec(first ?? "")?.[1];
      if (file !== undefined) {
        listed.add(file);
        const count = leadingNumber(second);
        if (count !== undefined) {
          sum += count;
          fileRows += 1;
        }
      } else if (first === "Total") {
        total = leadingNumber(second);
        const split = /^(\d+) unit, (\d+) integration$/.exec(third ?? "");
        if (split) {
          unit = Number(split[1]);
          integration = Number(split[2]);
        }
      } else if (first === "Unit") {
        unit = leadingNumber(second);
      } else if (first === "Integration") {
        integration = leadingNumber(second);
      }
    }
    if (total !== undefined) {
      totals.push(total);
      if (fileRows > 0 && sum !== total) {
        problems.push(`${doc}: file rows sum to ${sum}, and the Total row reads ${total}`);
      }
    }
  }

  if (totals.length === 0) {
    problems.push(`${doc}: no Total row`);
  } else if (unit !== undefined && integration !== undefined && unit + integration !== totals[0]) {
    problems.push(`${doc}: Unit ${unit} plus Integration ${integration} make ${unit + integration}, and the Total reads ${totals[0]}`);
  }

  for (const file of testFiles) {
    if (!listed.has(file)) problems.push(`${doc}: no row for ${file}`);
  }
  return problems;
}

/** Lists the test files under a component, as repo-relative paths. */
function testFilesUnder(component: string): string[] {
  const found: string[] = [];
  const walk = (dir: string): void => {
    for (const entry of readdirSync(path.join(repoRoot, dir), { withFileTypes: true })) {
      const rel = `${dir}/${entry.name}`;
      if (entry.isDirectory()) {
        if (!SKIP_DIRS.has(entry.name)) walk(rel);
      } else if (TEST_FILE.test(entry.name)) {
        found.push(rel);
      }
    }
  };
  walk(`src/${component}`);
  return found.sort();
}

const DRIFTED = [
  "| File | Tests |",
  "|------|-------|",
  "| `src/x/test/a.test.ts` | 20 |",
  "| `src/x/test/b.test.ts` | 21 |",
  "| Total | 35 |",
  "",
  "| Kind | Cases |",
  "|------|-------|",
  "| Unit | 30 |",
  "| Integration | 4, in `b.test.ts` |",
].join("\n");

describe("0000059 REQ-002 coverage count guard (ADR-0075)", () => {
  it("AC-1: a Total that disagrees with its rows fails and names both numbers", () => {
    const problems = checkCoverageDoc("x", DRIFTED, ["src/x/test/a.test.ts", "src/x/test/b.test.ts"]);
    expect(problems).toContain("x: file rows sum to 41, and the Total row reads 35");
  });

  it("AC-1: a split that disagrees with the Total fails", () => {
    const problems = checkCoverageDoc("x", DRIFTED, []);
    expect(problems).toContain("x: Unit 30 plus Integration 4 make 34, and the Total reads 35");
  });

  it("AC-1: a test file with no row fails and names the file", () => {
    const fixed = DRIFTED.replace("| Total | 35 |", "| Total | 41 |").replace("| Unit | 30 |", "| Unit | 37 |");
    expect(checkCoverageDoc("x", fixed, ["src/x/test/a.test.ts", "src/x/test/c.test.ts"])).toEqual([
      "x: no row for src/x/test/c.test.ts",
    ]);
  });

  it("AC-1: a doc with no Total row fails", () => {
    expect(checkCoverageDoc("x", "| File | Tests |\n|---|---|\n| `src/x/a.test.ts` | 2 |", [])).toEqual(["x: no Total row"]);
  });

  it("AC-1: a leading number counts, and an inline split in the Total row counts", () => {
    const text = "| File | Tests |\n|---|---|\n| `src/x/a.test.ts` | 100, one per seed |\n| Total | 100 | 90 unit, 9 integration |";
    expect(checkCoverageDoc("x", text, [])).toEqual(["x: Unit 90 plus Integration 9 make 99, and the Total reads 100"]);
  });

  it("AC-2: every component coverage doc adds up and lists every test file", () => {
    const components = readdirSync(path.join(repoRoot, "src"), { withFileTypes: true })
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
    expect(components.length).toBeGreaterThanOrEqual(5);
    const problems = components.flatMap((component) => {
      const doc = `src/${component}/docs/test-coverage.md`;
      const text = readFileSync(path.join(repoRoot, doc), "utf8");
      return checkCoverageDoc(doc, text, testFilesUnder(component));
    });
    expect(problems).toEqual([]);
  });
});
