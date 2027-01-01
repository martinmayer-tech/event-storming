import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryAccessStore, type AccessStore } from "../src/access";
import { createSyncServer } from "../src/index";
import { inviteUsername, newAccountFor } from "../src/inviteDelivery";
import type { MailMessage } from "../src/mailer";
import type { Person } from "../src/team";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

describe("0000228 invite delivery rules (ADR-0231, ADR-0232)", () => {
  it("derives a user name from the local part, and adds a number on a clash", () => {
    expect(inviteUsername("martin.john.mayer+test001@gmail.com")).toBe("martin.john.mayer-test001");
    expect(inviteUsername("martin.john.mayer+test001@gmail.com", 2)).toBe("martin.john.mayer-test001-2");
    expect(inviteUsername("+++@example.com")).toBe("guest");
    expect(inviteUsername(`${"a".repeat(80)}@example.com`, 3)).toHaveLength(64);
  });

  it("lets Owners and Admins choose, Members and agents create guests, and guests create none", () => {
    const human = { kind: "human", subject: "s" } as const;
    expect(newAccountFor(human, "owner", "member")).toBe("member");
    expect(newAccountFor(human, "admin")).toBe("guest");
    expect(newAccountFor(human, "member", "member")).toBe("guest");
    expect(newAccountFor({ kind: "agent", name: "Bot" }, null, "member")).toBe("guest");
    expect(newAccountFor(human, "guest")).toBeNull();
    expect(newAccountFor(human, null)).toBeNull();
  });
});

