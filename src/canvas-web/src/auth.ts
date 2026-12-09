/**
 * Human sign-in through OpenID Connect (ADR-0013).
 *
 * `IdentityClient` wraps oidc-client-ts, so the logic here runs in tests without a browser redirect.
 */
export const CALLBACK_PATH = "/auth/callback";
const MAX_USERNAME_LENGTH = 64;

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
  /** Calls the listener after each silent renewal. Returns an unsubscribe function. */
  onUserLoaded(listener: (user: AuthUser) => void): () => void;
}

export interface AuthSession {
  readonly username: string;
  /** Returns the current access token. The client renews it before expiry. */
  getAccessToken(): string;
  signOut(): Promise<void>;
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
  return username.length > MAX_USERNAME_LENGTH ? username.slice(0, MAX_USERNAME_LENGTH) : username;
}

function sessionFor(client: IdentityClient, first: AuthUser): AuthSession {
  let current = first;
  client.onUserLoaded((user) => {
    current = user;
  });
  return {
    username: displayName(first.username),
    getAccessToken: () => current.accessToken,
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
): Promise<AuthSession | null> {
  if (location.pathname === CALLBACK_PATH) {
    let result: { user: AuthUser; returnTo: unknown };
    try {
      result = await client.signinCallback();
    } catch {
      throw new SignInError();
    }
    replacePath(safeReturnPath(result.returnTo));
    return sessionFor(client, result.user);
  }

  const user = await client.getUser();
  if (user && user.expiresAt > now()) {
    return sessionFor(client, user);
  }
  await client.signinRedirect(`${location.pathname}${location.search}`);
  return null;
}
