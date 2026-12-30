import { readFileSync } from "node:fs";
import type { IncomingMessage, ServerResponse } from "node:http";
import { fileURLToPath } from "node:url";

/**
 * The product version and the commit of this build (0000213, ADR-0215). The version comes from
 * `product.yml` at the repository root, which the image copies beside the code. The commit comes from
 * APP_COMMIT, which the build passes in, since the image holds no git.
 */
export interface ServerVersion {
  /** The product version, such as "0.59.0", or "unknown" when the server can't read product.yml. */
  product: string;
  /** The short commit of the build, or null when the build named none. */
  commit: string | null;
}

const PRODUCT_FILE = fileURLToPath(new URL("../../../product.yml", import.meta.url));
const COMMIT_PATTERN = /^[0-9a-f]{7,40}$/;

/** Reads the top-level `version` of a product.yml text. */
export function productVersionOf(text: string): string {
  const match = /^version:\s*"?([0-9A-Za-z.+-]+)"?\s*$/m.exec(text);
  return match?.[1] ?? "unknown";
}

/** The version of this server. A commit that is not a hex hash reads as none. */
export function readServerVersion(env: NodeJS.ProcessEnv = process.env, file = PRODUCT_FILE): ServerVersion {
  let product = "unknown";
  try {
    product = productVersionOf(readFileSync(file, "utf8"));
  } catch {
    // A server started outside the repository or the image reads as unknown.
  }
  const commit = (env.APP_COMMIT ?? "").trim().toLowerCase();
  return { product, commit: COMMIT_PATTERN.test(commit) ? commit.slice(0, 12) : null };
}

/**
 * Answers `GET /api/v1/version` with no sign-in, so an operator checks a deploy with curl and an agent
 * learns which server it talks to. Another method on the path gets 404 `not-found`, as on /health.
 */
export function createVersionHandler(version: ServerVersion) {
  const body = JSON.stringify(version);
  return (request: IncomingMessage, response: ServerResponse): boolean => {
    const path = (request.url ?? "").split("?")[0];
    if (path !== "/api/v1/version") return false;
    const ok = request.method === "GET";
    response.writeHead(ok ? 200 : 404, {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "Access-Control-Allow-Origin": "*",
    });
    response.end(ok ? body : JSON.stringify({ error: "not-found" }));
    return true;
  };
}
