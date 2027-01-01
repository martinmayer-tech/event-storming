import {
  PersonExistsError,
  ACCOUNT_SETUP_ROLE,
  TEAM_REALM_ROLES,
  TeamDirectoryError,
  type NewPerson,
  type Person,
  type PersonPatch,
  type SetupAction,
  type TeamDirectory,
  type TeamRole,
} from "./team";

/** The most people the team API reads in one list (ADR-0169). */
export const MAX_TEAM_SIZE = 1000;
/** How long the set-password link in the email stays valid: three days. */
const SETUP_LINK_SECONDS = 3 * 24 * 60 * 60;
/** A token this close to expiry counts as expired. */
const RENEW_BEFORE_MS = 30_000;

export interface KeycloakDirectoryOptions {
  /** The Keycloak address the server reaches, such as `http://identity:8080`. */
  baseUrl: string;
  realm: string;
  clientId: string;
  clientSecret: string;
  /** The client whose sign-in page the set-password email ends on. */
  appClientId: string;
  /** Where the set-password email sends the person afterwards. */
  appUrl: string;
  fetch?: typeof fetch;
  now?: () => number;
}

interface UserRepresentation {
  id: string;
  username: string;
  email?: string;
  emailVerified?: boolean;
  firstName?: string;
  lastName?: string;
  enabled?: boolean;
  serviceAccountClientId?: string;
}

interface RoleRepresentation {
  id: string;
  name: string;
}

/** The team role that a set of realm role names gives. Owner wins over Admin, and both over guest (ADR-0231). */
function roleOf(names: ReadonlySet<string>): TeamRole {
  if (names.has(TEAM_REALM_ROLES.owner)) return "owner";
  if (names.has(TEAM_REALM_ROLES.admin)) return "admin";
  if (names.has(TEAM_REALM_ROLES.guest)) return "guest";
  return "member";
}

function isServiceAccount(user: UserRepresentation): boolean {
  return user.serviceAccountClientId !== undefined || user.username.startsWith("service-account-");
}

function toPerson(user: UserRepresentation, role: TeamRole, names?: ReadonlySet<string>): Person {
  return {
    ...(names ? { setupPending: names.has(ACCOUNT_SETUP_ROLE) } : {}),
    id: user.id,
    username: user.username,
    email: user.email ?? null,
    emailVerified: user.emailVerified === true,
    firstName: user.firstName ?? "",
    lastName: user.lastName ?? "",
    enabled: user.enabled !== false,
    role,
  };
}

