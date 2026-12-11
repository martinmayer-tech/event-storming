import type { Logger } from "./log";

/** The source renews this long before the access token expires (ADR-0034). */
export const RENEW_BEFORE_MS = 60_000;
/** A provider call that takes longer fails. */
const PROVIDER_TIMEOUT_MS = 10_000;

/** Hands out the access token. A refreshing source renews it before expiry and on demand. */
export interface TokenSource {
  /** True when the source can renew the token. */
  readonly renewable: boolean;
  /** The access token to send now. A refreshing source renews it first when it expires within 60 s. */
  current: () => Promise<string>;
  /** Renews now. Resolves true on success. Parallel calls share one request. */
  renew: () => Promise<boolean>;
}

/** A source for an agent token or a token with no renewal settings. */
export function staticTokenSource(token: string): TokenSource {
  return { renewable: false, current: async () => token, renew: async () => false };
}

export interface RefreshingTokenSourceOptions {
  token: string;
  issuer: string;
  clientId: string;
  refreshToken: string;
  canvas: string;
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
  const { canvas, log } = options;
  let token = options.token;
  let refreshToken = options.refreshToken;
  let expiresAt = jwtExpiry(token);
  let tokenEndpoint: string | undefined;
  let pending: Promise<boolean> | undefined;

  async function post(url: string, body?: URLSearchParams): Promise<Response> {
    return send(url, {
      method: body ? "POST" : "GET",
      headers: body ? { "Content-Type": "application/x-www-form-urlencoded" } : {},
      body,
      signal: AbortSignal.timeout(PROVIDER_TIMEOUT_MS),
    });
  }

  async function endpoint(): Promise<string> {
    if (tokenEndpoint) return tokenEndpoint;
    const response = await post(`${options.issuer}/.well-known/openid-configuration`);
    const document = (await response.json()) as { token_endpoint?: unknown };
    if (!response.ok || typeof document.token_endpoint !== "string") throw new Error("discovery");
    tokenEndpoint = document.token_endpoint;
    return tokenEndpoint;
  }

  async function renewOnce(): Promise<boolean> {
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
      expiresAt = typeof body.expires_in === "number" ? now() + body.expires_in * 1000 : jwtExpiry(token);
      log({ event: "token-renewed", canvas });
      return true;
    } catch {
      // The log names the status only. A provider body can echo the refresh token.
      log({ event: "token-renewal-failed", canvas, status });
      return false;
    }
  }

  function renew(): Promise<boolean> {
    pending ??= renewOnce().finally(() => {
      pending = undefined;
    });
    return pending;
  }

  return {
    renewable: true,
    async current() {
      if (expiresAt !== undefined && expiresAt - now() <= RENEW_BEFORE_MS) await renew();
      return token;
    },
    renew,
  };
}
