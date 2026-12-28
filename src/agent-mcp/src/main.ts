import { ConfigError, parseConfig, type Config } from "./config";

let config: Config;
try {
  config = parseConfig(process.env);
} catch (error) {
  // Stop before reading stdin. The line names the variable, never the value.
  process.stderr.write(`${error instanceof ConfigError ? error.message : "configuration failed"}\n`);
  process.exit(1);
}

// The address may name the web app, so find the sync server before any token leaves (ADR-0196).
// The resolver gets the address only, never the token.
const { ResolveError, resolveServiceUrl } = await import("./resolve");
try {
  config = { ...config, url: (await resolveServiceUrl(config.url, undefined)).url };
} catch (error) {
  process.stderr.write(`${error instanceof ResolveError ? error.message : "finding the sync server failed"}\n`);
  process.exit(1);
}

// The server modules load only after the config check passes, so a config error exits fast (ADR-0048).
const [{ StdioServerTransport }, { boardLabel, createApiClient }, { createStderrLogger }, { createMcpServer }, tokenSources] =
  await Promise.all([
    import("@modelcontextprotocol/sdk/server/stdio.js"),
    import("./apiClient"),
    import("./log"),
    import("./server"),
    import("./tokenSource"),
  ]);

const log = createStderrLogger();
// With no canvas the process starts with no open board, and a board tool opens one (ADR-0194).
const board = { current: config.canvas ?? null };
const canvas = () => boardLabel(board);
// A refresh token in the config renews an OIDC access token before it expires (ADR-0034).
const tokens = config.renewal
  ? tokenSources.createRefreshingTokenSource({ token: config.token, ...config.renewal, canvas, log })
  : tokenSources.staticTokenSource(config.token);
const mcp = createMcpServer({ config, client: createApiClient({ ...config, board, tokens }), log, tokens, board });
const transport = new StdioServerTransport();

let stopping = false;
async function stop(): Promise<void> {
  if (stopping) return;
  stopping = true;
  log({ event: "stopped", canvas: canvas() });
  await mcp.close();
  process.exit(0);
}

process.stdin.on("end", () => void stop());
process.on("SIGINT", () => void stop());
process.on("SIGTERM", () => void stop());

await mcp.server.connect(transport);
log({ event: "started", canvas: canvas() });
