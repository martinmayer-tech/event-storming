import { createKeycloakDirectory } from "./keycloakDirectory";
import type { TeamDirectory } from "./team";

/** A team setting that the server can't use. The message names the variable, never its value. */
export class TeamConfigError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "TeamConfigError";
  }
}

/**
 * Builds the Keycloak directory from the environment (ADR-0169). Returns undefined without
 * `TEAM_CLIENT_SECRET`, so the team API answers 503 and the rest of the server runs as before.
 */
export function parseTeamConfig(
  env: Record<string, string | undefined>,
  issuer: string,
  allowedOrigins: readonly string[],
): TeamDirectory | undefined {
  const secret = env.TEAM_CLIENT_SECRET?.trim();
  if (!secret) return undefined;
  const match = /^(https?:\/\/[^/]+(?:\/.*?)?)\/realms\/([^/]+)\/?$/.exec(issuer);
  if (!match) throw new TeamConfigError("OIDC_ISSUER must end in /realms/{realm} for the team API");
  const [, issuerBase, realm] = match as unknown as [string, string, string];
  const baseUrl = env.KEYCLOAK_URL?.trim() || issuerBase;
  if (!/^https?:\/\/[^\s/]+(\/[^\s]*)?$/.test(baseUrl)) {
    throw new TeamConfigError("KEYCLOAK_URL must be an http or https address");
  }
  const appUrl = allowedOrigins[0];
  if (!appUrl) throw new TeamConfigError("ALLOWED_ORIGINS is not set");
  return createKeycloakDirectory({
    baseUrl,
    realm: decodeURIComponent(realm),
    clientId: env.TEAM_CLIENT_ID?.trim() || "sync-server-team",
    clientSecret: secret,
    appClientId: env.TEAM_APP_CLIENT_ID?.trim() || "canvas-web",
    appUrl,
  });
}
