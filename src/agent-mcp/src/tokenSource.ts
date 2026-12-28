import { isProtectedUrl } from "./config";
import type { Logger } from "./log";

/** The source renews this long before the access token expires (ADR-0034). */
export const RENEW_BEFORE_MS = 60_000;
/** A provider call that takes longer fails. */
const PROVIDER_TIMEOUT_MS = 10_000;

/**
 * The outcome of one renewal (ADR-0074). `refused` means the provider answered the grant with 400 or 401,
 * so only a new refresh token helps. `unreachable` means it did not answer the grant, so a later try may pass.
 */
export type RenewResult = "renewed" | "refused" | "unreachable";

/** The provider named a token endpoint that would carry the refresh token in clear text (ADR-0156). */
class InsecureEndpointError extends Error {}

/** Hands out the access token. A refreshing source renews it before expiry and on demand. */
export interface TokenSource {
  /** True when the source can renew the token. */
  readonly renewable: boolean;
  /** The access token to send now. A refreshing source renews it first when it expires within 60 s. */
  current: () => Promise<string>;
  /** Renews now. Resolves true on success. Parallel calls share one request. */
  renew: () => Promise<boolean>;
  /** Renews now and tells why a renewal failed. Shares its request with `renew`. */
  renewResult: () => Promise<RenewResult>;
}

/** A source for an agent token or a token with no renewal settings. */
export function staticTokenSource(token: string): TokenSource {
  return { renewable: false, current: async () => token, renew: async () => false, renewResult: async () => "refused" };
}

export interface RefreshingTokenSourceOptions {
  token: string;
  issuer: string;
  clientId: string;
  refreshToken: string;
  /** The canvas the log names. A function reads the open board at each log line (ADR-0194). */
  canvas: string | (() => string);
  log: Logger;
  fetch?: typeof fetch;
  now?: () => number;
}

/** Reads `exp` from a JWT payload, in milliseconds. Checks no signature: the sync server does that. */
function jwtExpiry(token: string): number | undefined {
  const payload = token.split(".")[1];
  if (!payload) return undefined;
  try {
    const claims: unknown = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (typeof claims === "object" && claims !== null && "exp" in claims && typeof claims.exp === "number") {
      return claims.exp * 1000;
    }
  } catch {
    // A token that is not a JWT has no known expiry.
  }
  return undefined;
}

/** Renews an OpenID Connect access token with the refresh token grant, as a public client. */
export function createRefreshingTokenSource(options: RefreshingTokenSourceOptions): TokenSource {
  const send = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  const { log } = options;
  const canvasOf = typeof options.canvas === "function" ? options.canvas : () => options.canvas as string;
  let token = options.token;
  let refreshToken = options.refreshToken;
  let expiresAt = jwtExpiry(token);
  // The lead is the smaller of 60 s and half the lifetime, so a short token renews only once it is half spent (ADR-0141).
  let lifetimeMs = expiresAt === undefined ? undefined : expiresAt - now();
  let tokenEndpoint: string | undefined;
  let pending: Promise<RenewResult> | undefined;

  async function post(url: string, body?: URLSearchParams): Promise<Response> {
    return send(url, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/x-www-form-urlencoded" } : {},
      body,
      // A redirect could carry the refresh token to an address that no check has seen (ADR-0156).
      redirect: "error",
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  }

  async function endpoint(): Promise<string> {
    if (tokenEndpoint) return tokenEndpoint;
    const response = await post(`${options.issuer}/.well-known/openid-configuration`);
    const document = (await response.json()) as { token_endpoint?: unknown };
    if (!response.ok || typeof document.token_endpoint !== "string") throw new Error("discovery");
    if (!isProtectedUrl(document.token_endpoint)) throw new InsecureEndpointError();
    tokenEndpoint = document.token_endpoint;
    return tokenEndpoint;
  }

  async function renewOnce(): Promise<RenewResult> {
    let status = 0;
    try {
      const response = await post(
        await endpoint(),
        new URLSearchParams({ grant_type: "refresh_token", client_id: options.clientId, refresh_token: refreshToken }),
      );
      status = response.status;
      const body = (await response.json()) as Record<string, unknown>;
      if (!response.ok || typeof body.access_token !== "string") throw new Error("token");
      token = body.access_token;
      if (typeof body.refresh_token === "string") refreshToken = body.refresh_token;
      const receivedAt = now();
      expiresAt = typeof body.expires_in === "number" ? receivedAt + body.expires_in * 1000 : jwtExpiry(token);
      lifetimeMs = expiresAt === undefined ? undefined : expiresAt - receivedAt;
      log({ event: "token-renewed", canvas: canvasOf() });
      return "renewed";
    } catch (error) {
      // A 400 or 401 answers the grant itself. Any other failure leaves the refresh token untested.
      const refused = status === 400 || status === 401;
      // The log names the status only. A provider body can echo the refresh token.
      const problem = error instanceof InsecureEndpointError ? { problem: "insecure-endpoint" } : {};
      log({ event: "token-renewal-failed", canvas: canvasOf(), status, refused, ...problem });
      return refused ? "refused" : "unreachable";
    }
  }

  function renewResult(): Promise<RenewResult> {
    pending ??= renewOnce().finally(() => {
      pending = undefined;
    });
    return pending;
  }

  return {
    renewable: true,
    async current() {
      const lead = lifetimeMs === undefined ? RENEW_BEFORE_MS : Math.min(RENEW_BEFORE_MS, Math.max(0, lifetimeMs / 2));
      if (expiresAt !== undefined && expiresAt - now() <= lead) await renewResult();
      return token;
    },
    renew: async () => (await renewResult()) === "renewed",
    renewResult,
  };
}
