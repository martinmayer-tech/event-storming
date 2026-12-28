import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { ConfigError, parseConfig } from "../src/config";
import {
  childEnv,
  MAIN_PATH,
  PACKAGE_DIR,
  RecordingStdioTransport,
  resultText,
  startHarness,
  type Harness,
} from "./harness";

const TOKEN = "esa_abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQ";
const UNKNOWN_STICKY = "00000000-0000-4000-8000-000000000000";

function configError(env: Record<string, string | undefined>): ConfigError {
  try {
    parseConfig(env);
  } catch (error) {
    if (error instanceof ConfigError) return error;
    throw error;
  }
  throw new Error("parseConfig accepted the env");
}

/** Counts how often `needle` occurs in `haystack`. */
function occurrences(haystack: string, needle: string): number {
  return haystack.split(needle).length - 1;
}

interface Exit {
  code: number | null;
  stderr: string;
  stdout: string;
  elapsedMs: number;
}

const PROBE_PATH = new URL("./fixtures/module-probe.mjs", import.meta.url).href;

function runMain(env: Record<string, string>, imports: string[] = []): Promise<Exit> {
  const started = Date.now();
  const preload = imports.flatMap((specifier) => ["--import", specifier]);
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [...preload, "--import", "tsx", MAIN_PATH], {
      cwd: PACKAGE_DIR,
      env: childEnv(env),
      stdio: "pipe",
    });
    let stdout = "";
    let stderr = "";
    child.stdout.setEncoding("utf8").on("data", (chunk: string) => (stdout += chunk));
    child.stderr.setEncoding("utf8").on("data", (chunk: string) => (stderr += chunk));
    child.on("error", reject);
    child.on("close", (code) => resolve({ code, stderr, stdout, elapsedMs: Date.now() - started }));
    // The process must stop before it reads stdin, so stdin stays open here.
  });
}

describe("req-001-mcp-sticky-tools: config", () => {
  it("security finding S-002: allows http only for a loopback host", () => {
    for (const url of ["http://localhost:1234", "http://127.0.0.1:1234", "http://[::1]:1234"]) {
      expect(parseConfig({ EVENT_STORMING_URL: url, EVENT_STORMING_CANVAS: "a", EVENT_STORMING_TOKEN: TOKEN }).url).toBe(url);
    }
  });

  it("reads the three variables and defaults the URL to http://localhost:1234", () => {
    expect(parseConfig({ EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: TOKEN })).toEqual({
      url: "http://localhost:1234",
      canvas: "team-board",
      token: TOKEN,
    });
    expect(
      parseConfig({
        EVENT_STORMING_URL: "https://es.example.com/",
        EVENT_STORMING_CANVAS: "a",
        EVENT_STORMING_TOKEN: "t",
      }).url,
    ).toBe("https://es.example.com");
  });

  it.each([
    [{ EVENT_STORMING_CANVAS: "team-board" }, "EVENT_STORMING_TOKEN is missing"],
    [{ EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: "" }, "EVENT_STORMING_TOKEN is missing"],
    [
      { EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: "x".repeat(8193) },
      "EVENT_STORMING_TOKEN is invalid",
    ],
    // ADR-0194: the canvas is optional, so a config with no canvas parses (see board-tools.test.ts).
    [{ EVENT_STORMING_CANVAS: "Bad_Id", EVENT_STORMING_TOKEN: TOKEN }, "EVENT_STORMING_CANVAS is invalid"],
    [{ EVENT_STORMING_CANVAS: "a".repeat(65), EVENT_STORMING_TOKEN: TOKEN }, "EVENT_STORMING_CANVAS is invalid"],
    [
      { EVENT_STORMING_URL: "ftp://example.com", EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: TOKEN },
      "EVENT_STORMING_URL is invalid",
    ],
    [
      { EVENT_STORMING_URL: "not a url", EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: TOKEN },
      "EVENT_STORMING_URL is invalid",
    ],
    [
      { EVENT_STORMING_URL: "http://es.example.com", EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: TOKEN },
      "EVENT_STORMING_URL is invalid",
    ],
    // 0000115 REQ-001 AC-1: a query, fragment, or user info breaks every call, so the check refuses it (ADR-0131).
    ...["http://localhost:1234?v=1", "http://localhost:1234#x", "https://es.example.com/#", "https://u:p@es.example.com"].map(
      (url): [Record<string, string>, string] => [
        { EVENT_STORMING_URL: url, EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: TOKEN },
        "EVENT_STORMING_URL is invalid",
      ],
    ),
    [
      {
        EVENT_STORMING_CANVAS: "team-board",
        EVENT_STORMING_TOKEN: TOKEN,
        EVENT_STORMING_OIDC_ISSUER: "https://id.example.com/realms/es?x=1",
        EVENT_STORMING_OIDC_CLIENT_ID: "web",
        EVENT_STORMING_REFRESH_TOKEN: TOKEN,
      },
      "EVENT_STORMING_OIDC_ISSUER is invalid",
    ],
    [{ EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: "esa_bad\nvalue" }, "EVENT_STORMING_TOKEN is invalid"],
    [{ EVENT_STORMING_CANVAS: "team-board", EVENT_STORMING_TOKEN: "esa_bad value" }, "EVENT_STORMING_TOKEN is invalid"],
  ])("refuses %j with a message that names the variable only", (env, message) => {
    const error = configError(env);
    expect(error.message).toBe(message);
    for (const value of Object.values(env)) {
      if (value && value.length > 0) expect(error.message).not.toContain(value);
    }
  });

  it("accepts a token of 8,192 characters", () => {
    const token = "x".repeat(8192);
    expect(parseConfig({ EVENT_STORMING_CANVAS: "a", EVENT_STORMING_TOKEN: token }).token).toBe(token);
  });
});

