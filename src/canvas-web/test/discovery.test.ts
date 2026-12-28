// @vitest-environment node
// 0000186 REQ-001: the web app names its sync server in a public discovery file (ADR-0196).
import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { DISCOVERY_PATH, discoveryDocument, discoveryPlugin, nginxDiscovery } from "../discovery";

const read = (file: string) => readFileSync(path.join(import.meta.dirname, "..", file), "utf8");
const DEPLOYED = { VITE_SYNC_URL: "wss://sync.example.com/", VITE_OIDC_AUTHORITY: "https://auth.example.com/realms/es" };

type Handler = (request: IncomingMessage, response: ServerResponse, next: () => void) => void;

/** Runs the plugin's middleware for one request and returns what it sent. */
function serve(hook: "configureServer" | "configurePreviewServer", settings: Record<string, string>, host: string) {
  let handler: Handler | undefined;
  let mounted = "";
  const server = {
    middlewares: {
      use: (route: string, fn: Handler) => {
        mounted = route;
        handler = fn;
      },
    },
  };
  const plugin = discoveryPlugin(settings);
  (plugin[hook] as (s: typeof server) => void)(server);
  const headers: Record<string, string> = {};
  let status = 0;
  let body = "";
  const response = {
    setHeader: (name: string, value: string) => (headers[name.toLowerCase()] = value),
    set statusCode(value: number) {
      status = value;
    },
    end: (text: string) => (body = text),
  } as unknown as ServerResponse;
  handler?.({ headers: { host }, method: "GET" } as IncomingMessage, response, () => undefined);
  return { mounted, status, headers, body };
}

describe("req-001-discovery-file (0000186)", () => {
  it("AC-1: the document names the API version and the sync server from the build settings", () => {
    expect(discoveryDocument(DEPLOYED, "events.example.com")).toEqual({
      service: "event-storming",
      apiVersion: "v1",
      apiUrl: "https://sync.example.com",
      syncUrl: "wss://sync.example.com",
    });
  });

  it("AC-1: VITE_API_URL moves the REST origin, as it does for the page", () => {
    expect(discoveryDocument({ ...DEPLOYED, VITE_API_URL: "https://api.example.com" }, "x").apiUrl).toBe(
      "https://api.example.com",
    );
  });

  it("AC-1: with no sync setting the document names the page host on port 1234, as the page connects", () => {
    expect(discoveryDocument({}, "localhost")).toMatchObject({
      apiUrl: "http://localhost:1234",
      syncUrl: "ws://localhost:1234",
    });
  });

  it("AC-1: a bad setting stops the build with the setting's name and never its value", () => {
    expect(() => discoveryDocument({ VITE_SYNC_URL: "wss://sync.example.com'x" }, "x")).toThrow(
      "VITE_SYNC_URL is not an absolute URL with a plain host name",
    );
  });

  it("AC-2: nginx answers the path with JSON, a cache lifetime, and the security headers", () => {
    const block = nginxDiscovery(DEPLOYED);
    expect(block).toContain(`location = ${DISCOVERY_PATH} {`);
    expect(block).toContain("default_type application/json;");
    expect(block).toContain('add_header Cache-Control "public, max-age=300" always;');
    // A nested add_header drops the server's own, so the block includes the policy again.
    expect(block).toContain("include /etc/nginx/security-headers.conf;");
    const json = /return 200 '(.*)';/.exec(block)?.[1] ?? "";
    expect(JSON.parse(json)).toEqual(discoveryDocument(DEPLOYED, "unused"));
  });

  it("AC-2: with no sync setting nginx names the request host, as the page does", () => {
    const json = /return 200 '(.*)';/.exec(nginxDiscovery({}))?.[1] ?? "";
    expect(JSON.parse(json)).toMatchObject({ apiUrl: "http://$host:1234", syncUrl: "ws://$host:1234" });
  });

  it("AC-2: the image writes the block and the page server includes it", () => {
    expect(read("Dockerfile")).toContain("nginxDiscovery");
    expect(read("Dockerfile")).toContain("/etc/nginx/discovery.conf");
    expect(read("nginx.conf")).toContain("include /etc/nginx/discovery.conf;");
  });

  it.each(["configureServer", "configurePreviewServer"] as const)(
    "AC-3: the Vite %s serves the same JSON with a cache lifetime",
    (hook) => {
      const sent = serve(hook, DEPLOYED, "events.example.com:5173");
      expect(sent.mounted).toBe(DISCOVERY_PATH);
      expect(sent.status).toBe(200);
      expect(sent.headers["content-type"]).toBe("application/json");
      expect(sent.headers["cache-control"]).toBe("public, max-age=300");
      expect(JSON.parse(sent.body)).toEqual(discoveryDocument(DEPLOYED, "events.example.com"));
    },
  );

  it("AC-3: the preview server adds the policy headers to the file, as nginx does, and the dev server does not", () => {
    const preview = serve("configurePreviewServer", DEPLOYED, "events.example.com").headers;
    expect(preview["x-content-type-options"]).toBe("nosniff");
    expect(preview["content-security-policy"]).toContain("default-src 'none'");
    expect(serve("configureServer", DEPLOYED, "events.example.com").headers).not.toHaveProperty("content-security-policy");
  });

  it("AC-3: in dev with no sync setting the Vite server names the request host without its port", () => {
    expect(JSON.parse(serve("configureServer", {}, "127.0.0.1:5173").body)).toMatchObject({
      apiUrl: "http://127.0.0.1:1234",
    });
  });

  it("AC-3: the Vite config loads the plugin", () => {
    expect(read("vite.config.ts")).toContain("discoveryPlugin(");
  });
});
