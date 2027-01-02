import { spawn, type ChildProcess } from "node:child_process";
import { fileURLToPath } from "node:url";
import { HocuspocusProvider } from "@hocuspocus/provider";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport.js";
import type { CallToolResult, JSONRPCMessage } from "@modelcontextprotocol/sdk/types.js";
import { createSyncServer, type Person, type SyncServer, type SyncServerOptions, type TeamDirectory } from "@event-storming/sync-server";
import { createTestKeys, TEST_ORIGIN, type TestKeys, type TestUser } from "@event-storming/sync-server/testing";
import { startFakeProximityService } from "@event-storming/sync-server/testing/proximity";
import { createApiClient } from "../src/apiClient";
import type { Config } from "../src/config";
import type { LogEvent } from "../src/log";
import { createMcpServer } from "../src/server";

export const PACKAGE_DIR = fileURLToPath(new URL("..", import.meta.url));
export const MAIN_PATH = fileURLToPath(new URL("../src/main.ts", import.meta.url));

const owner: TestUser = { sub: "owner-sub", email: "owner@example.com", emailVerified: true };

/** The owner as the team directory knows them: a team Owner, so they may issue team tokens (ADR-0194). */
const ownerPerson: Person = {
  id: owner.sub,
  username: "owner",
  email: owner.email ?? null,
  emailVerified: true,
  firstName: "Olive",
  lastName: "Owner",
  enabled: true,
  role: "owner",
};

/** A team directory that knows the owner only. The team token routes read nothing else. */
function ownerOnlyDirectory(): TeamDirectory {
  const refuse = async (): Promise<never> => {
    throw new Error("the test directory is read-only");
  };
  return {
    list: async () => [{ ...ownerPerson }],
    get: async (id) => (id === ownerPerson.id ? { ...ownerPerson } : null),
    findByEmail: async (email) => (email === ownerPerson.email ? { ...ownerPerson } : null),
    findByUsername: async (username) => (username === ownerPerson.username ? { ...ownerPerson } : null),
    setSetupPending: refuse,
    create: refuse,
    update: refuse,
    setRole: refuse,
    setEnabled: refuse,
    endSessions: refuse,
    sendSetupEmail: refuse,
    sendVerifyEmail: refuse,
    delete: refuse,
  };
}

