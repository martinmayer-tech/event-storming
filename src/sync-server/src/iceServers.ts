/**
 * The ICE servers for proximity voice (0000025, ADR-0036). The TURN credential follows the
 * coturn `use-auth-secret` scheme: the username holds an expiry, and the credential is the base64
 * HMAC-SHA1 of the username with the shared secret. The secret never leaves the server.
 */
import { createHmac } from "node:crypto";

/** The lifetime of a TURN credential in seconds. */
export const ICE_CREDENTIAL_TTL_S = 3600;
/** The most URLs `TURN_URLS` may hold. */
const MAX_TURN_URLS = 10;
/** The longest URL `TURN_URLS` may hold. */
const MAX_TURN_URL_LENGTH = 256;
/** The shortest shared secret. */
const MIN_TURN_SECRET_LENGTH = 16;
const TURN_URL_PATTERN = /^(stun|turn|turns):\S+$/;

export interface TurnConfig {
  urls: string[];
  /** The coturn shared secret. Without it the route returns the URLs with no credential. */
  secret?: string;
}

export interface IceServer {
  urls: string[];
  username?: string;
  credential?: string;
}

export interface IceServerList {
  iceServers: IceServer[];
  ttl: number;
}

/** A bad `TURN_URLS` or `TURN_SECRET`. The message never holds the secret. */
export class TurnConfigError extends Error {}

/**
 * Reads `TURN_URLS` and `TURN_SECRET`. Returns undefined when `TURN_URLS` is unset or blank.
 * Throws `TurnConfigError` for a bad URL, too many URLs, a short secret, or a secret with no URLs.
 */
export function parseTurnConfig(env: Record<string, string | undefined>): TurnConfig | undefined {
  const rawUrls = env.TURN_URLS?.trim() ?? "";
  const secret = env.TURN_SECRET?.trim() || undefined;
  if (rawUrls === "") {
    if (secret !== undefined) throw new TurnConfigError("TURN_SECRET is set but TURN_URLS is not");
    return undefined;
  }
  const urls = rawUrls.split(",").map((url) => url.trim());
  if (urls.length > MAX_TURN_URLS) throw new TurnConfigError(`TURN_URLS holds more than ${MAX_TURN_URLS} URLs`);
  for (const url of urls) {
    if (url.length > MAX_TURN_URL_LENGTH || !TURN_URL_PATTERN.test(url)) {
      throw new TurnConfigError("TURN_URLS holds an entry that is not a stun:, turn:, or turns: URL");
    }
  }
  if (secret !== undefined && secret.length < MIN_TURN_SECRET_LENGTH) {
    throw new TurnConfigError(`TURN_SECRET holds fewer than ${MIN_TURN_SECRET_LENGTH} characters`);
  }
  return secret === undefined ? { urls } : { urls, secret };
}

/** The ICE servers for one person. `nowMs` is the current time in milliseconds. */
export function iceServersFor(subject: string, config: TurnConfig | undefined, nowMs: number): IceServerList {
  if (!config) return { iceServers: [], ttl: ICE_CREDENTIAL_TTL_S };
  if (config.secret === undefined) return { iceServers: [{ urls: config.urls }], ttl: ICE_CREDENTIAL_TTL_S };
  const username = `${Math.floor(nowMs / 1000) + ICE_CREDENTIAL_TTL_S}:${subject}`;
  const credential = createHmac("sha1", config.secret).update(username).digest("base64");
  return { iceServers: [{ urls: config.urls, username, credential }], ttl: ICE_CREDENTIAL_TTL_S };
}
