import { isUsableUrl } from "./config";

/**
 * Finds the sync server from the address a person configured (ADR-0196). The address may be the
 * sync server itself or the web app. These requests carry no credentials, because the server is not
 * yet known to be the right one.
 */

export const DISCOVERY_PATH = "/.well-known/event-storming.json";
const API_VERSION = "v1";
const TIMEOUT_MS = 5000;
/** The discovery file is a few hundred bytes. A larger answer is not one. */
const MAX_DISCOVERY_BYTES = 16_384;

export interface ResolveOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
}

export interface Resolved {
  /** The sync server base URL, with no trailing slash. */
  url: string;
  /** Which step found it: the address itself, its discovery file, or sync plus its host. */
  via: "address" | "discovery" | "sync-host";
}

export interface Attempt {
  url: string;
  problem: string;
}

/** No step found a sync server. The message names each address tried and why it failed. */
export class ResolveError extends Error {
  constructor(readonly tried: Attempt[]) {
    super(
      `EVENT_STORMING_URL names no reachable Event Storming server. Tried: ${tried
        .map((attempt) => `${attempt.url} (${attempt.problem})`)
        .join("; ")}`,
    );
    this.name = "ResolveError";
  }
}

type Fetch = typeof fetch;

/** One GET with no credentials, no cookies, no redirect, and a time limit, as discovery runs (ADR-0156). */
function plainGet(doFetch: Fetch, url: string, timeoutMs: number): Promise<Response> {
  return doFetch(url, {
    method: "GET",
    headers: { Accept: "application/json" },
    credentials: "omit",
    redirect: "manual",
    signal: AbortSignal.timeout(timeoutMs),
  });
}

/** Asks `base` for the sync server health route. Returns a problem, or undefined when it answers. */
async function checkHealth(doFetch: Fetch, base: string, timeoutMs: number): Promise<string | undefined> {
  try {
    const response = await plainGet(doFetch, `${base}/health`, timeoutMs);
    if (!response.ok) return `answered ${response.status}`;
    const body = (await response.json().catch(() => undefined)) as { status?: unknown } | undefined;
    // A web host answers every path with its page, so only the sync server's JSON counts.
    return body?.status === "ok" ? undefined : "not a sync server";
  } catch {
    return "unreachable";
  }
}

/** True when `candidate` is `host` or one of its subdomains. The dot stops a lookalike suffix. */
function sameDomain(candidate: string, host: string): boolean {
  return candidate === host || candidate.endsWith(`.${host}`);
}

/** Reads the discovery file of `origin`. Returns the sync server URL, or a problem. */
async function readDiscovery(
  doFetch: Fetch,
  origin: string,
  host: string,
  timeoutMs: number,
): Promise<{ url: string } | { problem: string }> {
  let text: string;
  try {
    const response = await plainGet(doFetch, `${origin}${DISCOVERY_PATH}`, timeoutMs);
    if (!response.ok) return { problem: `answered ${response.status}` };
    text = await response.text();
  } catch {
    return { problem: "unreachable" };
  }
  if (text.length > MAX_DISCOVERY_BYTES) return { problem: "not a discovery file" };
  let document: { apiVersion?: unknown; apiUrl?: unknown };
  try {
    document = JSON.parse(text) as typeof document;
  } catch {
    return { problem: "not a discovery file" };
  }
  if (typeof document !== "object" || document === null || typeof document.apiUrl !== "string") {
    return { problem: "not a discovery file" };
  }
  if (document.apiVersion !== API_VERSION) {
    return { problem: `names API version ${String(document.apiVersion)}, and this server speaks ${API_VERSION}` };
  }
  const url = document.apiUrl.replace(/\/+$/, "");
  if (!isUsableUrl(url)) return { problem: "names a sync server without https, refused" };
  // The token goes to the sync server next, so the file may only name this host or a subdomain.
  if (!sameDomain(new URL(url).hostname, host)) return { problem: "names a sync server on another domain, refused" };
  return { url };
}

/** True for an IPv4 or IPv6 literal, which has no subdomains. */
function isAddressLiteral(host: string): boolean {
  return host.startsWith("[") || /^\d+(\.\d+){3}$/.test(host);
}

/**
 * Resolves the sync server in three steps: the address itself, its discovery file, then sync plus its
 * host. Throws a ResolveError that names each address tried when all three fail.
 */
export async function resolveServiceUrl(address: string, options: ResolveOptions | undefined): Promise<Resolved> {
  const doFetch = options?.fetch ?? ((input, init) => fetch(input, init));
  const timeoutMs = options?.timeoutMs ?? TIMEOUT_MS;
  const base = address.replace(/\/+$/, "");
  const { origin, hostname, protocol, port } = new URL(base);
  const tried: Attempt[] = [];

  const direct = await checkHealth(doFetch, base, timeoutMs);
  if (direct === undefined) return { url: base, via: "address" };
  tried.push({ url: `${base}/health`, problem: direct });

  const found = await readDiscovery(doFetch, origin, hostname, timeoutMs);
  if ("url" in found) {
    const health = await checkHealth(doFetch, found.url, timeoutMs);
    if (health === undefined) return { url: found.url, via: "discovery" };
    tried.push({ url: `${origin}${DISCOVERY_PATH}`, problem: `names ${found.url}` });
    tried.push({ url: `${found.url}/health`, problem: health });
  } else {
    tried.push({ url: `${origin}${DISCOVERY_PATH}`, problem: found.problem });
  }

  if (!isAddressLiteral(hostname) && !hostname.startsWith("sync.")) {
    const syncHost = `${protocol}//sync.${hostname}${port ? `:${port}` : ""}`;
    if (!tried.some((attempt) => attempt.url === `${syncHost}/health`)) {
      const health = await checkHealth(doFetch, syncHost, timeoutMs);
      if (health === undefined) return { url: syncHost, via: "sync-host" };
      tried.push({ url: `${syncHost}/health`, problem: health });
    }
  }
  throw new ResolveError(tried);
}