export function waitForSynced(provider: HocuspocusProvider, timeoutMs = 3000): Promise<void> {
  return new Promise((resolve, reject) => {
    if (provider.isSynced) {
      resolve();
      return;
    }
    const timer = setTimeout(() => reject(new Error("provider did not sync")), timeoutMs);
    provider.on("synced", () => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export function percentile(samples: number[], p: number): number {
  const sorted = [...samples].sort((a, b) => a - b);
  return sorted[Math.min(sorted.length - 1, Math.ceil((p / 100) * sorted.length) - 1)] ?? NaN;
}

/** The text of the first content block of a tool result. */
export function resultText(result: CallToolResult): string {
  const first = result.content[0];
  return first?.type === "text" ? first.text : "";
}

export interface McpLink {
  client: Client;
  /** Every log event the MCP server wrote. */
  logs: LogEvent[];
  /** Calls one tool and returns its result. */
  call: (name: string, args?: Record<string, unknown>) => Promise<CallToolResult>;
  close: () => Promise<void>;
}

export interface Harness {
  server: SyncServer;
  /** The HTTP base URL of the sync server. */
  baseUrl: string;
  /** The number of HTTP requests that MCP servers from `link` have sent. */
  requestCount: () => number;
  /** Returns a fresh canvas id with the given prefix. */
  fresh: (prefix: string) => string;
  /** The owner opens the canvas, which claims it. The Yjs provider stays connected. */
  claim: (canvasId: string) => Promise<HocuspocusProvider>;
  /** The owner issues an agent token and returns its secret. */
  issue: (canvasId: string, role: "editor" | "viewer") => Promise<string>;
  /** The owner, a team Owner, issues a team agent token and returns its secret (ADR-0194). */
  issueTeam: (role: "editor" | "viewer") => Promise<string>;
  /**
   * Links an SDK client to a fresh MCP server through an in-memory transport.
   * With no canvas, the server starts with no open board (ADR-0194).
   */
  link: (config: Pick<Config, "token"> & Partial<Config>) => Promise<McpLink>;
  stop: () => Promise<void>;
}

/** Starts a sync server with memory stores on port 0. */
/** `extra` adds server options, such as a fake link fetcher, so no test reaches the internet. */
export async function startHarness(extra: Partial<SyncServerOptions> = {}): Promise<Harness> {
  const keys: TestKeys = await createTestKeys();
  // Chat runs in the proximity service, so the chat tools reach a fake one (ADR-0213).
  const proximity = await startFakeProximityService();
  const server = await createSyncServer({
    port: 0,
    proximity: proximity.client(),
    auth: { verifier: keys.verifier },
    allowedOrigins: [TEST_ORIGIN],
    logger: () => {},
    teamDirectory: ownerOnlyDirectory(),
    emailChangeCheckMs: 0,
    ...extra,
  });
  const baseUrl = `http://127.0.0.1:${server.port}`;
  const providers: HocuspocusProvider[] = [];
  const links: McpLink[] = [];
  let requests = 0;
  let counter = 0;

  const countingFetch: typeof fetch = (input, init) => {
    requests += 1;
    return fetch(input, init);
  };

  async function claim(canvasId: string): Promise<HocuspocusProvider> {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      token: () => keys.sign(owner),
    });
    providers.push(provider);
    await waitForSynced(provider);
    return provider;
  }

  async function issue(canvasId: string, role: "editor" | "viewer"): Promise<string> {
    const response = await fetch(`${baseUrl}/api/v1/canvases/${canvasId}/agent-tokens`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await keys.sign(owner)}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ name: `${role} agent`, role }),
    });
    if (response.status !== 201) throw new Error(`issue failed with ${response.status}`);
    return ((await response.json()) as { token: string }).token;
  }

  async function issueTeam(role: "editor" | "viewer"): Promise<string> {
    const response = await fetch(`${baseUrl}/api/v1/team/agent-tokens`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${await keys.sign(owner)}`,
        "Content-Type": "application/json",
        Origin: TEST_ORIGIN,
      },
      body: JSON.stringify({ name: `team ${role} agent`, role }),
    });
    if (response.status !== 201) throw new Error(`team issue failed with ${response.status}`);
    return ((await response.json()) as { token: string }).token;
  }

  async function link(partial: Pick<Config, "token"> & Partial<Config>): Promise<McpLink> {
    const config: Config = { url: baseUrl, ...partial };
    const logs: LogEvent[] = [];
    const log = (event: LogEvent) => {
      logs.push(event);
    };
    // The client and the tools share one board reference, so open_board moves both (ADR-0194).
    const board = { current: config.canvas ?? null };
    const client = createApiClient({ ...config, board, fetch: countingFetch });
    const mcp = createMcpServer({ config, client, log, board });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
    await mcp.server.connect(serverTransport);
    const sdkClient = new Client({ name: "agent-mcp-test", version: "0.0.0" });
    await sdkClient.connect(clientTransport);
    const entry: McpLink = {
      client: sdkClient,
      logs,
      call: async (name, args = {}) =>
        (await sdkClient.callTool({ name, arguments: args })) as CallToolResult,
      close: async () => {
        await sdkClient.close();
        await mcp.close();
      },
    };
    links.push(entry);
    return entry;
  }

  return {
    server,
    baseUrl,
    requestCount: () => requests,
    fresh: (prefix) => {
      counter += 1;
      return `${prefix}-${counter}`;
    },
    claim,
    issue,
    issueTeam,
    link,
    async stop() {
      for (const entry of links.splice(0)) await entry.close();
      while (providers.length > 0) providers.pop()?.destroy();
      await server.stop();
      await proximity.stop();
    },
  };
}

/** The process env without any EVENT_STORMING_ variable, plus `extra`. */
export function childEnv(extra: Record<string, string>): NodeJS.ProcessEnv {
  const env: NodeJS.ProcessEnv = {};
  for (const [key, value] of Object.entries(process.env)) {
    if (!key.startsWith("EVENT_STORMING_")) env[key] = value;
  }
  return { ...env, ...extra };
}

/**
 * An MCP client transport over a child process that keeps every raw stdout and stderr chunk.
 * Each stdout line must parse as one JSON-RPC message.
 */
export class RecordingStdioTransport implements Transport {
  onmessage?: (message: JSONRPCMessage) => void;
  onerror?: (error: Error) => void;
  onclose?: () => void;
  stdout = "";
  stderr = "";
  /** Each stdout line that failed to parse as JSON. */
  badLines: string[] = [];
  private child?: ChildProcess;
  private buffer = "";

  constructor(
    private readonly command: string,
    private readonly args: string[],
    private readonly env: NodeJS.ProcessEnv,
  ) {}

  async start(): Promise<void> {
    const child = spawn(this.command, this.args, { env: this.env, cwd: PACKAGE_DIR, stdio: "pipe" });
    this.child = child;
    child.stdout.setEncoding("utf8");
    child.stderr.setEncoding("utf8");
    child.stdout.on("data", (chunk: string) => {
      this.stdout += chunk;
      this.buffer += chunk;
      let newline = this.buffer.indexOf("\n");
      while (newline >= 0) {
        const line = this.buffer.slice(0, newline);
        this.buffer = this.buffer.slice(newline + 1);
        newline = this.buffer.indexOf("\n");
        try {
          this.onmessage?.(JSON.parse(line) as JSONRPCMessage);
        } catch {
          this.badLines.push(line);
        }
      }
    });
    child.stderr.on("data", (chunk: string) => {
      this.stderr += chunk;
    });
    child.on("error", (error) => this.onerror?.(error));
    child.on("close", () => this.onclose?.());
  }

  async send(message: JSONRPCMessage): Promise<void> {
    this.child?.stdin?.write(`${JSON.stringify(message)}\n`);
  }

  async close(): Promise<void> {
    const child = this.child;
    if (!child || child.exitCode !== null) return;
    await new Promise<void>((resolve) => {
      child.once("close", () => resolve());
      child.stdin?.end();
      setTimeout(() => child.kill("SIGTERM"), 2000).unref();
    });
  }
}
