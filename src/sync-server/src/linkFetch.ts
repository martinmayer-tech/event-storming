import { lookup as dnsLookup } from "node:dns/promises";
import http from "node:http";
import https from "node:https";
import { BlockList, isIP, type LookupFunction } from "node:net";

/**
 * Link previews through a guarded fetch (ADR-0253). The guard refuses every address that is not public
 * before it connects, pins the connection to the address it checked, and checks each redirect again. It
 * stops at a size cap and a timeout. The parser keeps text only, so no markup or script leaves it.
 */

export const LINK_FETCH_TIMEOUT_MS = 5_000;
export const LINK_PAGE_MAX_BYTES = 1024 * 1024;
export const LINK_IMAGE_MAX_BYTES = 2 * 1024 * 1024;
export const LINK_MAX_REDIRECTS = 3;
const USER_AGENT = "EventStormingBoard-LinkPreview/1.0";

/** A fetch the guard refused or that failed. The code names the reason and holds no address. */
export class LinkFetchError extends Error {
  constructor(readonly code: "blocked-address" | "bad-address" | "timeout" | "too-large" | "bad-type" | "bad-status" | "too-many-redirects" | "failed") {
    super(code);
    this.name = "LinkFetchError";
  }
}

// Every range that is not a public unicast address. Node checks an IPv4 address against IPv4-mapped
// IPv6 rules too, so each family keeps a list of its own.
const BLOCKED4 = new BlockList();
const BLOCKED6 = new BlockList();
for (const [network, prefix] of [
  ["0.0.0.0", 8],
  ["10.0.0.0", 8],
  ["100.64.0.0", 10],
  ["127.0.0.0", 8],
  ["169.254.0.0", 16],
  ["172.16.0.0", 12],
  ["192.0.0.0", 24],
  ["192.0.2.0", 24],
  ["192.88.99.0", 24],
  ["192.168.0.0", 16],
  ["198.18.0.0", 15],
  ["198.51.100.0", 24],
  ["203.0.113.0", 24],
  ["224.0.0.0", 4],
  ["240.0.0.0", 4],
] as const) {
  BLOCKED4.addSubnet(network, prefix, "ipv4");
}
for (const [network, prefix] of [
  ["::", 128],
  ["::1", 128],
  ["::ffff:0:0", 96],
  ["64:ff9b::", 96],
  ["64:ff9b:1::", 48],
  ["100::", 64],
  ["2001::", 23],
  ["2001:db8::", 32],
  ["2002::", 16],
  ["fc00::", 7],
  ["fe80::", 10],
  ["fec0::", 10],
  ["ff00::", 8],
] as const) {
  BLOCKED6.addSubnet(network, prefix, "ipv6");
}

/** Whether an IP address is public unicast: not private, loopback, link-local, shared, multicast, or reserved. */
export function isPublicAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return false;
  return family === 4 ? !BLOCKED4.check(address, "ipv4") : !BLOCKED6.check(address, "ipv6");
}

export type ResolvedAddress = { address: string; family: 4 | 6 };
export type Resolver = (host: string) => Promise<ResolvedAddress[]>;

const systemResolver: Resolver = async (host) =>
  (await dnsLookup(host, { all: true, verbatim: true })).map((entry) => ({ address: entry.address, family: entry.family === 6 ? 6 : 4 }));

export type GuardOptions = {
  resolve?: Resolver;
  /** The address check. Tests swap it to reach a local server. */
  isAllowed?: (address: string) => boolean;
  /** The ports a fetch may use. */
  ports?: readonly number[];
  timeoutMs?: number;
  maxBytes: number;
  /** The media types the answer may have. */
  accept: readonly string[];
  /** Whether a body past maxBytes is cut (a page) or refused (an image). */
  cutAtLimit?: boolean;
};

export type FetchedBody = { url: URL; type: string; body: Uint8Array };

