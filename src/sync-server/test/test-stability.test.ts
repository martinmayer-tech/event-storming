// 0000143 REQ-001 AC-2: database hooks and tests survive machine pauses (ADR-0160).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const packageDir = path.resolve(import.meta.dirname, "..");
const read = (file: string): string => readFileSync(path.join(packageDir, file), "utf8");

describe("0000143 REQ-001 stable database tests (ADR-0160)", () => {
  it("AC-2: tests and hooks allow 30 s, and the reset drops every table in one statement", () => {
    const config = read("vitest.config.ts");
    expect(/testTimeout:\s*(\d+)/.exec(config)?.[1]).toBe("30000");
    expect(/hookTimeout:\s*(\d+)/.exec(config)?.[1]).toBe("30000");
    const reset = read("test/pg.ts");
    const body = reset.slice(reset.indexOf("export async function resetDatabase"));
    expect(body.match(/drop table/g)).toHaveLength(1);
  });
});
