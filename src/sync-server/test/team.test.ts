import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import { mayGrant, mayManage, type Person, type TeamRole } from "../src/team";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

describe("req-001 team rules", () => {
  const roles: TeamRole[] = ["owner", "admin", "member"];

  it("0000159 AC-1: lets Owners manage Admins and Members, and grant every role", () => {
    // An Owner never manages another Owner. Support handles that (0000160).
    expect(roles.map((role) => mayManage("owner", role))).toEqual([false, true, true]);
    expect(roles.map((role) => mayGrant("owner", role))).toEqual([true, true, true]);
  });

  it("lets Admins manage Members only and grant nothing above Member", () => {
    expect(roles.map((role) => mayManage("admin", role))).toEqual([false, false, true]);
    expect(roles.map((role) => mayGrant("admin", role))).toEqual([false, false, true]);
  });

  it("lets Members manage nobody", () => {
    expect(roles.map((role) => mayManage("member", role))).toEqual([false, false, false]);
    expect(roles.map((role) => mayGrant("member", role))).toEqual([false, false, false]);
  });
});

describe("req-001 team API", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let owner: Person;
  let admin: Person;
  let member: Person;
  const logs: Record<string, unknown>[] = [];

  async function start(withTeam = true): Promise<void> {
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      ...(withTeam ? { teamDirectory: team } : {}),
    });
  }

  beforeEach(async () => {
    logs.length = 0;
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    owner = team.seed({ username: "olive", role: "owner" });
    admin = team.seed({ username: "adam", role: "admin" });
    member = team.seed({ username: "mia" });
  });

  afterEach(async () => {
    await server?.stop();
  });

  async function call(as: Person | string, method: string, path: string, body?: unknown): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign({ sub: as.id, email: as.email ?? undefined, emailVerified: true });
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function errorOf(response: Response): Promise<string> {
    return ((await response.json()) as { error: string }).error;
  }

  const newPerson = { username: "nia", email: "Nia@Example.com", firstName: "Nia", lastName: "New" };

  it("answers 503 team-unavailable when the server has no directory", async () => {
    await start(false);
    const response = await call(owner, "GET", "/api/v1/team/me");
    expect(response.status).toBe(503);
    expect(await errorOf(response)).toBe("team-unavailable");
  });

  it("tells each person their own team role", async () => {
    await start();
    const response = await call(member, "GET", "/api/v1/team/me");
    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: member.id, role: "member", enabled: true });
  });

  it("shows the people only to Owners and Admins", async () => {
    await start();
    expect(await errorOf(await call(member, "GET", "/api/v1/team/people"))).toBe("not-allowed");
    for (const viewer of [owner, admin]) {
      const response = await call(viewer, "GET", "/api/v1/team/people");
      expect(response.status).toBe(200);
      const { people } = (await response.json()) as { people: Person[] };
      expect(people.map((p) => p.username).sort()).toEqual(["adam", "mia", "olive"]);
    }
  });

  it("refuses agent tokens, bad tokens, and removed callers", async () => {
    await start();
    const agent = await call(`esa_${"a".repeat(43)}`, "GET", "/api/v1/team/me");
    expect([agent.status, await errorOf(agent)]).toEqual([403, "human-only"]);
    const forged = await keys.signForged({ sub: owner.id });
    expect((await call(forged, "GET", "/api/v1/team/me")).status).toBe(401);
    await team.setEnabled(member.id, false);
    expect(await errorOf(await call(member, "GET", "/api/v1/team/me"))).toBe("not-in-team");
    const stranger = await keys.sign({ sub: "00000000-0000-4000-8000-000000000000" });
    expect(await errorOf(await call(stranger, "GET", "/api/v1/team/me"))).toBe("not-in-team");
  });

  it("AC-1: an Owner adds a person, who gets the set-password email", async () => {
    await start();
    const response = await call(owner, "POST", "/api/v1/team/people", { ...newPerson, role: "admin" });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { person: Person; mailSent: boolean };
    expect(body.mailSent).toBe(true);
    expect(body.person).toMatchObject({ username: "nia", email: "nia@example.com", role: "admin", emailVerified: false });
    expect(team.mail).toEqual([{ id: body.person.id, actions: ["VERIFY_EMAIL", "UPDATE_PASSWORD"] }]);
    expect(logs).toContainEqual(expect.objectContaining({ event: "person-added", actor: owner.id, role: "admin" }));
  });

  it("adds the person even when Keycloak can't send the email", async () => {
    await start();
    team.mailWorks = false;
    const response = await call(owner, "POST", "/api/v1/team/people", newPerson);
    expect(response.status).toBe(201);
    expect(((await response.json()) as { mailSent: boolean }).mailSent).toBe(false);
  });

  it("checks every field of a new person", async () => {
    await start();
    const cases: [Record<string, unknown>, string][] = [
      [{ ...newPerson, username: "Nia" }, "invalid-username"],
      [{ ...newPerson, username: "n".repeat(65) }, "invalid-username"],
      [{ ...newPerson, email: "nia" }, "invalid-email"],
      [{ ...newPerson, firstName: "" }, "invalid-name"],
      [{ ...newPerson, lastName: "x".repeat(65) }, "invalid-name"],
      [{ ...newPerson, firstName: "a\x07b" }, "invalid-name"],
      [{ ...newPerson, role: "boss" }, "invalid-role"],
      [{ ...newPerson, extra: 1 }, "invalid-body"],
    ];
    for (const [body, code] of cases) {
      const response = await call(owner, "POST", "/api/v1/team/people", body);
      expect([response.status, await errorOf(response)]).toEqual([400, code]);
    }
    expect((await team.list()).length).toBe(3);
  });

  it("answers 409 person-exists for a user name or email in use", async () => {
    await start();
    const response = await call(owner, "POST", "/api/v1/team/people", { ...newPerson, username: "mia" });
    expect([response.status, await errorOf(response)]).toEqual([409, "person-exists"]);
  });

  it("AC-1: an Owner changes a name, an email, and a role", async () => {
    await start();
    const response = await call(owner, "PATCH", `/api/v1/team/people/${member.id}`, {
      firstName: "Mira",
      email: "mira@example.com",
      role: "admin",
    });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { person: Person; mailSent: boolean };
    expect(body.person).toMatchObject({ firstName: "Mira", email: "mira@example.com", emailVerified: false, role: "admin" });
    expect(body.mailSent).toBe(true);
    // 0000158 AC-2: a changed address gets the email that confirms it, not the invitation.
    expect(team.verifyMail).toEqual([member.id]);
    expect(team.mail).toEqual([]);
  });

  it("AC-2: an Admin adds and changes Members", async () => {
    await start();
    expect((await call(admin, "POST", "/api/v1/team/people", newPerson)).status).toBe(201);
    const response = await call(admin, "PATCH", `/api/v1/team/people/${member.id}`, { lastName: "Moss", role: "member" });
    expect(response.status).toBe(200);
    expect((await team.get(member.id))?.lastName).toBe("Moss");
  });

  it("AC-2: an Admin can't touch Owners or Admins, or give a team role", async () => {
    await start();
    const other = team.seed({ username: "ada", role: "admin" });
    const refusals = [
      await call(admin, "POST", "/api/v1/team/people", { ...newPerson, role: "admin" }),
      await call(admin, "PATCH", `/api/v1/team/people/${member.id}`, { role: "admin" }),
      await call(admin, "PATCH", `/api/v1/team/people/${other.id}`, { firstName: "X" }),
      await call(admin, "PATCH", `/api/v1/team/people/${owner.id}`, { role: "member" }),
      await call(admin, "POST", `/api/v1/team/people/${other.id}/remove`, { inheritor: owner.id }),
      await call(admin, "POST", `/api/v1/team/people/${owner.id}/setup-email`),
    ];
    for (const response of refusals) expect([response.status, await errorOf(response)]).toEqual([403, "not-allowed"]);
    expect((await team.get(member.id))?.role).toBe("member");
    expect((await team.get(other.id))?.firstName).toBe("ada");
    expect((await team.list()).length).toBe(4);
  });

  it("0000159 AC-1: an Owner can't change another Owner's role, remove them, or change their own role", async () => {
    await start();
    const second = team.seed({ username: "otto", role: "owner" });
    // 0000161: an Owner renames another Owner, but the role stays out of reach.
    const edit = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { firstName: "X", role: "owner" });
    expect([edit.status, await errorOf(edit)]).toEqual([403, "not-allowed"]);
    const remove = await call(owner, "POST", `/api/v1/team/people/${second.id}/remove`, {});
    expect([remove.status, await errorOf(remove)]).toEqual([403, "not-allowed"]);
    const demote = await call(owner, "PATCH", `/api/v1/team/people/${owner.id}`, { role: "admin" });
    expect([demote.status, await errorOf(demote)]).toEqual([409, "self"]);
    expect((await team.get(second.id))?.firstName).toBe("otto");
    expect((await team.get(owner.id))?.role).toBe("owner");
  });

  it("0000159 AC-1: everyone on the team page edits their own name and email", async () => {
    await start();
    const response = await call(admin, "PATCH", `/api/v1/team/people/${admin.id}`, { firstName: "Adele" });
    expect(response.status).toBe(200);
    expect((await team.get(admin.id))?.firstName).toBe("Adele");
  });

  it("0000159 AC-1: an Owner adds an Owner, and makes an Admin an Owner", async () => {
    await start();
    expect((await call(owner, "POST", "/api/v1/team/people", { ...newPerson, role: "owner" })).status).toBe(201);
    expect((await call(owner, "PATCH", `/api/v1/team/people/${admin.id}`, { role: "owner" })).status).toBe(200);
    expect((await team.get(admin.id))?.role).toBe("owner");
  });

  it("refuses to remove yourself, or with a bad inheritor", async () => {
    await start();
    const self = await call(owner, "POST", `/api/v1/team/people/${owner.id}/remove`, { inheritor: admin.id });
    expect([self.status, await errorOf(self)]).toEqual([409, "self"]);
    const same = await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, { inheritor: member.id });
    expect([same.status, await errorOf(same)]).toEqual([400, "invalid-inheritor"]);
    const unknown = await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, {
      inheritor: "00000000-0000-4000-8000-000000000000",
    });
    expect(await errorOf(unknown)).toBe("invalid-inheritor");
    const notUuid = await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, { inheritor: "bob" });
    expect(await errorOf(notUuid)).toBe("invalid-inheritor");
    expect((await team.get(member.id))?.enabled).toBe(true);
  });

  it("0000159 AC-2: only a confirmed, enabled Owner or Admin inherits boards", async () => {
    await start();
    const asUser = (p: Person) => ({ subject: p.id, email: p.email ?? undefined, emailVerified: true });
    await server.accessStore.resolveRole("mia-board", asUser(member));
    const otherMember = team.seed({ username: "max" });
    const unconfirmed = team.seed({ username: "una", role: "admin", emailVerified: false });
    const disabled = team.seed({ username: "dan", role: "admin", enabled: false });
    for (const heir of [otherMember, unconfirmed, disabled]) {
      const response = await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, { inheritor: heir.id });
      expect([heir.username, response.status, await errorOf(response)]).toEqual([heir.username, 400, "invalid-inheritor"]);
    }
    expect((await team.get(member.id))?.enabled).toBe(true);
    expect((await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, { inheritor: owner.id })).status).toBe(200);
  });

  it("0000159 AC-3: a person with no boards needs no inheritor, and one with boards does", async () => {
    await start();
    const asUser = (p: Person) => ({ subject: p.id, email: p.email ?? undefined, emailVerified: true });
    await server.accessStore.resolveRole("adam-board", asUser(admin));
    const listed = (await (await call(owner, "GET", "/api/v1/team/people")).json()) as { people: (Person & { boards: number })[] };
    expect(Object.fromEntries(listed.people.map((p) => [p.username, p.boards]))).toEqual({ olive: 0, adam: 1, mia: 0 });

    const needed = await call(owner, "POST", `/api/v1/team/people/${admin.id}/remove`, {});
    expect([needed.status, await errorOf(needed)]).toEqual([409, "inheritor-needed"]);
    expect((await team.get(admin.id))?.enabled).toBe(true);
    expect((await call(admin, "GET", "/api/v1/team/me")).status).toBe(200);

    const none = await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, {});
    expect([none.status, await none.json()]).toEqual([200, { boards: 0 }]);
    expect(await team.get(member.id)).toBeNull();
  });

  it("AC-3: removal hands the boards over and closes every way in", async () => {
    await start();
    const asUser = (p: Person) => ({ subject: p.id, email: p.email ?? undefined, emailVerified: true });
    expect(await server.accessStore.resolveRole("mia-board", asUser(member))).toBe("owner");
    expect(await server.accessStore.resolveRole("adam-board", asUser(admin))).toBe("owner");
    await server.accessStore.putInvite("adam-board", member.email ?? "", "editor", admin.id);
    expect(await server.accessStore.resolveRole("adam-board", asUser(member))).toBe("editor");
    await server.accessStore.putInvite("mia-board", admin.email ?? "", "viewer", member.id);
    expect(await server.accessStore.resolveRole("mia-board", asUser(admin))).toBe("viewer");
    const { secret } = await server.agentTokens.issue({
      canvasId: "mia-board",
      name: "Helper",
      role: "editor",
      createdBy: member.id,
    });
    const before = await call(member, "GET", "/api/v1/canvases/mia-board/members");
    expect(before.status).toBe(200);
    expect(await server.agentTokens.verify(secret)).not.toBeNull();

    const response = await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, { inheritor: admin.id });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ boards: 1 });
    // 0000159 AC-4: the account is gone, not disabled.
    expect(await team.get(member.id)).toBeNull();

    const mine = await server.accessStore.listAccess("mia-board");
    expect(mine.members.map((m) => [m.subject, m.role])).toEqual([[admin.id, "owner"]]);
    const theirs = await server.accessStore.listAccess("adam-board");
    expect(theirs.members.map((m) => m.subject)).toEqual([admin.id]);
    expect(await server.agentTokens.verify(secret)).toBeNull();
    expect(team.endedSessions).toEqual([member.id]);
    // The removed person's token is still unexpired, and the server refuses it.
    expect((await call(member, "GET", "/api/v1/canvases/adam-board/members")).status).toBe(401);
    expect(logs).toContainEqual(
      expect.objectContaining({ event: "person-removed", target: member.id, inheritor: admin.id, boards: 1, tokens: 1 }),
    );
  });

  it("0000159 AC-4: nobody restores a removed person, who comes back only through a new invitation", async () => {
    await start();
    expect((await call(owner, "POST", `/api/v1/team/people/${member.id}/remove`, {})).status).toBe(200);
    const restore = await call(owner, "POST", `/api/v1/team/people/${member.id}/restore`);
    expect(restore.status).toBe(404);
    const again = await call(owner, "POST", "/api/v1/team/people", {
      username: "mia",
      email: member.email,
      firstName: "Mia",
      lastName: "Again",
    });
    expect(again.status).toBe(201);
    const { person } = (await again.json()) as { person: Person };
    expect(person.id).not.toBe(member.id);
  });

  it("sends the set-password email again on request", async () => {
    await start();
    const response = await call(owner, "POST", `/api/v1/team/people/${member.id}/setup-email`);
    expect(await response.json()).toEqual({ mailSent: true });
    expect(team.mail).toEqual([{ id: member.id, actions: ["UPDATE_PASSWORD"] }]);
  });

  it("answers 404 for unknown people and paths, and 400 for a bad id", async () => {
    await start();
    const unknown = await call(owner, "PATCH", "/api/v1/team/people/00000000-0000-4000-8000-000000000000", { firstName: "X" });
    expect([unknown.status, await errorOf(unknown)]).toEqual([404, "person-not-found"]);
    expect((await call(owner, "DELETE", `/api/v1/team/people/${member.id}`)).status).toBe(404);
    expect((await call(owner, "GET", "/api/v1/team/other")).status).toBe(404);
    const bad = await call(owner, "PATCH", "/api/v1/team/people/not-a-uuid", { firstName: "X" });
    expect([bad.status, await errorOf(bad)]).toEqual([400, "invalid-person-id"]);
  });

  it("refuses a foreign origin and answers the preflight", async () => {
    await start();
    const foreign = await fetch(`http://127.0.0.1:${server.port}/api/v1/team/me`, { headers: { Origin: "https://evil.example" } });
    expect(foreign.status).toBe(403);
    const preflight = await fetch(`http://127.0.0.1:${server.port}/api/v1/team/people`, {
      method: "OPTIONS",
      headers: { Origin: TEST_ORIGIN },
    });
    expect(preflight.status).toBe(204);
    expect(preflight.headers.get("access-control-allow-methods")).toContain("PATCH");
  });
});
