/**
 * The public discovery file of the web app (ADR-0196). An agent that knows only the web address reads
 * it to find the sync server. The values come from the build settings that the page uses, so the file
 * and the page always agree. It holds no secret.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { Plugin } from "vite";
import { originOf, securityHeaders, type BuildSettings } from "./securityHeaders.ts";

export const DISCOVERY_PATH = "/.well-known/event-storming.json";
export const DISCOVERY_CACHE = "public, max-age=300";

export interface DiscoveryDocument {
  service: "event-storming";
  /** The version of the REST routes under `apiUrl`, as in `/api/v1`. */
  apiVersion: "v1";
  /** The HTTP origin of the sync server's REST routes. The MCP server uses it. */
  apiUrl: string;
  /** The WebSocket origin that the page syncs through. */
  syncUrl: string;
}

/**
 * Builds the document as the page finds its servers in `src/main.tsx`. With no sync setting the page
 * connects to its own host on port 1234, so the document names `host` there. Throws on a bad setting.
 */
export function discoveryDocument(settings: BuildSettings, host: string): DiscoveryDocument {
  const syncUrl = settings.VITE_SYNC_URL ? originOf("VITE_SYNC_URL", settings.VITE_SYNC_URL) : `ws://${host}:1234`;
  const apiUrl = settings.VITE_API_URL
    ? originOf("VITE_API_URL", settings.VITE_API_URL)
    : syncUrl.replace(/^ws/, "http");
  return { service: "event-storming", apiVersion: "v1", apiUrl, syncUrl };
}

/**
 * The nginx location block that answers the discovery path. With no sync setting nginx puts the
 * request host in place of `$host`. The setting check allows no quote or `$`, so the text stays one string.
 */
export function nginxDiscovery(settings: BuildSettings): string {
  const json = JSON.stringify(discoveryDocument(settings, "$host"));
  return [
    `location = ${DISCOVERY_PATH} {`,
    // A nested add_header drops the server's own headers, so the block includes them again.
    "  include /etc/nginx/security-headers.conf;",
    `  add_header Cache-Control "${DISCOVERY_CACHE}" always;`,
    "  default_type application/json;",
    `  return 200 '${json}';`,
    "}",
    "",
  ].join("\n");
}

/** The host name of a Host header, without its port. Falls back to localhost for a bad header. */
function hostName(header: string | undefined): string {
  const candidate = `http://${header ?? ""}`;
  return URL.canParse(candidate) ? new URL(candidate).hostname : "localhost";
}

/** Serves the discovery file from the Vite dev and preview servers, as nginx does in the image. */
export function discoveryPlugin(settings: BuildSettings): Plugin {
  // A bad setting stops the server at start, as the policy does.
  discoveryDocument(settings, "localhost");
  // This middleware runs before Vite adds the preview headers, so preview sets them itself (ADR-0155).
  // The dev server sends no policy, as its fast refresh needs inline scripts.
  const handler = (extra: Record<string, string>) => (request: IncomingMessage, response: ServerResponse) => {
    response.statusCode = 200;
    for (const [name, value] of Object.entries(extra)) response.setHeader(name, value);
    response.setHeader("Content-Type", "application/json");
    response.setHeader("Cache-Control", DISCOVERY_CACHE);
    response.end(JSON.stringify(discoveryDocument(settings, hostName(request.headers.host))));
  };
  return {
    name: "event-storming-discovery",
    configureServer: (server) => {
      server.middlewares.use(DISCOVERY_PATH, handler({}));
    },
    configurePreviewServer: (server) => {
      server.middlewares.use(DISCOVERY_PATH, handler(securityHeaders(settings)));
    },
  };
}
