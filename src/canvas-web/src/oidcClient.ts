import { UserManager, WebStorageStateStore, type User } from "oidc-client-ts";
import { CALLBACK_PATH, type AuthUser, type IdentityClient } from "./auth";

export interface OidcConfig {
  authority: string;
  clientId: string;
  /** The app origin, such as `http://localhost:5173`. */
  origin: string;
}

function toAuthUser(user: User): AuthUser {
  const { name, email } = user.profile;
  return {
    accessToken: user.access_token,
    username: String(user.profile.preferred_username ?? user.profile.sub),
    expiresAt: (user.expires_at ?? 0) * 1000,
    ...(typeof name === "string" && name ? { name } : {}),
    ...(typeof email === "string" && email ? { email } : {}),
  };
}

/** The code flow with PKCE against the identity provider (ADR-0013). */
export function createOidcClient(config: OidcConfig): IdentityClient {
  const manager = new UserManager({
    authority: config.authority,
    client_id: config.clientId,
    redirect_uri: `${config.origin}${CALLBACK_PATH}`,
    post_logout_redirect_uri: `${config.origin}/`,
    response_type: "code",
    scope: "openid profile email",
    // Renews while the link is up. canvas-web also renews before each connect (ADR-0016).
    automaticSilentRenew: true,
    // Session storage ends with the tab, and no other origin can read it.
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  });

  return {
    async getUser() {
      const user = await manager.getUser();
      return user ? toAuthUser(user) : null;
    },
    signinRedirect: (returnTo) => manager.signinRedirect({ state: returnTo }),
    async signinCallback() {
      const user = await manager.signinRedirectCallback();
      return { user: toAuthUser(user), returnTo: user.state };
    },
    async signoutRedirect() {
      await manager.signoutRedirect();
    },
    // An application-initiated action: the provider shows its page, then returns through the callback (ADR-0182).
    actionRedirect: (action, returnTo) =>
      manager.signinRedirect({ state: returnTo, extraQueryParams: { kc_action: action } }),
    async renew() {
      const user = await manager.signinSilent();
      if (!user) {
        throw new Error("Silent renewal returned no user");
      }
      return toAuthUser(user);
    },
    onUserLoaded(listener) {
      const handler = (user: User) => listener(toAuthUser(user));
      manager.events.addUserLoaded(handler);
      return () => manager.events.removeUserLoaded(handler);
    },
  };
}
