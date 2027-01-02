import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from "jose";

/** The server refuses a longer token before it parses anything. */
export const MAX_TOKEN_LENGTH = 8192;
const MAX_SUBJECT_LENGTH = 255;
const MAX_EMAIL_LENGTH = 254;
/** Clock skew allowed on `nbf` and `iat`. It never extends `exp` (ADR-0016). */
const CLOCK_TOLERANCE_SECONDS = 30;
const ALGORITHMS = ["RS256", "ES256"];
const COMPACT_JWS = /^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/;

export interface VerifiedToken {
  /** The `sub` claim. */
  subject: string;
  email?: string;
  /** True only when the `email_verified` claim is exactly `true`. */
  emailVerified: boolean;
  /** The `preferred_username` claim. */
  username?: string;
  /** The `given_name` claim, the first part of the full name in the avatar tooltip (ADR-0239). */
  givenName?: string;
  /** The `family_name` claim, the last part of the full name in the avatar tooltip (ADR-0239). */
  familyName?: string;
  /** The `exp` claim in milliseconds since the epoch. */
  expiresAt: number;
}

export interface TokenVerifier {
  /** Resolves the verified claims, or rejects with an InvalidTokenError. */
  verify: (token: string) => Promise<VerifiedToken>;
}

export interface TokenVerifierOptions {
  issuer: string;
  audience: string;
  /** Defaults to `${issuer}/protocol/openid-connect/certs`. Ignored when keySet is given. */
  jwksUrl?: string;
  /** A key set to trust instead of the remote one, such as jose `createLocalJWKSet` in tests. */
  keySet?: JWTVerifyGetKey;
  /** The current time in milliseconds since the epoch. Defaults to `Date.now`. Tests inject a clock. */
  now?: () => number;
}

/** A refused token. The message never holds the token. */
export class InvalidTokenError extends Error {
  readonly reason = "invalid-token";
  constructor(detail: string) {
    super(`invalid token: ${detail}`);
    this.name = "InvalidTokenError";
  }
}

/** Counts code points, as the spec and the database do (ADR-0124). */
function optionalString(value: unknown, maxLength: number): string | undefined {
  return typeof value === "string" && value.length > 0 && Array.from(value).length <= maxLength
    ? value
    : undefined;
}

export function createTokenVerifier(options: TokenVerifierOptions): TokenVerifier {
  const issuer = options.issuer;
  const now = options.now ?? Date.now;
  const keySet =
    options.keySet ??
    createRemoteJWKSet(
      new URL(options.jwksUrl ?? `${issuer.replace(/\/+$/, "")}/protocol/openid-connect/certs`),
    );

  return {
    async verify(token) {
      if (typeof token !== "string" || token.length === 0) {
        throw new InvalidTokenError("missing");
      }
      if (token.length > MAX_TOKEN_LENGTH) throw new InvalidTokenError("too long");
      if (!COMPACT_JWS.test(token)) throw new InvalidTokenError("malformed");

      let payload;
      const checkedAt = now();
      try {
        ({ payload } = await jwtVerify(token, keySet, {
          issuer,
          audience: options.audience,
          algorithms: ALGORITHMS,
          clockTolerance: CLOCK_TOLERANCE_SECONDS,
          currentDate: new Date(checkedAt),
          requiredClaims: ["sub", "exp"],
        }));
      } catch (error) {
        // jose error codes name the failed check and never echo the token.
        const code = (error as { code?: unknown } | null)?.code;
        throw new InvalidTokenError(typeof code === "string" ? code : "unverifiable");
      }

      const subject = optionalString(payload.sub, MAX_SUBJECT_LENGTH);
      if (!subject) throw new InvalidTokenError("subject");
      if (typeof payload.exp !== "number") throw new InvalidTokenError("expiry");
      // A token at or past its exp is refused at once, so no connection opens on it.
      if (payload.exp * 1000 <= checkedAt) throw new InvalidTokenError("expired");

      return {
        subject,
        email: optionalString(payload.email, MAX_EMAIL_LENGTH),
        emailVerified: payload.email_verified === true,
        // The token cap bounds the claim. personName cuts it to 64 code points (ADR-0114).
        username: optionalString(payload.preferred_username, MAX_TOKEN_LENGTH),
        givenName: optionalString(payload.given_name, MAX_TOKEN_LENGTH),
        familyName: optionalString(payload.family_name, MAX_TOKEN_LENGTH),
        expiresAt: payload.exp * 1000,
      };
    },
  };
}
