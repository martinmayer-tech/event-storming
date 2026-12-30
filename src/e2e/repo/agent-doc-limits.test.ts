// 0000101 REQ-001: the agent docs state the chat rate limit per token (ADR-0117).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

function read(file: string): string {
  return readFileSync(path.join(repoRoot, file), "utf8");
}

/** The numeric value of `export const NAME = …;` in a source file. */
function constant(source: string, name: string): number {
  const raw = new RegExp(`export const ${name} = ([0-9_ *]+);`).exec(source)?.[1];
  if (!raw) throw new Error(`no constant ${name}`);
  return raw
    .split("*")
    .map((part) => Number(part.trim().replaceAll("_", "")))
    .reduce((product, factor) => product * factor, 1);
}

describe("0000101 REQ-001 token rate limit doc (ADR-0117)", () => {
  it("AC-1: the agent guide and README state the chat limit per token", () => {
    const chat = read("src/sync-server/src/proximityChat.ts");
    const limit = constant(chat, "CHAT_RATE_LIMIT");
    const windowSeconds = constant(chat, "CHAT_RATE_WINDOW_MS") / 1000;
    const claim = `${limit} messages per ${windowSeconds} s per token`;
    for (const doc of ["docs/agent-api.md", "README.md"]) {
      const text = read(doc);
      expect(text, doc).toContain(claim);
      expect(text, doc).not.toContain("sets no rate limit per token");
    }
  });
});

describe("0000102 REQ-001 MCP agent token expiry doc (ADR-0118)", () => {
  it("AC-1: the MCP guide states the agent token expiry", () => {
    const tokens = read("src/sync-server/src/agentTokens.ts");
    // 0000191 (ADR-0197): the expiry counts in hours, with 7 days as the default and 12 months at most.
    const days = constant(tokens, "DEFAULT_EXPIRES_IN_HOURS") / 24;
    const months = constant(tokens, "MAX_EXPIRES_IN_HOURS") / 730;
    const guide = read("docs/agent-mcp.md");
    expect(guide).toContain(`${days} days by default, ${months} months at most`);
    expect(guide).not.toMatch(/agent token never expires/i);
  });
});

describe("0000103 REQ-001 progress body limit doc (ADR-0119)", () => {
  it("AC-1: the agent guide and the OpenAPI intro state the progress body cap", () => {
    const bytes = constant(read("src/sync-server/src/tutorialProgress.ts"), "MAX_PROGRESS_BODY_BYTES");
    const guide = read("docs/agent-api.md");
    expect(guide).toContain(`| Tutorial progress body | ${bytes.toLocaleString("en-GB")} bytes |`);
    expect(guide).toMatch(new RegExp(`body-too-large\` \\|[^\\n]*${bytes.toLocaleString("en-GB")}`));
    const intro = read("src/sync-server/docs/openapi.yaml").split("\npaths:")[0] ?? "";
    expect(intro).toContain(`${bytes} bytes`);
  });
});
