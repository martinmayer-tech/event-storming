/**
 * Test-only access tokens for Node clients (ADR-0013).
 *
 * The `e2e-cli` client in the test realm allows the password grant. Browsers never use it.
 */
export const KEYCLOAK_URL = process.env.KEYCLOAK_URL ?? "http://127.0.0.1:8080";
export const REALM = "eventstorming";
/** Each test user's password is the username plus this suffix (deploy/keycloak). */
export const TEST_PASSWORD_SUFFIX = "-test";
const RENEW_BEFORE_MS = 30_000;

export function tokenEndpoint(keycloakUrl: string = KEYCLOAK_URL): string {
  return `${keycloakUrl}/realms/${REALM}/protocol/openid-connect/token`;
}

export interface TokenSourceOptions {
  keycloakUrl?: string;
  fetch?: typeof fetch;
  now?: () => number;
}

/** Returns a function that yields a fresh access token for a test user. */
export function createTokenSource(
  username: string,
  options: TokenSourceOptions = {},
): () => Promise<string> {
  const doFetch = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  let cached: { token: string; expiresAt: number } | undefined;

  return async () => {
    if (cached && now() < cached.expiresAt - RENEW_BEFORE_MS) {
      return cached.token;
    }
    const response = await doFetch(tokenEndpoint(options.keycloakUrl), {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "password",
        client_id: "e2e-cli",
        username,
        password: `${username}${TEST_PASSWORD_SUFFIX}`,
        scope: "openid",
      }).toString(),
    });
    if (!response.ok) {
      throw new Error(`Keycloak refused the test token for ${username}: ${response.status}`);
    }
    const body = (await response.json()) as { access_token: string; expires_in: number };
    cached = { token: body.access_token, expiresAt: now() + body.expires_in * 1000 };
    return cached.token;
  };
}
