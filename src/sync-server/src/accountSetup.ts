import type { IncomingMessage } from "node:http";
import type { AccessStore, AccessUser } from "./access";
import { ApiError, readJsonBody } from "./api";
import type { Logger } from "./index";
import { createRateLimiter, type RateLimiter } from "./rateLimit";
import { parseEmail, parseName, PersonExistsError, USERNAME_RULE, type Person, type TeamDirectory } from "./team";

export { USERNAME_RULE };

/** The username checks one person in set-up may make in a minute (ADR-0233). */
export const AVAILABILITY_LIMIT = 30;
export const AVAILABILITY_WINDOW_MS = 60_000;

const SETUP_FIELDS: readonly string[] = ["email", "username", "firstName", "lastName"];

export interface AccountSetupDeps {
  directory: TeamDirectory;
  accessStore: AccessStore;
  /** Where the verification link of a changed address ends. */
  appUrl: string;
  log: Logger;
}

/** What the set-up form saves. */
export interface SetupForm {
  email: string;
  username: string;
  firstName: string;
  lastName: string;
}

export type Availability = { available: true; reason: null } | { available: false; reason: "format" | "taken" };

/** Refuses a caller whose account is not in set-up. */
function requireSetup(person: Person): void {
  if (person.setupPending !== true) throw new ApiError(403, "not-in-setup");
}

function parseUsername(value: unknown): string {
  if (typeof value !== "string" || !USERNAME_RULE.test(value)) throw new ApiError(400, "invalid-username");
  return value;
}

/** Reads the set-up body. The address comes first, so a body without one names the address. */
export function parseSetupForm(body: unknown): SetupForm {
  if (typeof body !== "object" || body === null || Array.isArray(body)) throw new ApiError(400, "invalid-body");
  const fields = body as Record<string, unknown>;
  if (!Object.keys(fields).every((key) => SETUP_FIELDS.includes(key))) throw new ApiError(400, "invalid-body");
  return {
    email: parseEmail(fields.email),
    username: parseUsername(fields.username),
    firstName: parseName(fields.firstName),
    lastName: parseName(fields.lastName),
  };
}

/** The set-up routes under `/api/v1/team/me` (ADR-0233, ADR-0235). */
export function createAccountSetup(deps: AccountSetupDeps, limiter: RateLimiter = defaultLimiter()) {
  const { directory, accessStore, log } = deps;

  /** Answers whether `name` is free for the person. Their own current name is. */
  async function availability(person: Person, name: string): Promise<Availability> {
    if (!USERNAME_RULE.test(name)) return { available: false, reason: "format" };
    if (name === person.username) return { available: true, reason: null };
    const holder = await directory.findByUsername(name);
    return holder && holder.id !== person.id ? { available: false, reason: "taken" } : { available: true, reason: null };
  }

  /**
   * Turns each pending invite to the invited address into a membership. The invite link proved the
   * address, the same proof that opening the board uses (ADR-0235).
   */
  async function acceptInvites(person: Person): Promise<void> {
    if (!person.email || !person.emailVerified) return;
    const user: AccessUser = { subject: person.id, email: person.email, emailVerified: true };
    for (const canvas of await accessStore.canvasesOf(user)) {
      if (canvas.invited) await accessStore.resolveRole(canvas.canvasId, user);
    }
  }

  return {
    get(person: Person) {
      requireSetup(person);
      return { email: person.email ?? "", username: person.username, firstName: person.firstName, lastName: person.lastName };
    },

    async check(person: Person, url: string): Promise<Availability> {
      requireSetup(person);
      if (!limiter.take(person.id)) throw new ApiError(429, "rate-limited");
      const name = new URL(url, "http://localhost").searchParams.get("name") ?? "";
      return availability(person, name);
    },

    async finish(person: Person, request: IncomingMessage): Promise<{ emailChanged: boolean; verificationSent: boolean }> {
      requireSetup(person);
      const form = parseSetupForm(await readJsonBody(request));
      if (!(await availability(person, form.username)).available) throw new ApiError(409, "username-taken");
      const emailChanged = form.email !== person.email;
      if (emailChanged) {
        const holder = await directory.findByEmail(form.email);
        if (holder && holder.id !== person.id) throw new ApiError(409, "email-unavailable");
        // The invites name the invited address, which the account is about to leave.
        await acceptInvites(person);
      }
      try {
        await directory.update(person.id, {
          username: form.username,
          firstName: form.firstName,
          lastName: form.lastName,
          ...(emailChanged ? { email: form.email, verifyEmailRequired: true } : {}),
        });
      } catch (error) {
        // Keycloak's own uniqueness check settles a race with another person.
        if (error instanceof PersonExistsError) {
          throw new ApiError(409, error.field === "email" ? "email-unavailable" : "username-taken");
        }
        throw error;
      }
      await directory.setSetupPending(person.id, false);
      let mailSent = false;
      if (emailChanged) {
        mailSent = await directory.sendSetupEmail(person.id, ["VERIFY_EMAIL"], deps.appUrl).catch(() => false);
        // Sign-in waits for the new link, so no session may outlast the change.
        await directory.endSessions(person.id);
      }
      log({ event: "account-setup-done", target: person.id, emailChanged, mailSent });
      return { emailChanged, verificationSent: mailSent };
    },
  };
}

function defaultLimiter(): RateLimiter {
  return createRateLimiter({ limit: AVAILABILITY_LIMIT, windowMs: AVAILABILITY_WINDOW_MS });
}

export type AccountSetup = ReturnType<typeof createAccountSetup>;