/** Manages people through the Keycloak admin API with a service account (ADR-0169). */
export function createKeycloakDirectory(options: KeycloakDirectoryOptions): TeamDirectory {
  const doFetch = options.fetch ?? fetch;
  const now = options.now ?? Date.now;
  const base = options.baseUrl.replace(/\/+$/, "");
  const realm = encodeURIComponent(options.realm);
  const admin = `${base}/admin/realms/${realm}`;
  let cached: { token: string; expiresAt: number } | undefined;

  async function token(): Promise<string> {
    if (cached && now() < cached.expiresAt - RENEW_BEFORE_MS) return cached.token;
    const response = await doFetch(`${base}/realms/${realm}/protocol/openid-connect/token`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "client_credentials",
        client_id: options.clientId,
        client_secret: options.clientSecret,
      }).toString(),
    });
    // The status alone, so no secret reaches a log.
    if (!response.ok) throw new TeamDirectoryError(`token ${response.status}`);
    const body = (await response.json()) as { access_token?: unknown; expires_in?: unknown };
    if (typeof body.access_token !== "string" || typeof body.expires_in !== "number") {
      throw new TeamDirectoryError("token body");
    }
    cached = { token: body.access_token, expiresAt: now() + body.expires_in * 1000 };
    return cached.token;
  }

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await token()}` };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return doFetch(`${admin}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function expectOk(response: Response, what: string): Promise<void> {
    if (response.ok) {
      await response.body?.cancel();
      return;
    }
    if (response.status === 409) {
      // Keycloak names the clash, such as "User exists with same username" (ADR-0234).
      const text = await response.text().catch(() => "");
      throw new PersonExistsError(/same email/i.test(text) ? "email" : /same username/i.test(text) ? "username" : undefined);
    }
    await response.body?.cancel();
    throw new TeamDirectoryError(`${what} ${response.status}`);
  }

  async function json<T>(response: Response, what: string): Promise<T> {
    if (!response.ok) {
      await response.body?.cancel();
      throw new TeamDirectoryError(`${what} ${response.status}`);
    }
    return (await response.json()) as T;
  }

  async function roleMembers(name: string): Promise<Set<string>> {
    const users = await json<UserRepresentation[]>(
      await call("GET", `/roles/${encodeURIComponent(name)}/users?first=0&max=${MAX_TEAM_SIZE}`),
      "role members",
    );
    return new Set(users.map((user) => user.id));
  }

  async function realmRoles(id: string): Promise<RoleRepresentation[]> {
    return json<RoleRepresentation[]>(
      await call("GET", `/users/${encodeURIComponent(id)}/role-mappings/realm`),
      "role mappings",
    );
  }

  async function role(name: string): Promise<RoleRepresentation> {
    return json<RoleRepresentation>(await call("GET", `/roles/${encodeURIComponent(name)}`), "role");
  }

  return {
    async list() {
      const [users, owners, admins, guests] = await Promise.all([
        json<UserRepresentation[]>(
          await call("GET", `/users?first=0&max=${MAX_TEAM_SIZE}&briefRepresentation=false`),
          "users",
        ),
        roleMembers(TEAM_REALM_ROLES.owner),
        roleMembers(TEAM_REALM_ROLES.admin),
        roleMembers(TEAM_REALM_ROLES.guest),
      ]);
      return users
        .filter((user) => !isServiceAccount(user))
        .map((user) => {
          const names = new Set<string>();
          if (owners.has(user.id)) names.add(TEAM_REALM_ROLES.owner);
          if (admins.has(user.id)) names.add(TEAM_REALM_ROLES.admin);
          if (guests.has(user.id)) names.add(TEAM_REALM_ROLES.guest);
          return toPerson(user, roleOf(names));
        });
    },
    async get(id) {
      const response = await call("GET", `/users/${encodeURIComponent(id)}`);
      if (response.status === 404) {
        await response.body?.cancel();
        return null;
      }
      const user = await json<UserRepresentation>(response, "user");
      if (isServiceAccount(user)) return null;
      const names = new Set((await realmRoles(id)).map((r) => r.name));
      return toPerson(user, roleOf(names), names);
    },
    async findByEmail(email) {
      const query = new URLSearchParams({ email, exact: "true", briefRepresentation: "false", first: "0", max: "5" });
      const users = await json<UserRepresentation[]>(await call("GET", `/users?${query.toString()}`), "users by email");
      const user = users.find((u) => !isServiceAccount(u) && u.email?.toLowerCase() === email);
      if (!user) return null;
      const names = new Set((await realmRoles(user.id)).map((r) => r.name));
      return toPerson(user, roleOf(names), names);
    },
    async findByUsername(username) {
      const query = new URLSearchParams({ username, exact: "true", briefRepresentation: "false", first: "0", max: "5" });
      const users = await json<UserRepresentation[]>(await call("GET", `/users?${query.toString()}`), "users by name");
      const user = users.find((u) => !isServiceAccount(u) && u.username === username.toLowerCase());
      if (!user) return null;
      const names = new Set((await realmRoles(user.id)).map((r) => r.name));
      return toPerson(user, roleOf(names), names);
    },
    async setSetupPending(id, pending) {
      const path = `/users/${encodeURIComponent(id)}/role-mappings/realm`;
      const held = (await realmRoles(id)).some((r) => r.name === ACCOUNT_SETUP_ROLE);
      if (pending && !held) await expectOk(await call("POST", path, [await role(ACCOUNT_SETUP_ROLE)]), "add set-up role");
      if (!pending && held) await expectOk(await call("DELETE", path, [await role(ACCOUNT_SETUP_ROLE)]), "drop set-up role");
    },
    async create(input: NewPerson) {
      const response = await call("POST", "/users", {
        username: input.username,
        email: input.email,
        // An invited account has no name yet, and gives one through the set-password email (ADR-0232).
        ...(input.firstName ? { firstName: input.firstName } : {}),
        ...(input.lastName ? { lastName: input.lastName } : {}),
        enabled: true,
        emailVerified: false,
      });
      await expectOk(response, "create");
      const id = response.headers.get("location")?.split("/").pop();
      if (!id) throw new TeamDirectoryError("create location");
      return id;
    },
    async update(id, patch: PersonPatch) {
      const { emailVerified, verifyEmailRequired, ...fields } = patch;
      const response = await call("PUT", `/users/${encodeURIComponent(id)}`, {
        ...fields,
        // Sign-in waits for the link to the new address (ADR-0235).
        ...(verifyEmailRequired ? { requiredActions: ["VERIFY_EMAIL"] } : {}),
        // A new address is unproven until the person follows a link. The confirm link proves it (ADR-0182).
        ...(patch.email !== undefined ? { emailVerified: emailVerified === true } : {}),
      });
      await expectOk(response, "update");
    },
    async setRole(id, teamRole) {
      const held = await realmRoles(id);
      const names = Object.values(TEAM_REALM_ROLES) as string[];
      // A person holds at most one of the team realm roles, and a Member holds none (ADR-0231).
      const wanted = teamRole === "member" ? undefined : TEAM_REALM_ROLES[teamRole];
      const drop = held.filter((r) => names.includes(r.name) && r.name !== wanted);
      const path = `/users/${encodeURIComponent(id)}/role-mappings/realm`;
      if (drop.length > 0) await expectOk(await call("DELETE", path, drop), "drop role");
      if (wanted && !held.some((r) => r.name === wanted)) {
        await expectOk(await call("POST", path, [await role(wanted)]), "add role");
      }
    },
    async setEnabled(id, enabled) {
      await expectOk(await call("PUT", `/users/${encodeURIComponent(id)}`, { enabled }), "enable");
    },
    async endSessions(id) {
      await expectOk(await call("POST", `/users/${encodeURIComponent(id)}/logout`), "logout");
    },
    async sendSetupEmail(id, actions: SetupAction[], redirectTo?: string) {
      const query = new URLSearchParams({
        client_id: options.appClientId,
        redirect_uri: redirectTo ?? options.appUrl,
        lifespan: String(SETUP_LINK_SECONDS),
      });
      const response = await call(
        "PUT",
        `/users/${encodeURIComponent(id)}/execute-actions-email?${query.toString()}`,
        actions,
      );
      await response.body?.cancel();
      // Keycloak answers 500 when it has no mail server. The person still exists.
      return response.ok;
    },
    async delete(id) {
      await expectOk(await call("DELETE", `/users/${encodeURIComponent(id)}`), "delete");
    },
    async sendVerifyEmail(id) {
      const query = new URLSearchParams({ client_id: options.appClientId, redirect_uri: options.appUrl });
      const response = await call("PUT", `/users/${encodeURIComponent(id)}/send-verify-email?${query.toString()}`);
      await response.body?.cancel();
      return response.ok;
    },
  };
}
