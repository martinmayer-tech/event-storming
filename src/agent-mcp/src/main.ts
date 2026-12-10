import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { createApiClient } from "./apiClient";
import { ConfigError, parseConfig, type Config } from "./config";
import { createStderrLogger } from "./log";
import { createMcpServer } from "./server";

let config: Config;
try {
  config = parseConfig(process.env);
} catch (error) {
  // Stop before reading stdin. The line names the variable, never the value.
  process.stderr.write(`${error instanceof ConfigError ? error.message : "configuration failed"}\n`);
  process.exit(1);
}

const log = createStderrLogger();
const mcp = createMcpServer({ config, client: createApiClient(config), log });
const transport = new StdioServerTransport();

let stopping = false;
async function stop(): Promise<void> {
  if (stopping) return;
  stopping = true;
  log({ event: "stopped", canvas: config.canvas });
  await mcp.close();
  process.exit(0);
}

process.stdin.on("end", () => void stop());
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());

await mcp.server.connect(transport);
log({ event: "started", canvas: config.canvas });
