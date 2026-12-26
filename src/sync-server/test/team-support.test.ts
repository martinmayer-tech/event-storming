import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import type { MailMessage, Mailer } from "../src/mailer";
import { createMemoryAccessStore } from "../src/access";
import { createMemoryAgentTokenStore } from "../src/agentTokens";
import { runSupportCommand } from "../src/supportCli";
import { createMemorySupportRequestStore, type SupportRequestStore } from "../src/supportRequests";
import type { Person } from "../src/team";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

/** A mailer that keeps every message, as a test fixture. */
function createFakeMailer(): Mailer & { sent: MailMessage[]; works: boolean } {
  const mailer = {
    sent: [] as MailMessage[],
    works: true,
    async send(message: MailMessage) {
      if (!mailer.works) return false;
      mailer.sent.push(message);
      return true;
    },
  };
  return mailer;
}

const asUser = (p: Person) => ({ subject: p.id, email: p.email ?? undefined, emailVerified: true });
const REASONS = "Otto left the company last month.";

describe("0000160 support requests through the team API", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let mailer: ReturnType<typeof createFakeMailer>;
  let supportRequests: SupportRequestStore;
  let owner: Person;
  let second: Person;
  let admin: Person;
  let member: Person;
  const logs: Record<string, unknown>[] = [];

  async function start(options: { withMailer?: boolean; supportEmail?: string } = {}): Promise<void> {
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      teamDirectory: team,
      supportRequestStore: supportRequests,
      ...(options.withMailer === false ? {} : { mailer }),
      ...(options.supportEmail ? { supportEmail: options.supportEmail } : {}),
    });
  }

  beforeEach(async () => {
    logs.length = 0;
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    mailer = createFakeMailer();
    supportRequests = createMemorySupportRequestStore();
    owner = team.seed({ username: "olive", firstName: "Olive", lastName: "Oak", role: "owner" });
    second = team.seed({ username: "otto", firstName: "Otto", lastName: "Orr", role: "owner" });
    admin = team.seed({ username: "adam", firstName: "Adam", lastName: "Ash", role: "admin" });
    member = team.seed({ username: "mia" });
  });

  afterEach(async () => {
    await server?.stop();
  });

  async function call(as: Person, method: string, path: string, body?: unknown): Promise<Response> {
    const token = await keys.sign({ sub: as.id, email: as.email ?? undefined, emailVerified: true });
    const headers: Record<string, string> = { Authorization: `Bearer ${token}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  const ask = (as: Person, target: Person, body: unknown) =>
    call(as, "POST", `/api/v1/team/people/${target.id}/support-request`, body);

  async function outcome(response: Response): Promise<[number, string]> {
    return [response.status, ((await response.json()) as { error: string }).error];
  }

  it("an Owner asks support to change another Owner's role, and support gets the email", async () => {
    await start();
    const response = await ask(owner, second, { kind: "change-owner-role", role: "admin", reasons: `  ${REASONS}  ` });
    expect(response.status).toBe(201);
    const body = (await response.json()) as { request: Record<string, unknown>; mailSent: boolean };
    expect(body.mailSent).toBe(true);
    expect(body.request).toMatchObject({
      kind: "change-owner-role",
      requester: owner.id,
      target: second.id,
      role: "admin",
      inheritor: null,
      reasons: REASONS,
      status: "pending",
      decidedAt: null,
      note: null,
    });
    // Nothing changes until support approves.
    expect((await team.get(second.id))?.role).toBe("owner");

    expect(mailer.sent).toHaveLength(1);
    const [mail] = mailer.sent;
    expect(mail?.to).toBe("event-storming@martinmayer.tech");
    expect(mail?.subject).toContain("otto");
    for (const text of ["Olive Oak (olive)", "Otto Orr (otto)", "change-owner-role", "New role: admin", REASONS]) {
      expect(mail?.text).toContain(text);
    }
    expect(mail?.text).toContain(`deploy/server/support.sh approve ${String(body.request.id)}`);
    expect(mail?.text).toContain(`deploy/server/support.sh decline ${String(body.request.id)}`);
  });

  it("a removal of an Owner who owns boards names the inheritor, and goes to SUPPORT_EMAIL", async () => {
    await start({ supportEmail: "help@example.com" });
    await server.accessStore.resolveRole("otto-board", asUser(second));
    const needed = await ask(owner, second, { kind: "remove-owner", reasons: REASONS });
    expect(await outcome(needed)).toEqual([409, "inheritor-needed"]);

    // Only a confirmed, enabled Owner or Admin other than the target inherits.
    const unconfirmed = team.seed({ username: "una", role: "admin", emailVerified: false });
    for (const heir of [member, unconfirmed, second]) {
      const response = await ask(owner, second, { kind: "remove-owner", reasons: REASONS, inheritor: heir.id });
      expect(await outcome(response)).toEqual([400, "invalid-inheritor"]);
    }
    const unknown = await ask(owner, second, {
      kind: "remove-owner",
      reasons: REASONS,
      inheritor: "00000000-0000-4000-8000-000000000000",
    });
    expect(await outcome(unknown)).toEqual([400, "invalid-inheritor"]);

    const response = await ask(owner, second, { kind: "remove-owner", reasons: REASONS, inheritor: admin.id });
    expect(response.status).toBe(201);
    const { request } = (await response.json()) as { request: { id: string; inheritor: string } };
    expect(request.inheritor).toBe(admin.id);
    expect(mailer.sent.map((m) => m.to)).toEqual(["help@example.com"]);
    expect(mailer.sent[0]?.text).toContain("Takes over the boards: Adam Ash (adam)");
    expect(mailer.sent[0]?.text).toContain(request.id);
    // The Owner keeps their boards and their account until support approves.
    expect(await server.accessStore.ownedBoards(second.id)).toBe(1);
    expect((await team.get(second.id))?.enabled).toBe(true);
    expect(logs).toContainEqual(expect.objectContaining({ event: "support-requested", request: request.id, mailSent: true }));
  });

  it("answers mailSent false without a mailer, and keeps the request", async () => {
    await start({ withMailer: false });
    const response = await ask(owner, second, { kind: "remove-owner", reasons: REASONS });
    expect(response.status).toBe(201);
    expect(((await response.json()) as { mailSent: boolean }).mailSent).toBe(false);
    expect(await supportRequests.list("pending")).toHaveLength(1);
  });

  it("answers mailSent false when the mail server refuses", async () => {
    await start();
    mailer.works = false;
    const response = await ask(owner, second, { kind: "remove-owner", reasons: REASONS });
    expect(((await response.json()) as { mailSent: boolean }).mailSent).toBe(false);
  });

  it("refuses anyone but an Owner, a request about yourself, and a target who is not an Owner", async () => {
    await start();
    const body = { kind: "remove-owner", reasons: REASONS };
    expect(await outcome(await ask(admin, second, body))).toEqual([403, "not-allowed"]);
    expect(await outcome(await ask(member, second, body))).toEqual([403, "not-allowed"]);
    expect(await outcome(await ask(owner, owner, body))).toEqual([409, "self"]);
    expect(await outcome(await ask(owner, admin, body))).toEqual([400, "not-an-owner"]);
    expect(await outcome(await ask(owner, member, body))).toEqual([400, "not-an-owner"]);
    expect(mailer.sent).toEqual([]);
  });

  it("keeps one pending request per Owner", async () => {
    await start();
    expect((await ask(owner, second, { kind: "remove-owner", reasons: REASONS })).status).toBe(201);
    const third = team.seed({ username: "oona", role: "owner" });
    const again = await ask(third, second, { kind: "change-owner-role", role: "member", reasons: REASONS });
    expect(await outcome(again)).toEqual([409, "request-pending"]);
    expect(mailer.sent).toHaveLength(1);
  });

  it("checks the reasons, the kind, and the role", async () => {
    await start();
    const cases: [unknown, string][] = [
      [{ kind: "remove-owner", reasons: "   too short   " }, "invalid-reasons"],
      [{ kind: "remove-owner", reasons: "x".repeat(2001) }, "invalid-reasons"],
      [{ kind: "remove-owner" }, "invalid-reasons"],
      [{ kind: "remove-owner", reasons: 42 }, "invalid-reasons"],
      [{ kind: "demote", reasons: REASONS }, "invalid-body"],
      [{ kind: "remove-owner", reasons: REASONS, extra: true }, "invalid-body"],
      [{ kind: "remove-owner", reasons: REASONS, role: "admin" }, "invalid-body"],
      [{ kind: "change-owner-role", reasons: REASONS }, "invalid-role"],
      [{ kind: "change-owner-role", reasons: REASONS, role: "owner" }, "invalid-role"],
      [{ kind: "change-owner-role", reasons: REASONS, role: "admin", inheritor: admin.id }, "invalid-body"],
      [{ kind: "remove-owner", reasons: REASONS, inheritor: "bob" }, "invalid-inheritor"],
    ];
    for (const [body, code] of cases) {
      expect(await outcome(await ask(owner, second, body)), JSON.stringify(body)).toEqual([400, code]);
    }
    // 2,000 characters is the most allowed.
    expect((await ask(owner, second, { kind: "remove-owner", reasons: "x".repeat(2000) })).status).toBe(201);
  });

  it("shows the pending request on the person's row to Owners and Admins", async () => {
    await start();
    const response = await ask(owner, second, { kind: "change-owner-role", role: "member", reasons: REASONS });
    const { request } = (await response.json()) as { request: { id: string } };
    for (const viewer of [owner, admin]) {
      const list = (await (await call(viewer, "GET", "/api/v1/team/people")).json()) as {
        people: (Person & { pendingRequest: unknown })[];
      };
      const rows = new Map(list.people.map((p) => [p.id, p.pendingRequest]));
      expect(rows.get(second.id)).toEqual({ id: request.id, kind: "change-owner-role" });
      expect(rows.get(owner.id)).toBeNull();
    }
  });

  it("lets only the requester withdraw a pending request", async () => {
    await start();
    const third = team.seed({ username: "oona", role: "owner" });
    const response = await ask(owner, second, { kind: "remove-owner", reasons: REASONS });
    const { request } = (await response.json()) as { request: { id: string } };
    const path = `/api/v1/team/support-requests/${request.id}`;

    expect(await outcome(await call(third, "DELETE", path))).toEqual([403, "not-allowed"]);
    expect(await outcome(await call(admin, "DELETE", path))).toEqual([403, "not-allowed"]);
    const withdrawn = await call(owner, "DELETE", path);
    expect(withdrawn.status).toBe(204);
    expect(await withdrawn.text()).toBe("");
    expect(await outcome(await call(owner, "DELETE", path))).toEqual([404, "request-not-found"]);
    expect(await outcome(await call(owner, "DELETE", "/api/v1/team/support-requests/bob"))).toEqual([
      400,
      "invalid-request-id",
    ]);

    // A decided request stays as it was.
    const next = (await (await ask(owner, second, { kind: "remove-owner", reasons: REASONS })).json()) as {
      request: { id: string };
    };
    await supportRequests.decide(next.request.id, "declined", null);
    const decided = await call(owner, "DELETE", `/api/v1/team/support-requests/${next.request.id}`);
    expect(await outcome(decided)).toEqual([409, "request-decided"]);
  });

  it("keeps the 0000159 rule: an Owner still can't remove or change another Owner directly", async () => {
    await start();
    const remove = await call(owner, "POST", `/api/v1/team/people/${second.id}/remove`, {});
    expect(await outcome(remove)).toEqual([403, "not-allowed"]);
    const patch = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { role: "admin" });
    expect(await outcome(patch)).toEqual([403, "not-allowed"]);
  });
});

describe("0000160 the support script", () => {
  let team: MemoryTeamDirectory;
  let mailer: ReturnType<typeof createFakeMailer>;
  let store: SupportRequestStore;
  let access: ReturnType<typeof createMemoryAccessStore>;
  let tokens: ReturnType<typeof createMemoryAgentTokenStore>;
  let owner: Person;
  let second: Person;
  let admin: Person;
  let lines: string[];

  beforeEach(() => {
    team = createMemoryTeamDirectory();
    mailer = createFakeMailer();
    store = createMemorySupportRequestStore();
    access = createMemoryAccessStore({ log: () => {} });
    tokens = createMemoryAgentTokenStore({ log: () => {} });
    owner = team.seed({ username: "olive", firstName: "Olive", lastName: "Oak", role: "owner" });
    second = team.seed({ username: "otto", firstName: "Otto", lastName: "Orr", role: "owner" });
    admin = team.seed({ username: "adam", role: "admin" });
    lines = [];
  });

  const run = (...args: string[]) =>
    runSupportCommand(args, { store, directory: team, accessStore: access, agentTokens: tokens, mailer, log: () => {} }, (line) =>
      lines.push(line),
    );

  async function request(kind: "remove-owner" | "change-owner-role", inheritor: string | null = null) {
    const created = await store.create({
      kind,
      requester: owner.id,
      target: second.id,
      role: kind === "change-owner-role" ? "member" : null,
      inheritor,
      reasons: REASONS,
    });
    if (created === "request-pending") throw new Error("expected a request");
    return created;
  }

  it("lists the pending requests with names", async () => {
    expect(await run("list")).toBe(0);
    expect(lines).toEqual(["No request waits for support."]);
    const created = await request("change-owner-role");
    lines = [];
    expect(await run("list")).toBe(0);
    const text = lines.join("\n");
    for (const part of [created.id, "Olive Oak (olive)", "Otto Orr (otto)", "New role: member", REASONS]) {
      expect(text).toContain(part);
    }
  });

  it("approves a role change, sets the role, and emails the requester", async () => {
    const created = await request("change-owner-role");
    expect(await run("approve", created.id, "Done", "as", "asked.")).toBe(0);
    expect((await team.get(second.id))?.role).toBe("member");
    expect((await store.get(created.id))?.status).toBe("approved");
    expect((await store.get(created.id))?.note).toBe("Done as asked.");
    expect(mailer.sent).toHaveLength(1);
    expect(mailer.sent[0]?.to).toBe(owner.email);
    expect(mailer.sent[0]?.subject).toContain("approved");
    expect(mailer.sent[0]?.text).toContain("Done as asked.");
    expect(mailer.sent[0]?.text).toContain("a Member");
    expect(lines).toContain(`The request ${created.id} is approved.`);
  });

  it("approves a removal through the team API steps: boards go to the inheritor, the account goes", async () => {
    await access.resolveRole("otto-board", asUser(second));
    const token = await tokens.issue({ canvasId: "otto-board", name: "Bot", role: "editor", createdBy: second.id });
    const created = await request("remove-owner", admin.id);
    expect(await run("approve", created.id)).toBe(0);
    expect(await team.get(second.id)).toBeNull();
    expect(team.endedSessions).toContain(second.id);
    expect(await access.resolveRole("otto-board", asUser(admin))).toBe("owner");
    expect(await tokens.verify(token.secret)).toBeNull();
    expect((await store.get(created.id))?.status).toBe("approved");
    expect(mailer.sent[0]?.text).toContain("no longer in the team");
  });

  it("leaves a removal pending when the inheritor no longer qualifies, or none is named but boards exist", async () => {
    await access.resolveRole("otto-board", asUser(second));
    const noHeir = await request("remove-owner");
    expect(await run("approve", noHeir.id)).toBe(1);
    expect(lines).toContain("Nothing changed: inheritor-needed.");
    expect((await team.get(second.id))?.enabled).toBe(true);
    expect((await store.get(noHeir.id))?.status).toBe("pending");
    await store.withdraw(noHeir.id, owner.id);

    const withHeir = await request("remove-owner", admin.id);
    await team.setRole(admin.id, "member");
    expect(await run("approve", withHeir.id)).toBe(1);
    expect(lines).toContain("Nothing changed: invalid-inheritor.");
    expect((await store.get(withHeir.id))?.status).toBe("pending");
    expect(mailer.sent).toEqual([]);
  });

  it("declines a request, changes nothing, and emails the requester the note", async () => {
    const created = await request("change-owner-role");
    expect(await run("decline", created.id, "Ask Otto first.")).toBe(0);
    expect((await team.get(second.id))?.role).toBe("owner");
    expect((await store.get(created.id))?.status).toBe("declined");
    expect(mailer.sent[0]).toMatchObject({ to: owner.email, subject: "Support declined your request" });
    expect(mailer.sent[0]?.text).toContain("Ask Otto first.");
    expect(mailer.sent[0]?.text).toContain("Nothing changed.");
    // A decided request can't be decided again.
    expect(await run("approve", created.id)).toBe(1);
    expect(lines).toContain("Nothing changed: request-decided.");
  });

  it("refuses an unknown request, a target who is no longer an Owner, and bad arguments", async () => {
    expect(await run("approve", "00000000-0000-4000-8000-000000000000")).toBe(1);
    expect(lines).toContain("Nothing changed: request-not-found.");
    const created = await request("change-owner-role");
    await team.setRole(second.id, "admin");
    expect(await run("approve", created.id)).toBe(1);
    expect(lines).toContain("Nothing changed: not-an-owner.");
    expect(await run("approve")).toBe(2);
    expect(await run("approve", "bob")).toBe(2);
    expect(await run("delete", created.id)).toBe(2);
  });
});