/** Checks the scheme, the port, and the credentials of an address. Throws a LinkFetchError. */
export function checkAddress(raw: string | URL, ports: readonly number[] = [80, 443]): URL {
  let url: URL;
  try {
    url = typeof raw === "string" ? new URL(raw) : raw;
  } catch {
    throw new LinkFetchError("bad-address");
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") throw new LinkFetchError("bad-address");
  if (url.username !== "" || url.password !== "") throw new LinkFetchError("bad-address");
  const port = url.port === "" ? (url.protocol === "https:" ? 443 : 80) : Number(url.port);
  if (!ports.includes(port)) throw new LinkFetchError("blocked-address");
  return url;
}

/** Resolves a host and checks every address. Returns the one to connect to. */
async function checkedAddress(host: string, options: GuardOptions): Promise<ResolvedAddress> {
  const allowed = options.isAllowed ?? isPublicAddress;
  const bare = host.startsWith("[") && host.endsWith("]") ? host.slice(1, -1) : host;
  const literal = isIP(bare);
  const found: ResolvedAddress[] = literal ? [{ address: bare, family: literal === 6 ? 6 : 4 }] : await (options.resolve ?? systemResolver)(bare).catch(() => []);
  if (found.length === 0) throw new LinkFetchError("failed");
  // One private answer refuses the host, so a mix of answers can't reach inside.
  if (found.some((entry) => !allowed(entry.address))) throw new LinkFetchError("blocked-address");
  return found[0]!;
}

function once(url: URL, pinned: ResolvedAddress, options: GuardOptions, signal: AbortSignal): Promise<http.IncomingMessage> {
  // The connection goes to the checked address only, whatever a second DNS answer would say.
  const lookup: LookupFunction = (_host, lookupOptions, callback) => {
    if ((lookupOptions as { all?: boolean }).all) (callback as unknown as (error: null, list: ResolvedAddress[]) => void)(null, [pinned]);
    else callback(null, pinned.address, pinned.family);
  };
  const client = url.protocol === "https:" ? https : http;
  return new Promise((resolve, reject) => {
    const request = client.request(
      url,
      {
        method: "GET",
        lookup,
        signal,
        headers: { "User-Agent": USER_AGENT, Accept: options.accept.join(", "), "Accept-Encoding": "identity" },
      },
      resolve,
    );
    request.on("error", reject);
    request.end();
  });
}

async function readBody(response: http.IncomingMessage, options: GuardOptions): Promise<Uint8Array> {
  const declared = Number(response.headers["content-length"]);
  if (!options.cutAtLimit && Number.isFinite(declared) && declared > options.maxBytes) {
    response.destroy();
    throw new LinkFetchError("too-large");
  }
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of response as AsyncIterable<Buffer>) {
    const room = options.maxBytes - size;
    if (chunk.length > room) {
      response.destroy();
      if (!options.cutAtLimit) throw new LinkFetchError("too-large");
      chunks.push(chunk.subarray(0, room));
      break;
    }
    chunks.push(chunk);
    size += chunk.length;
  }
  return Buffer.concat(chunks);
}

/**
 * Fetches an address through the guard: public addresses only on every hop, at most three redirects,
 * one timeout for the whole fetch, and a size cap. Throws a LinkFetchError.
 */
export async function guardedFetch(raw: string, options: GuardOptions): Promise<FetchedBody> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), options.timeoutMs ?? LINK_FETCH_TIMEOUT_MS);
  try {
    let url = checkAddress(raw, options.ports);
    for (let hop = 0; hop <= LINK_MAX_REDIRECTS; hop++) {
      const pinned = await checkedAddress(url.hostname, options);
      if (controller.signal.aborted) throw new LinkFetchError("timeout");
      const response = await once(url, pinned, options, controller.signal);
      const status = response.statusCode ?? 0;
      if (status >= 300 && status < 400 && response.headers.location) {
        response.resume();
        url = checkAddress(new URL(response.headers.location, url), options.ports);
        continue;
      }
      if (status < 200 || status >= 300) {
        response.resume();
        throw new LinkFetchError("bad-status");
      }
      const type = (response.headers["content-type"] ?? "").split(";")[0]!.trim().toLowerCase();
      if (!options.accept.includes(type)) {
        response.destroy();
        throw new LinkFetchError("bad-type");
      }
      return { url, type, body: await readBody(response, options) };
    }
    throw new LinkFetchError("too-many-redirects");
  } catch (error) {
    if (error instanceof LinkFetchError) throw error;
    if (controller.signal.aborted) throw new LinkFetchError("timeout");
    throw new LinkFetchError("failed");
  } finally {
    clearTimeout(timer);
  }
}

