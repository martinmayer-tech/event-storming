import { randomUUID } from "node:crypto";
import { PersonExistsError, type Person, type SetupAction, type TeamDirectory, type TeamRole } from "../src/team";

export interface MemoryTeamDirectory extends TeamDirectory {
  /** Adds a person directly, as a test fixture. */
  seed: (person: Partial<Person> & { username: string; role?: TeamRole }) => Person;
  /** Every email the directory was asked to send, with where it ends. */
  mail: { id: string; actions: SetupAction[]; redirectTo?: string }[];
  /** People sent the email that confirms a changed address (0000158). */
  verifyMail: string[];
  /** People whose sessions ended. */
  endedSessions: string[];
  /** Set to false to act like Keycloak without a mail server. */
  mailWorks: boolean;
  /** The required actions that an update added, by person (ADR-0235). */
  requiredActions: Map<string, string[]>;
}

/** A team directory in memory with the same rules as Keycloak. */
export function createMemoryTeamDirectory(): MemoryTeamDirectory {
  const people = new Map<string, Person>();
  const copy = (person: Person): Person => ({ ...person });
  const clash = (id: string | null, username?: string, email?: string | null) =>
    [...people.values()].some(
      (p) => p.id !== id && ((username !== undefined && p.username === username) || (email && p.email === email)),
    );

  const directory: MemoryTeamDirectory = {
    mail: [],
    verifyMail: [],
    endedSessions: [],
    mailWorks: true,
    requiredActions: new Map(),
    seed(input) {
      const person: Person = {
        id: input.id ?? randomUUID(),
        username: input.username,
        email: input.email ?? `${input.username}@example.com`,
        emailVerified: input.emailVerified ?? true,
        firstName: input.firstName ?? input.username,
        lastName: input.lastName ?? "Test",
        enabled: input.enabled ?? true,
        role: input.role ?? "member",
        setupPending: input.setupPending ?? false,
      };
      people.set(person.id, person);
      return copy(person);
    },
    async list() {
      return [...people.values()].map(copy);
    },
    async get(id) {
      const person = people.get(id);
      return person ? copy(person) : null;
    },
    async findByEmail(email) {
      const person = [...people.values()].find((p) => p.email?.toLowerCase() === email);
      return person ? copy(person) : null;
    },
    async findByUsername(username) {
      const person = [...people.values()].find((p) => p.username === username);
      return person ? copy(person) : null;
    },
    async setSetupPending(id, pending) {
      const person = people.get(id);
      if (person) person.setupPending = pending;
    },
    async create(input) {
      if (clash(null, input.username, input.email)) throw new PersonExistsError();
      const id = randomUUID();
      people.set(id, { id, ...input, emailVerified: false, enabled: true, role: "member", setupPending: false });
      return id;
    },
    async update(id, patch) {
      const person = people.get(id);
      if (!person) throw new Error("no such person");
      if (clash(id, patch.username)) throw new PersonExistsError("username");
      if (clash(id, undefined, patch.email)) throw new PersonExistsError("email");
      const { emailVerified, verifyEmailRequired, ...fields } = patch;
      Object.assign(person, fields);
      if (patch.email !== undefined) person.emailVerified = emailVerified === true;
      if (verifyEmailRequired) directory.requiredActions.set(id, ["VERIFY_EMAIL"]);
    },
    async setRole(id, role) {
      const person = people.get(id);
      if (person) person.role = role;
    },
    async setEnabled(id, enabled) {
      const person = people.get(id);
      if (person) person.enabled = enabled;
    },
    async endSessions(id) {
      directory.endedSessions.push(id);
    },
    async sendSetupEmail(id, actions, redirectTo) {
      if (!directory.mailWorks) return false;
      directory.mail.push({ id, actions, ...(redirectTo !== undefined ? { redirectTo } : {}) });
      return true;
    },
    async delete(id) {
      people.delete(id);
    },
    async sendVerifyEmail(id) {
      if (!directory.mailWorks) return false;
      directory.verifyMail.push(id);
      return true;
    },
  };
  return directory;
}
