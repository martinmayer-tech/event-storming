import type { TokenSource } from "./tokenSource";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import packageJson from "../package.json" with { type: "json" };
import type { ApiClient, BoardRef } from "./apiClient";
import type { Config } from "./config";
import type { Logger } from "./log";
import { registerActivityTools } from "./tools/activity";
import { registerBoardObjectTools } from "./tools/boardObjects";
import { registerCanvasFileTools } from "./tools/canvasFile";
import { registerChatTools } from "./tools/chat";
import { registerConversationTools } from "./tools/conversations";
import { registerChangeTools } from "./tools/changes";
import { registerNameTools } from "./tools/name";
import { registerPhaseTools } from "./tools/phase";
import { registerStickyTools } from "./tools/stickies";
import { registerWorkshopTools } from "./tools/workshop";
import { registerBatchTools } from "./tools/batch";
import { registerBoardTools } from "./tools/boards";
import { registerSummaryTools } from "./tools/summary";
import { registerImageTools } from "./tools/image";
import { registerItemTools } from "./tools/items";
import { registerSearchTools } from "./tools/search";
import { registerRichContentTools } from "./tools/richContent";
import { registerReportTools } from "./tools/report";
import { registerSnapshotTools } from "./tools/snapshots";
import { registerPivotalTools } from "./tools/pivotal";
import { registerFacilitation } from "./facilitation";

export const SERVER_NAME = "event-storming";
export const SERVER_VERSION: string = packageJson.version;

/** What every register function receives. */
export interface ToolContext {
  config: Config;
  client: ApiClient;
  log: Logger;
  /** Hands out the token. Absent means the static config token (ADR-0034). */
  tokens?: TokenSource;
  /**
   * The open board, shared with the API client (ADR-0194). The board tools change it through
   * `openBoard`. Absent means the board stays the configured canvas, as in a test with a fake client.
   */
  board?: BoardRef;
}

/** Releases what a register function holds, such as a socket or a timer. */
export type Disposer = () => void | Promise<void>;

export type RegisterTools = (server: McpServer, ctx: ToolContext) => Disposer;

export interface AgentMcpServer {
  server: McpServer;
  /** Runs every disposer, then closes the MCP server. */
  close: () => Promise<void>;
}

/** Builds the MCP server for one canvas with every tool registered. */
export function createMcpServer(ctx: ToolContext): AgentMcpServer {
  const server = new McpServer({ name: SERVER_NAME, version: SERVER_VERSION });
  const disposers = [
    registerStickyTools(server, ctx),
    registerCanvasFileTools(server, ctx),
    registerChangeTools(server, ctx),
    registerActivityTools(server, ctx),
    // The format tools, with the deprecated phase tools beside them (ADR-0198).
    registerPhaseTools(server, ctx),
    registerNameTools(server, ctx),
    registerChatTools(server, ctx),
    // Direct and group chat of ADR-0216.
    registerConversationTools(server, ctx),
    registerBoardObjectTools(server, ctx),
    // The shapes, strokes, free text, and plain stickies of ADR-0240.
    registerItemTools(server, ctx),
    registerSearchTools(server, ctx),
    // Files, link cards, table cells, and pasted lines of ADR-0252 to ADR-0255.
    registerRichContentTools(server, ctx),
    registerWorkshopTools(server, ctx),
    // The board-building tools, prompts, and resources of ADR-0194.
    registerBoardTools(server, ctx),
    registerBatchTools(server, ctx),
    registerSummaryTools(server, ctx),
    // The pivotal event and arrange tools of ADR-0197.
    registerPivotalTools(server, ctx),
    // The board picture of ADR-0203.
    registerImageTools(server, ctx),
    // The wrap-up report of ADR-0208.
    registerReportTools(server, ctx),
    // The board snapshots of ADR-0210.
    registerSnapshotTools(server, ctx),
    registerFacilitation(server, ctx),
  ];
  return {
    server,
    async close() {
      for (const dispose of disposers) await dispose();
      await server.close();
    },
  };
}