export type LinkPreview = { title?: string; description?: string; site?: string; imageUrl?: string };

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " " };

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]{1,6}|#[0-9]{1,7}|[a-z]{2,8});/gi, (whole, name: string) => {
    if (name[0] === "#") {
      const code = name[1] === "x" || name[1] === "X" ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10);
      return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : "";
    }
    return ENTITIES[name.toLowerCase()] ?? whole;
  });
}

/** Text as a card keeps it: no tags, no control characters, one line, at most `max` code points. */
function cleanText(raw: string | undefined, max: number): string | undefined {
  if (raw === undefined) return undefined;
  // eslint-disable-next-line no-control-regex
  const text = decodeEntities(decodeEntities(raw).replace(/<[^>]*>/g, " ").replace(/&/g, "&amp;")).replace(/[\u0000-\u001f\u007f\u2028\u2029]/g, " ").replace(/\s+/g, " ").trim();
  if (text === "") return undefined;
  return [...text].slice(0, max).join("");
}

function attributes(tag: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of tag.matchAll(/([a-zA-Z:-]+)\s*=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) {
    out[match[1]!.toLowerCase()] = match[3] ?? match[4] ?? match[5] ?? "";
  }
  return out;
}

/** Reads the title, description, site name, and image address of a page. Keeps text only. */
export function parsePreview(html: string, base: URL): LinkPreview {
  // Script and style bodies never reach the reader, so text inside them can't pass for a title.
  const page = html.replace(/<script[\s\S]*?<\/script>/gi, " ").replace(/<style[\s\S]*?<\/style>/gi, " ");
  const meta: Record<string, string> = {};
  for (const match of page.matchAll(/<meta\b[^>]*>/gi)) {
    const attrs = attributes(match[0]);
    const key = (attrs.property ?? attrs.name ?? "").toLowerCase();
    if (key !== "" && attrs.content !== undefined && !(key in meta)) meta[key] = attrs.content;
  }
  const titleTag = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(page)?.[1];
  const preview: LinkPreview = {};
  const title = cleanText(meta["og:title"] ?? meta["twitter:title"] ?? titleTag, 200);
  const description = cleanText(meta["og:description"] ?? meta["description"] ?? meta["twitter:description"], 300);
  const site = cleanText(meta["og:site_name"], 80);
  if (title) preview.title = title;
  if (description) preview.description = description;
  if (site) preview.site = site;
  const image = meta["og:image"] ?? meta["og:image:url"] ?? meta["twitter:image"];
  if (image) {
    try {
      const url = new URL(decodeEntities(image.trim()), base);
      if ((url.protocol === "http:" || url.protocol === "https:") && url.href.length <= 2048) preview.imageUrl = url.href;
    } catch {
      // A broken image address leaves the card with no image.
    }
  }
  return preview;
}

/** Fetches a page and its preview image through the guard. A failed image leaves the preview without one. */
export async function fetchLinkPreview(
  address: string,
  options: Omit<GuardOptions, "maxBytes" | "accept" | "cutAtLimit"> = {},
): Promise<{ preview: LinkPreview; image?: Uint8Array }> {
  const page = await guardedFetch(address, { ...options, maxBytes: LINK_PAGE_MAX_BYTES, accept: ["text/html", "application/xhtml+xml"], cutAtLimit: true });
  const preview = parsePreview(new TextDecoder("utf-8", { fatal: false }).decode(page.body), page.url);
  if (!preview.imageUrl) return { preview };
  try {
    const image = await guardedFetch(preview.imageUrl, {
      ...options,
      maxBytes: LINK_IMAGE_MAX_BYTES,
      accept: ["image/png", "image/jpeg", "image/gif", "image/webp"],
    });
    return { preview, image: image.body };
  } catch {
    return { preview };
  }
}