describe("0000228 invite delivery on a running server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let store: AccessStore;
  let admin: Person;
  let member: Person;
  let guest: Person;
  let sent: MailMessage[];
  let smtpWorks: boolean;
  const logs: Record<string, unknown>[] = [];

  async function start(options: { mail?: boolean; team?: boolean } = {}): Promise<void> {
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      accessStore: store,
      ...(options.team === false ? {} : { teamDirectory: team }),
      ...(options.mail === false
        ? {}
        : {
            mailer: {
              send: async (message: MailMessage) => {
                if (!smtpWorks) return false;
                sent.push(message);
                return true;
              },
            },
          }),
    });
  }

  beforeEach(async () => {
    logs.length = 0;
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    store = createMemoryAccessStore({ log: () => {} });
    admin = team.seed({ username: "adam", role: "admin", firstName: "Adam", lastName: "Admin" });
    member = team.seed({ username: "mia" });
    guest = team.seed({ username: "gus", role: "guest" });
    sent = [];
    smtpWorks = true;
  });

  afterEach(async () => {
    await server?.stop();
  });

  async function claim(canvasId: string, person: Person): Promise<void> {
    await store.resolveRole(canvasId, { subject: person.id, email: person.email ?? undefined, emailVerified: true });
  }

  async function call(as: Person | string, method: string, path: string, body?: unknown): Promise<Response> {
    const token = typeof as === "string" ? as : await keys.sign({ sub: as.id, email: as.email ?? undefined, emailVerified: true });
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}/api/v1/canvases/${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function invite(as: Person | string, canvasId: string, email: string, body: Record<string, unknown> = { role: "editor" }) {
    const response = await call(as, "PUT", `${canvasId}/invites/${encodeURIComponent(email)}`, body);
    return { status: response.status, body: (await response.json()) as Record<string, unknown> };
  }

  async function pending(canvasId: string, owner: Person): Promise<string[]> {
    const list = (await (await call(owner, "GET", `${canvasId}/members`)).json()) as { invites: { email: string }[] };
    return list.invites.map((i) => i.email);
  }

  const NEW = "martin.john.mayer+test001@gmail.com";

  it("REQ-002 AC-1: an Admin creates a team member, and Keycloak sends the set-password email to the board", async () => {
    await start();
    await claim("board", admin);
    const answer = await invite(admin, "board", NEW, { role: "editor", account: "member" });
    expect(answer.status).toBe(200);
    expect(answer.body).toMatchObject({ kind: "invite", email: NEW, role: "editor" });
    expect(answer.body.delivery).toEqual({ account: "created", team: "member", mail: "sent", reason: null });
    const created = await team.findByEmail(NEW);
    expect(created).toMatchObject({ username: "martin.john.mayer-test001", role: "member", emailVerified: false });
    expect(team.mail).toEqual([
      { id: created?.id, actions: ["VERIFY_EMAIL", "UPDATE_PROFILE", "UPDATE_PASSWORD"], redirectTo: `${TEST_ORIGIN}/c/board` },
    ]);
    expect(await pending("board", admin)).toEqual([NEW]);
  });

  it("REQ-002 AC-1: an Admin's new person is a guest unless the Admin picks member", async () => {
    await start();
    await claim("board", admin);
    const answer = await invite(admin, "board", "new@example.com");
    expect(answer.body.delivery).toEqual({ account: "created", team: "guest", mail: "sent", reason: null });
    expect((await team.findByEmail("new@example.com"))?.role).toBe("guest");
  });

  it("REQ-002 AC-2: a Member's invite creates a guest, and a member request stores nothing", async () => {
    await start();
    await claim("mine", member);
    const refused = await invite(member, "mine", "x@example.com", { role: "editor", account: "member" });
    expect([refused.status, refused.body]).toEqual([403, { error: "member-needs-team-admin" }]);
    expect(await pending("mine", member)).toEqual([]);
    const answer = await invite(member, "mine", "x@example.com");
    expect(answer.body.delivery).toEqual({ account: "created", team: "guest", mail: "sent", reason: null });
    expect((await team.findByEmail("x@example.com"))?.role).toBe("guest");
  });

  it("REQ-002 AC-3: a guest's invite keeps the row and creates no account", async () => {
    await start();
    await claim("mine", member);
    await store.putInvite("mine", guest.email ?? "", "editor", member.id);
    await store.resolveRole("mine", { subject: guest.id, email: guest.email ?? undefined, emailVerified: true });
    const answer = await invite(guest, "mine", "y@example.com");
    expect(answer.status).toBe(200);
    expect(answer.body.delivery).toEqual({ account: "none", team: null, mail: "none", reason: "inviter-cannot-create" });
    expect(await team.findByEmail("y@example.com")).toBeNull();
    expect(await pending("mine", member)).toEqual(["y@example.com"]);
  });

  it("REQ-002: a taken user name gets a number", async () => {
    await start();
    await claim("board", admin);
    team.seed({ username: "new", email: "other@example.com" });
    const answer = await invite(admin, "board", "new@example.com");
    expect((answer.body.delivery as { account: string }).account).toBe("created");
    expect((await team.findByEmail("new@example.com"))?.username).toBe("new-2");
  });

  it("REQ-003 AC-1: a verified person gets a board-link email from the sync server", async () => {
    await start();
    await claim("board", admin);
    const answer = await invite(admin, "board", member.email ?? "");
    expect(answer.body.delivery).toEqual({ account: "existing", team: "member", mail: "sent", reason: null });
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(member.email);
    expect(sent[0]?.subject).toContain("You are invited to the board");
    expect(sent[0]?.text).toContain(`${TEST_ORIGIN}/c/board`);
    expect(sent[0]?.text).toContain("Adam Admin invited you");
    expect(team.mail).toEqual([]);
  });

  it("REQ-003 AC-2: an unverified person gets the set-password email again, and no new account", async () => {
    await start();
    await claim("board", admin);
    const unverified = team.seed({ username: "una", emailVerified: false });
    const before = (await team.list()).length;
    const answer = await invite(admin, "board", unverified.email ?? "");
    expect(answer.body.delivery).toEqual({ account: "existing", team: "member", mail: "sent", reason: null });
    expect(team.mail).toEqual([{ id: unverified.id, actions: ["VERIFY_EMAIL", "UPDATE_PASSWORD"], redirectTo: `${TEST_ORIGIN}/c/board` }]);
    expect((await team.list()).length).toBe(before);
    expect(sent).toEqual([]);
  });

  it("REQ-003 AC-3: with no team directory the board link goes out and the account is unknown", async () => {
    await start({ team: false });
    await claim("board", admin);
    const answer = await invite(admin, "board", NEW);
    expect(answer.body.delivery).toEqual({ account: "unknown", team: null, mail: "sent", reason: "team-off" });
    expect(sent[0]?.text).toContain("ask the person who runs the server");
  });

  it("REQ-004 AC-1: with mail off the row stays and the answer says off", async () => {
    await start({ mail: false });
    await claim("board", admin);
    const answer = await invite(admin, "board", member.email ?? "");
    expect(answer.body.delivery).toEqual({ account: "existing", team: "member", mail: "off", reason: null });
    expect(await pending("board", admin)).toEqual([member.email]);
  });

  it("REQ-004 AC-2: a refusing mail server or Keycloak reads failed, and the row stays", async () => {
    await start();
    await claim("board", admin);
    smtpWorks = false;
    const link = await invite(admin, "board", member.email ?? "");
    expect((link.body.delivery as { mail: string }).mail).toBe("failed");
    team.mailWorks = false;
    const setup = await invite(admin, "board", NEW);
    expect(setup.body.delivery).toEqual({ account: "created", team: "guest", mail: "failed", reason: null });
    expect(await pending("board", admin)).toEqual([member.email, NEW]);
  });

  it("REQ-004 AC-3: send again runs the delivery for a pending invite", async () => {
    await start();
    await claim("board", admin);
    team.mailWorks = false;
    await invite(admin, "board", NEW);
    team.mailWorks = true;
    const again = await call(admin, "POST", `board/invites/${encodeURIComponent(NEW)}/email`, {});
    expect(again.status).toBe(200);
    expect(await again.json()).toEqual({ delivery: { account: "existing", team: "guest", mail: "sent", reason: null } });
    const none = await call(admin, "POST", `board/invites/${encodeURIComponent("nobody@example.com")}/email`, {});
    expect([none.status, await none.json()]).toEqual([404, { error: "invite-not-found" }]);
  });

  it("REQ-004: the member list names guests and members, and no log line holds an address", async () => {
    await start();
    await claim("board", admin);
    await store.putInvite("board", guest.email ?? "", "viewer", admin.id);
    await store.resolveRole("board", { subject: guest.id, email: guest.email ?? undefined, emailVerified: true });
    await invite(admin, "board", NEW);
    const list = (await (await call(admin, "GET", "board/members")).json()) as {
      members: { subject: string; team: string | null }[];
    };
    expect(Object.fromEntries(list.members.map((m) => [m.subject, m.team]))).toEqual({ [admin.id]: "member", [guest.id]: "guest" });
    expect(JSON.stringify(logs)).not.toContain(NEW);
    expect(logs).toContainEqual(expect.objectContaining({ event: "invite-delivered", account: "created", mail: "sent" }));
  });

  it("REQ-005: an editor agent token invites and creates guests only, and a viewer token can't", async () => {
    await start();
    await claim("board", admin);
    const issue = async (role: string) =>
      ((await (await call(admin, "POST", "board/agent-tokens", { name: "Helper", role })).json()) as { token: string }).token;
    const editor = await issue("editor");
    const viewer = await issue("viewer");
    const refused = await invite(editor, "board", NEW, { role: "viewer", account: "member" });
    expect([refused.status, refused.body]).toEqual([403, { error: "member-needs-team-admin" }]);
    const answer = await invite(editor, "board", NEW, { role: "viewer" });
    expect(answer.status).toBe(200);
    expect(answer.body.delivery).toEqual({ account: "created", team: "guest", mail: "sent", reason: null });
    const again = await call(editor, "POST", `board/invites/${encodeURIComponent(NEW)}/email`, {});
    expect(again.status).toBe(200);
    const view = await invite(viewer, "board", "z@example.com");
    expect([view.status, view.body]).toEqual([403, { error: "not-editor" }]);
    // An editor token is new-only, like a person editor (ADR-0170).
    const changed = await invite(editor, "board", NEW, { role: "editor" });
    expect([changed.status, changed.body]).toEqual([409, { error: "already-shared" }]);
    const list = await call(editor, "GET", "board/members");
    expect(list.status).toBe(403);
  });
});
