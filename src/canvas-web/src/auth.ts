/**
 * Human sign-in through OpenID Connect (ADR-0013).
 *
 * `IdentityClient` wraps oidc-client-ts, so the logic here runs in tests without a browser redirect.
 */
export const CALLBACK_PATH = "/auth/callback";
const MAX_USERNAME_LENGTH = 64;
/** A token with less time left than this is renewed before it reaches the provider (ADR-0016). */
export const RENEWAL_MARGIN_MS = 30_000;

/** Returns the bearer token for a REST call, now or after a renewal (ADR-0092). */
export type BearerSource = () => string | Promise<string>;

export interface AuthUser {
  accessToken: string;
  username: string;
  /** Expiry of the access token, in milliseconds since the epoch. */
  expiresAt: number;
}

export interface IdentityClient {
  getUser(): Promise<AuthUser | null>;
  signinRedirect(returnTo: string): Promise<void>;
  /** Completes the code flow and returns the user and the path to return to. */
  signinCallback(): Promise<{ user: AuthUser; returnTo: unknown }>;
  signoutRedirect(): Promise<void>;
  /** Fetches a fresh access token through silent renewal. Rejects when renewal fails. */
  renew(): Promise<AuthUser>;
  /** Calls the listener after each silent renewal. Returns an unsubscribe function. */
  onUserLoaded(listener: (user: AuthUser) => void): () => void;
}

export interface TokenOptions {
  /** Renews even when the token looks valid, as after the server refused it. */
  forceRenewal?: boolean;
}

export interface AuthSession {
  readonly username: string;
  /**
   * Returns an access token with at least 30 s left. A token closer to expiry is renewed first.
   * Rejects with `RenewalError` when renewal fails. The session stays, so the next call tries again.
   */
  getAccessToken(options?: TokenOptions): Promise<string>;
  /** Returns the last token without renewal, for callers that cannot wait. */
  currentAccessToken(): string;
  signOut(): Promise<void>;
}

/** Silent renewal failed. `offline` tells whether the browser had no network at the time. */
export class RenewalError extends Error {
  /**
   * `ended` tells whether the identity provider refused the renewal, so only a new sign-in helps.
   * Any other failure may pass on a later try (ADR-0073).
   */
  constructor(
    readonly offline: boolean,
    readonly ended = false,
  ) {
    super(ended ? "Token renewal refused" : offline ? "Token renewal failed while offline" : "Token renewal failed");
    this.name = "RenewalError";
  }
}

/** OAuth error codes that mean the sign-in session has ended, so a later renewal cannot pass. */
const SESSION_END_CODES = new Set(["invalid_grant", "login_required", "interaction_required", "consent_required"]);

/** Tells whether a renewal failure carries a session-ending OAuth code, as an `oidc-client-ts` ErrorResponse does. */
export function endsSession(error: unknown): boolean {
  const code = typeof error === "object" && error !== null ? (error as { error?: unknown }).error : undefined;
  return typeof code === "string" && SESSION_END_CODES.has(code);
}

export class SignInError extends Error {
  constructor() {
    super("Sign-in failed");
    this.name = "SignInError";
  }
}

export interface Location {
  pathname: string;
  search: string;
}

/** Accepts only a same-site path, so a crafted state cannot redirect elsewhere. */
export function safeReturnPath(value: unknown): string {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
    return "/";
  }
  if (value.startsWith(CALLBACK_PATH)) {
    return "/";
  }
  return value;
}

export function displayName(username: string): string {
  // Count code points, as the server personName does (ADR-0113).
  return Array.from(username).slice(0, MAX_USERNAME_LENGTH).join("");
}

function browserIsOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine;
}

function sessionFor(
  client: IdentityClient,
  first: AuthUser,
  now: () => number,
  isOnline: () => boolean,
): AuthSession {
  let current = first;
  // Concurrent calls share one renewal.
  let renewal: Promise<AuthUser> | null = null;
  client.onUserLoaded((user) => {
    current = user;
  });

  async function renew(): Promise<string> {
    renewal ??= client.renew().finally(() => {
      renewal = null;
    });
    try {
      current = await renewal;
    } catch (error) {
      throw new RenewalError(!isOnline(), endsSession(error));
    }
    return current.accessToken;
  }

  return {
    username: displayName(first.username),
    async getAccessToken(options = {}) {
      if (!options.forceRenewal && current.expiresAt - now() >= RENEWAL_MARGIN_MS) {
        return current.accessToken;
      }
      return renew();
    },
    currentAccessToken: () => current.accessToken,
    signOut: () => client.signoutRedirect(),
  };
}

/**
 * Signs the visitor in. Returns a session, or null when the page leaves for the identity provider.
 * Throws `SignInError` when the callback fails.
 */
export async function startAuth(
  client: IdentityClient,
  location: Location,
  replacePath: (path: string) => void,
  now: () => number = Date.now,
  isOnline: () => boolean = browserIsOnline,
): Promise<AuthSession | null> {
  if (location.pathname === CALLBACK_PATH) {
    let result: { user: AuthUser; returnTo: unknown };
    try {
      result = await client.signinCallback();
    } catch {
      throw new SignInError();
    }
    replacePath(safeReturnPath(result.returnTo));
    return sessionFor(client, result.user, now, isOnline);
  }

  const user = await client.getUser();
  if (user && user.expiresAt > now()) {
    return sessionFor(client, user, now, isOnline);
  }
  await client.signinRedirect(`${location.pathname}${location.search}`);
  return null;
}
