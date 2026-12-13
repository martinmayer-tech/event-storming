// 0000100 REQ-001: the API index states the address the sync server binds (ADR-0116).
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const repoRoot = path.resolve(import.meta.dirname, "../../..");

function read(file: string): string {
  return readFileSync(path.join(repoRoot, file), "utf8");
}

/** The host and default port that `src/main.ts` passes to `createSyncServer`. */
function boundAddress(mainSource: string): string {
  const host = /\bhost:\s*"([^"]+)"/.exec(mainSource)?.[1];
  const port = /process\.env\.PORT\s*\?\?\s*(\d+)/.exec(mainSource)?.[1];
  if (!host || !port) throw new Error("src/main.ts names no host or default port");
  return `${host}:${port}`;
}

/** Every address the API index says the server listens on. */
function statedAddresses(indexText: string): string[] {
  return [...indexText.matchAll(/listens on `([^`]+)`/g)].map((match) => match[1] ?? "");
}

describe("0000100 REQ-001 API index listen host (ADR-0116)", () => {
  it("AC-1: the API index states the host and port src/main.ts binds", () => {
    const bound = boundAddress(read("src/sync-server/src/main.ts"));
    expect(bound).toBe("0.0.0.0:1234");
    expect(statedAddresses(read("docs/api-index.md"))).toEqual([bound]);
    expect(statedAddresses("The server listens on `127.0.0.1:1234`.")).not.toEqual([bound]);
  });
});
