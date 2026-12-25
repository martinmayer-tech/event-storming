import type { BearerSource } from "./auth";
/** Client for the team API (ADR-0169, src/sync-server/docs/openapi.yaml). */

export type TeamRole = "owner" | "admin" | "member";

/** A person in the team, as the team API shows them. */
export interface Person {
  /** The Keycloak user id, which is also the subject of their tokens. */
  id: string;
  username: string;
  email: string | null;
  emailVerified: boolean;
  firstName: string;
  lastName: string;
  /** False once someone removed the person. */
  enabled: boolean;
  role: TeamRole;
}

export interface NewPerson {
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  role: TeamRole;
}

export interface PersonPatch {
  email?: string;
  firstName?: string;
  lastName?: string;
  role?: TeamRole;
}

/** The answer to an add or an edit. `mailSent` tells whether Keycloak sent the set-up email. */
export interface PersonChange {
  person: Person;
  mailSent: boolean;
}

export interface TeamApi {
  me(): Promise<Person>;
  list(): Promise<Person[]>;
  create(input: NewPerson): Promise<PersonChange>;
  update(id: string, patch: PersonPatch): Promise<PersonChange>;
  /** Removes the person. `boards` counts the boards the inheritor took over. */
  remove(id: string, inheritor: string): Promise<{ person: Person; boards: number }>;
  restore(id: string): Promise<Person>;
  /** Returns false when Keycloak could not send the email. */
  sendSetupEmail(id: string): Promise<boolean>;
}

export class TeamApiError extends Error {
  /**
   * @param status The HTTP status of the refusal.
   * @param code The `error` field of the response body, such as `last-owner`, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The server refused the change (${status}).`);
    this.name = "TeamApiError";
  }
}

/** True when a person with `actor` may change, remove, or restore a person with `target` (ADR-0169). */
export function mayManage(actor: TeamRole, target: TeamRole): boolean {
  if (actor === "owner") return true;
  return actor === "admin" && target === "member";
}

/** True when a person with `actor` may give `role` to someone. Admins give Member only. */
export function mayGrant(actor: TeamRole, role: TeamRole): boolean {
  if (actor === "owner") return true;
  return actor === "admin" && role === "member";
}

/** Removed when disabled, and waiting while the email is unverified (ADR-0171). */
export function personState(person: Person): "active" | "waiting" | "removed" {
  if (!person.enabled) return "removed";
  return person.emailVerified ? "active" : "waiting";
}

async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // An empty or non-JSON body carries no code.
  }
  return undefined;
}

export function createTeamApi(
  baseUrl: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): TeamApi {
  const teamPath = `${baseUrl}/api/v1/team`;

  async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers = new Headers({ Authorization: `Bearer ${await getToken()}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    const response = await doFetch(`${teamPath}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) throw new TeamApiError(response.status, await errorCode(response));
    return (await response.json()) as T;
  }

  const personPath = (id: string) => `/people/${encodeURIComponent(id)}`;

  return {
    me: () => call<Person>("GET", "/me"),
    async list() {
      return (await call<{ people: Person[] }>("GET", "/people")).people;
    },
    async create(input) {
      const { person, mailSent } = await call<PersonChange>("POST", "/people", input);
      return { person, mailSent };
    },
    async update(id, patch) {
      const { person, mailSent } = await call<PersonChange>("PATCH", personPath(id), patch);
      return { person, mailSent };
    },
    async remove(id, inheritor) {
      const { person, boards } = await call<{ person: Person; boards: number }>(
        "POST",
        `${personPath(id)}/remove`,
        { inheritor },
      );
      return { person, boards };
    },
    async restore(id) {
      return (await call<{ person: Person }>("POST", `${personPath(id)}/restore`)).person;
    },
    async sendSetupEmail(id) {
      return (await call<{ mailSent: boolean }>("POST", `${personPath(id)}/setup-email`)).mailSent;
    },
  };
}
