/**
 * The response headers of the page (ADR-0155). The build settings name the only servers that the page
 * talks to, so the policy comes from the same settings. The image and `vite preview` both send it.
 */

/** Where the page connects with no settings, as `src/main.tsx` does on a local machine. */
const LOCAL_SYNC_URLS = ["ws://localhost:1234", "ws://127.0.0.1:1234"];
const LOCAL_AUTHORITY = "http://localhost:8080";
/** A scheme, a host name, and a port. Anything else could end the directive or the nginx string. */
const ORIGIN_PATTERN = /^(https?|wss?):\/\/[a-z0-9.-]+(:\d+)?$/;

export type BuildSettings = Record<string, string | undefined>;

export function originOf(name: string, value: string): string {
  const origin = URL.canParse(value) ? new URL(value).origin : "";
  // The message names the setting and never its value.
  if (!ORIGIN_PATTERN.test(origin)) throw new Error(`${name} is not an absolute URL with a plain host name`);
  return origin;
}

/** The servers that the page may connect to: the sync server, its REST routes, and the identity provider. */
function connectOrigins(settings: BuildSettings): string[] {
  const syncUrls = settings.VITE_SYNC_URL ? [settings.VITE_SYNC_URL] : LOCAL_SYNC_URLS;
  const sync = syncUrls.map((url) => originOf("VITE_SYNC_URL", url));
  // The REST routes share the host of the sync URL unless a setting moves them.
  const api = settings.VITE_API_URL
    ? [originOf("VITE_API_URL", settings.VITE_API_URL)]
    : sync.map((origin) => origin.replace(/^ws/, "http"));
  const authority = originOf("VITE_OIDC_AUTHORITY", settings.VITE_OIDC_AUTHORITY || LOCAL_AUTHORITY);
  const extra = (settings.VITE_CONNECT_ORIGINS ?? "")
    .split(",")
    .map((value) => value.trim())
    .filter((value) => value !== "")
    .map((value) => originOf("VITE_CONNECT_ORIGINS", value));
  return [...new Set([...sync, ...api, authority, ...extra])];
}

/** The headers for every response. Throws when a setting is not a usable address. */
export function securityHeaders(settings: BuildSettings): Record<string, string> {
  const policy = [
    "default-src 'none'",
    "script-src 'self'",
    "style-src 'self'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src 'self' ${connectOrigins(settings).join(" ")}`,
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
  ];
  return {
    "Content-Security-Policy": policy.join("; "),
    "Referrer-Policy": "no-referrer",
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
  };
}

/** The same headers as nginx directives. `always` adds them to error responses too. */
export function nginxHeaders(settings: BuildSettings): string {
  return Object.entries(securityHeaders(settings))
    .map(([name, value]) => `add_header ${name} "${value}" always;\n`)
    .join("");
}
