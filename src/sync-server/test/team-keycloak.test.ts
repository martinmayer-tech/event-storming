import { randomUUID } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createTokenVerifier } from "../src/auth";
import { createSyncServer } from "../src/index";
import { createKeycloakDirectory } from "../src/keycloakDirectory";
import type { MailMessage } from "../src/mailer";
import type { Person, TeamDirectory } from "../src/team";

/** A Keycloak with the test realm, such as `http://127.0.0.1:8080`. Without it the suite skips. */
const keycloakUrl = process.env.TEST_KEYCLOAK_URL;
const describeWithKeycloak = keycloakUrl ? describe : describe.skip;
/** The Mailpit that the test realm sends mail to, such as `http://127.0.0.1:8025` (ADR-0172). */
const mailpitUrl = process.env.TEST_MAILPIT_URL;
const ORIGIN = "http://127.0.0.1:5173";

/** Sets a password through the admin API with the team service account, as a test fixture. */
async function setPassword(id: string, password: string): Promise<void> {
  const tokenResponse = await fetch(`${keycloakUrl}/realms/eventstorming/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: "sync-server-team",
      client_secret: "eventstorming-team-secret",
    }).toString(),
  });
  const { access_token: admin } = (await tokenResponse.json()) as { access_token: string };
  const response = await fetch(`${keycloakUrl}/admin/realms/eventstorming/users/${id}/reset-password`, {
    method: "PUT",
    headers: { Authorization: `Bearer ${admin}`, "Content-Type": "application/json" },
    body: JSON.stringify({ type: "password", value: password, temporary: false }),
  });
  if (!response.ok) throw new Error(`no password for ${id}: ${response.status}`);
}

async function passwordToken(username: string): Promise<string> {
  const response = await fetch(`${keycloakUrl}/realms/eventstorming/protocol/openid-connect/token`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "password",
      client_id: "e2e-cli",
      username,
      password: `${username}-test`,
      scope: "openid",
    }).toString(),
  });
  if (!response.ok) throw new Error(`no token for ${username}: ${response.status}`);
  return ((await response.json()) as { access_token: string }).access_token;
}

describeWithKeycloak("req-001 team API against a real Keycloak", () => {
  let directory: TeamDirectory;
  let server: Awaited<ReturnType<typeof createSyncServer>>;
  const name = `team-${randomUUID().slice(0, 8)}`;

  beforeAll(async () => {
    directory = createKeycloakDirectory({
      baseUrl: keycloakUrl ?? "",
      realm: "eventstorming",
      clientId: "sync-server-team",
      clientSecret: "eventstorming-team-secret",
      appClientId: "canvas-web",
      appUrl: ORIGIN,
    });
    // The verifier reads the issuer from a token, so the address matches what Keycloak signs.
    const issuer = JSON.parse(atob((await passwordToken("carol")).split(".")[1] ?? "")).iss as string;
    server = await createSyncServer({
      port: 0,
      auth: { verifier: createTokenVerifier({ issuer, audience: "sync-server", jwksUrl: `${keycloakUrl}/realms/eventstorming/protocol/openid-connect/certs` }) },
      allowedOrigins: [ORIGIN],
      logger: () => {},
      teamDirectory: directory,
    });
  });

  afterAll(async () => {
    await server?.stop();
  });

  async function call(username: string, method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await passwordToken(username)}`, Origin: ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  it("reads the team roles of the test realm and hides the service account", async () => {
    const people = await directory.list();
    const roles = Object.fromEntries(people.map((p) => [p.username, p.role]));
    expect(roles).toMatchObject({ alice: "owner", bob: "admin", carol: "member" });
    expect(people.some((p) => p.username.startsWith("service-account-"))).toBe(false);
  });

  it("AC-1 and AC-2: an Owner and an Admin manage a person in Keycloak", async () => {
    const me = await call("bob", "GET", "/api/v1/team/me");
    expect(((await me.json()) as Person).role).toBe("admin");

    const added = await call("alice", "POST", "/api/v1/team/people", {
      username: name,
      email: `${name}@example.test`,
      firstName: "Team",
      lastName: "Test",
    });
    expect(added.status).toBe(201);
    // Keycloak sends the email only when Mailpit runs beside it (ADR-0172).
    const { person, mailSent } = (await added.json()) as { person: Person; mailSent: boolean };
    expect(person).toMatchObject({ username: name, role: "member", enabled: true, emailVerified: false });
    expect(typeof mailSent).toBe("boolean");

    const renamed = await call("bob", "PATCH", `/api/v1/team/people/${person.id}`, { lastName: "Renamed" });
    expect(renamed.status).toBe(200);
    expect((await directory.get(person.id))?.lastName).toBe("Renamed");
    expect((await call("bob", "PATCH", `/api/v1/team/people/${person.id}`, { role: "admin" })).status).toBe(403);

    // 0000159: an Owner can't demote another Owner, so the loop stops short of Owner.
    for (const role of ["admin", "member"] as const) {
      const changed = await call("alice", "PATCH", `/api/v1/team/people/${person.id}`, { role });
      expect(changed.status).toBe(200);
      expect((await directory.get(person.id))?.role).toBe(role);
    }

    const duplicate = await call("alice", "POST", "/api/v1/team/people", {
      username: name,
      email: `other-${name}@example.test`,
      firstName: "Team",
      lastName: "Test",
    });
    expect(duplicate.status).toBe(409);
  });

  it.skipIf(!mailpitUrl)("0000156 REQ-001 AC-1: a new person gets the set-up email in Mailpit", async () => {
    const username = `mail-${randomUUID().slice(0, 8)}`;
    const email = `${username}@example.test`;
    const added = await call("alice", "POST", "/api/v1/team/people", { username, email, firstName: "Mail", lastName: "Test" });
    expect(added.status).toBe(201);
    expect(((await added.json()) as { mailSent: boolean }).mailSent).toBe(true);
    const found = (await (await fetch(`${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as {
      messages: { ID: string }[];
    };
    expect(found.messages).toHaveLength(1);
    const message = (await (await fetch(`${mailpitUrl}/api/v1/message/${found.messages[0]?.ID}`)).json()) as { Text: string };
    // The link opens the Keycloak page that verifies the address and sets a password.
    expect(message.Text).toContain("/realms/eventstorming/login-actions/action-token?key=");
  });
  /** The one message Mailpit holds for an address, with its subject and text. */
  async function mailTo(email: string): Promise<{ Subject: string; Text: string; HTML: string }> {
    const found = (await (await fetch(`${mailpitUrl}/api/v1/search?query=${encodeURIComponent(`to:${email}`)}`)).json()) as {
      messages: { ID: string }[];
    };
    expect(found.messages).toHaveLength(1);
    return (await (await fetch(`${mailpitUrl}/api/v1/message/${found.messages[0]?.ID}`)).json()) as {
      Subject: string;
      Text: string;
      HTML: string;
    };
  }

  it.skipIf(!mailpitUrl)("0000158 REQ-001 AC-1: a new person gets an invitation, not an account update", async () => {
    const username = `invite-${randomUUID().slice(0, 8)}`;
    const email = `${username}@example.test`;
    const added = await call("alice", "POST", "/api/v1/team/people", { username, email, firstName: "Invite", lastName: "Test" });
    expect(((await added.json()) as { mailSent: boolean }).mailSent).toBe(true);
    const message = await mailTo(email);
    expect(message.Subject).toBe("Your invitation to EventStorming");
    expect(message.Text).toContain("invited to join EventStorming");
    expect(message.HTML).toContain("Choose a password");
    expect(`${message.Subject} ${message.Text}`).not.toMatch(/administrator|Update Your Account|Verify Email/i);
  });

  it.skipIf(!mailpitUrl)("0000158 REQ-001 AC-2: a changed address gets a request to confirm it", async () => {
    const username = `change-${randomUUID().slice(0, 8)}`;
    const added = await call("alice", "POST", "/api/v1/team/people", {
      username,
      email: `${username}@example.test`,
      firstName: "Change",
      lastName: "Test",
    });
    const { person } = (await added.json()) as { person: Person };
    const email = `${username}-new@example.test`;
    const changed = await call("alice", "PATCH", `/api/v1/team/people/${person.id}`, { email });
    expect(((await changed.json()) as { mailSent: boolean }).mailSent).toBe(true);
    const message = await mailTo(email);
    expect(message.Subject).toBe("Confirm your email address for EventStorming");
    expect(message.Text).toContain("/realms/eventstorming/login-actions/action-token?key=");
    expect(message.Text).not.toMatch(/invit/i);
  });

  it("0000166 REQ-002 AC-3: a person's own new email changes in Keycloak only after the confirm link", async () => {
    const username = `self-${randomUUID().slice(0, 8)}`;
    const added = await call("alice", "POST", "/api/v1/team/people", {
      username,
      email: `${username}@example.test`,
      firstName: "Self",
      lastName: "Test",
    });
    const { person } = (await added.json()) as { person: Person };
    await setPassword(person.id, `${username}-test`);
    const sent: MailMessage[] = [];
    const issuer = JSON.parse(atob((await passwordToken("carol")).split(".")[1] ?? "")).iss as string;
    const own = await createSyncServer({
      port: 0,
      auth: { verifier: createTokenVerifier({ issuer, audience: "sync-server", jwksUrl: `${keycloakUrl}/realms/eventstorming/protocol/openid-connect/certs` }) },
      allowedOrigins: [ORIGIN],
      logger: () => {},
      teamDirectory: directory,
      mailer: { send: async (message) => (sent.push(message), true) },
    });
    try {
      const headers = { Authorization: `Bearer ${await passwordToken(username)}`, Origin: ORIGIN, "Content-Type": "application/json" };
      const base = `http://127.0.0.1:${own.port}/api/v1/team`;
      const email = `${username}-new@example.test`;
      const changed = await fetch(`${base}/me`, { method: "PATCH", headers, body: JSON.stringify({ email, firstName: "Selma" }) });
      expect(changed.status).toBe(202);
      expect(await directory.get(person.id)).toMatchObject({ firstName: "Selma", email: `${username}@example.test` });
      const refused = await fetch(`${base}/me`, { method: "PATCH", headers, body: JSON.stringify({ role: "owner" }) });
      expect(refused.status).toBe(403);
      const link = sent.find((message) => message.to === email)?.text ?? "";
      const token = /\/account\/confirm-email\?token=([A-Za-z0-9_-]{43})$/m.exec(link)?.[1];
      const confirmed = await fetch(`${base}/email-change/confirm`, {
        method: "POST",
        headers: { Origin: ORIGIN, "Content-Type": "application/json" },
        body: JSON.stringify({ token }),
      });
      expect(await confirmed.json()).toEqual({ status: "applied", email });
      expect(await directory.get(person.id)).toMatchObject({ email, emailVerified: true, role: "member" });
    } finally {
      await own.stop();
      await directory.delete(person.id);
    }
  });

  it("0000159 AC-2 and AC-4: removal deletes the account in Keycloak, and a Member can't inherit", async () => {
    const people = await directory.list();
    const target = people.find((p) => p.username === name);
    const member = people.find((p) => p.username === "carol");
    if (!target || !member) throw new Error("fixtures missing");
    const refused = await call("bob", "POST", `/api/v1/team/people/${target.id}/remove`, { inheritor: member.id });
    expect(refused.status).toBe(400);
    // The person owns no boards, so the removal needs no inheritor.
    const removed = await call("bob", "POST", `/api/v1/team/people/${target.id}/remove`, {});
    expect([removed.status, await removed.json()]).toEqual([200, { boards: 0 }]);
    expect(await directory.get(target.id)).toBeNull();
    expect((await call("bob", "POST", `/api/v1/team/people/${target.id}/restore`)).status).toBe(404);
    const again = await call("bob", "POST", "/api/v1/team/people", {
      username: name,
      email: `${name}@example.test`,
      firstName: "Team",
      lastName: "Again",
    });
    expect(again.status).toBe(201);
  });

  it("0000228 ADR-0231: an account with no name holds board-guest, and turns back into a member", async () => {
    const email = `guest-${randomUUID().slice(0, 8)}@example.test`;
    const id = await directory.create({ username: email.split("@")[0] ?? "", email, firstName: "", lastName: "" });
    try {
      await directory.setRole(id, "guest");
      expect((await directory.get(id))?.role).toBe("guest");
      expect((await directory.findByEmail(email))?.id).toBe(id);
      expect((await directory.list()).find((p) => p.id === id)?.role).toBe("guest");
      await directory.setRole(id, "member");
      expect((await directory.get(id))?.role).toBe("member");
      expect(await directory.findByEmail(`none-${email}`)).toBeNull();
    } finally {
      await directory.delete(id);
    }
  });

  it.skipIf(!mailpitUrl)("0000228 REQ-002: an Owner's invite creates a guest, and Keycloak sends the invitation to the board", async () => {
    const people = await directory.list();
    const alice = people.find((p) => p.username === "alice");
    if (!alice) throw new Error("fixtures missing");
    const board = `invite-${randomUUID().slice(0, 8)}`;
    await server.accessStore.resolveRole(board, { subject: alice.id, email: alice.email ?? undefined, emailVerified: true });
    const email = `board.guest+${randomUUID().slice(0, 8)}@example.test`;
    const response = await call("alice", "PUT", `/api/v1/canvases/${board}/invites/${encodeURIComponent(email)}`, { role: "editor" });
    expect(response.status).toBe(200);
    // Keycloak refuses a redirect the client doesn't allow, so `sent` also proves the board address passed.
    expect(((await response.json()) as { delivery: unknown }).delivery).toEqual({
      account: "created",
      team: "guest",
      mail: "sent",
      reason: null,
    });
    const created = await directory.findByEmail(email);
    try {
      expect(created).toMatchObject({ role: "guest", emailVerified: false });
      expect((await mailTo(email)).Subject).toBe("Your invitation to EventStorming");
    } finally {
      if (created) await directory.delete(created.id);
    }
  });

  it("0000229 REQ-001 to REQ-004: the set-up role, a chosen username, a clash, and a changed address", async () => {
    const tag = randomUUID().slice(0, 8);
    const email = `setup.${tag}@example.test`;
    const id = await directory.create({ username: `setup-${tag}`, email, firstName: "", lastName: "" });
    try {
      await directory.setSetupPending(id, true);
      expect((await directory.get(id))?.setupPending).toBe(true);
      expect((await directory.findByUsername(`setup-${tag}`))?.id).toBe(id);
      // Keycloak names the clash, so a race reads as a taken username.
      await expect(directory.update(id, { username: "alice" })).rejects.toMatchObject({ field: "username" });
      await expect(directory.update(id, { email: "alice@example.test" })).rejects.toMatchObject({ field: "email" });
      // The realm keeps names optional, and the policy refuses a service account name (ADR-0234).
      await expect(directory.update(id, { username: `service-account-${tag}` })).rejects.toThrow();
      await directory.update(id, { username: `chosen-${tag}`, firstName: "Set", lastName: "Up" });
      await directory.setSetupPending(id, false);
      expect(await directory.get(id)).toMatchObject({ username: `chosen-${tag}`, firstName: "Set", setupPending: false });
      await directory.update(id, { email: `moved.${tag}@example.test`, verifyEmailRequired: true });
      expect(await directory.get(id)).toMatchObject({ email: `moved.${tag}@example.test`, emailVerified: false });
    } finally {
      await directory.delete(id);
    }
  });
});