describe("req-001-mcp-sticky-tools: AC-3 config errors stop the start and the token never leaks", () => {
  let h: Harness;

  beforeAll(async () => {
    h = await startHarness();
    // 0000034 REQ-002: one untimed start fills the tsx transform cache, so the 2 s checks time a warm start (ADR-0048).
    const warm = await runMain({ EVENT_STORMING_CANVAS: "team-board" });
    expect(warm.code).toBe(1);
  });

  afterAll(async () => {
    await h?.stop();
  });

  it("0000034 REQ-001 AC-1: a config error loads no MCP SDK or server module", async () => {
    const dir = mkdtempSync(join(tmpdir(), "mcp-probe-"));
    const file = join(dir, "modules.txt");
    try {
      const exit = await runMain({ EVENT_STORMING_CANVAS: "team-board", MODULE_PROBE_FILE: file }, [PROBE_PATH]);
      expect(exit.code).toBe(1);
      const loaded = readFileSync(file, "utf8").split("\n").filter(Boolean);
      expect(loaded.some((url) => url.endsWith("/src/config.ts"))).toBe(true);
      expect(loaded.filter((url) => url.includes("@modelcontextprotocol"))).toEqual([]);
      expect(loaded.filter((url) => /\/src\/(server|apiClient|tokenSource|log)\.ts$/.test(url))).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("AC-3: a missing token exits with code 1 within 2 s and stderr names the variable", async () => {
    const exit = await runMain({ EVENT_STORMING_CANVAS: "team-board" });
    expect(exit.code).toBe(1);
    expect(exit.elapsedMs).toBeLessThan(2000);
    expect(exit.stderr).toBe("EVENT_STORMING_TOKEN is missing\n");
    expect(exit.stdout).toBe("");
  });

  it("AC-3: a bad canvas exits with code 1 within 2 s and stderr names the variable, not the value", async () => {
    const exit = await runMain({ EVENT_STORMING_CANVAS: "Bad_Id", EVENT_STORMING_TOKEN: TOKEN });
    expect(exit.code).toBe(1);
    expect(exit.elapsedMs).toBeLessThan(2000);
    expect(exit.stderr).toBe("EVENT_STORMING_CANVAS is invalid\n");
    expect(exit.stderr).not.toContain("Bad_Id");
    expect(exit.stderr).not.toContain(TOKEN);
    expect(exit.stdout).toBe("");
  });

  it("AC-3: stdout, stderr, and every tool result hold the token 0 times over every sticky tool", async () => {
    const canvas = h.fresh("sentinel");
    await h.claim(canvas);
    // The sentinel is a real editor token, so calls succeed as well as fail.
    const sentinel = await h.issue(canvas, "editor");
    const results: CallToolResult[] = [];
    const transports: RecordingStdioTransport[] = [];

    async function session(url: string, run: (call: (name: string, args?: object) => Promise<CallToolResult>) => Promise<void>) {
      const transport = new RecordingStdioTransport(process.execPath, ["--import", "tsx", MAIN_PATH], childEnv({
        EVENT_STORMING_URL: url,
        EVENT_STORMING_CANVAS: canvas,
        EVENT_STORMING_TOKEN: sentinel,
      }));
      transports.push(transport);
      const client = new Client({ name: "sentinel-scan", version: "0.0.0" });
      await client.connect(transport);
      const call = async (name: string, args: object = {}) => {
        const result = (await client.callTool({ name, arguments: { ...args } })) as CallToolResult;
        results.push(result);
        return result;
      };
      await run(call);
      await client.close();
    }

    await session(h.baseUrl, async (call) => {
      const added = await call("add_sticky", { text: "Order placed", x: 1, y: 2 });
      expect(added.isError).toBeFalsy();
      const id = (added.structuredContent as { id: string }).id;
      expect((await call("list_stickies")).isError).toBeFalsy();
      expect((await call("get_sticky", { id })).isError).toBeFalsy();
      expect((await call("update_sticky", { id, x: 5 })).isError).toBeFalsy();
      expect((await call("delete_sticky", { id })).isError).toBeFalsy();
      expect(resultText(await call("get_sticky", { id }))).toBe("404 sticky-not-found");
      expect(resultText(await call("delete_sticky", { id: UNKNOWN_STICKY }))).toBe("404 sticky-not-found");
      expect((await call("update_sticky", { id })).isError).toBe(true);
      expect((await call("add_sticky", { text: "x".repeat(501), x: 0, y: 0 })).isError).toBe(true);
    });
    // 0000186: a closed port now stops the start, as the server finds no sync server (ADR-0196).
    // The tools still answer 0 unreachable when the server goes away later (api-client.test.ts).
    const closed = await runMain({ EVENT_STORMING_URL: "http://127.0.0.1:1", EVENT_STORMING_CANVAS: canvas, EVENT_STORMING_TOKEN: sentinel });
    expect(closed.code).toBe(1);
    expect(closed.stderr).toContain("http://127.0.0.1:1/health");
    expect(occurrences(closed.stderr + closed.stdout, sentinel)).toBe(0);

    expect(results).toHaveLength(9);
    for (const transport of transports) {
      expect(transport.badLines).toEqual([]);
      expect(transport.stdout.length).toBeGreaterThan(0);
      expect(occurrences(transport.stdout, sentinel)).toBe(0);
      expect(occurrences(transport.stderr, sentinel)).toBe(0);
    }
    expect(occurrences(JSON.stringify(results), sentinel)).toBe(0);
    // The failures reached the log, which names the canvas and the code.
    expect(transports[0]?.stderr).toContain("sticky-not-found");
    expect(transports[0]?.stderr).toContain(canvas);
  });
});
