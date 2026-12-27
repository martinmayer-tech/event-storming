import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import pg from "pg";
import {
  createMemoryEmailChangeStore,
  createPostgresEmailChangeStore,
  CONFIRM_LINK_MS,
  EMAIL_CHANGE_DELAY_MS,
  hashToken,
  type EmailChangeStore,
} from "../src/emailChanges";
import { createSyncServer } from "../src/index";
import type { MailMessage, Mailer } from "../src/mailer";
import { applyTimeText, type Person } from "../src/team";
import { describeWithDatabase, resetDatabase, testDatabaseUrl } from "./pg";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const START = Date.parse("2026-12-26T10:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

interface Pending {
  newEmail: string;
  appliesAt: string;
}

describe("0000161 owner email change", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let owner: Person;
  let second: Person;
  let admin: Person;
  let member: Person;
  let now: number;
  let sent: MailMessage[];
  let mailWorks: boolean;
  const logs: Record<string, unknown>[] = [];
  const mailer: Mailer = {
    async send(message) {
      if (!mailWorks) return false;
      sent.push(message);
      return true;
    },
  };

  async function start(withMailer = true): Promise<void> {
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN, "http://other.example"],
      logger: (event) => logs.push(event),
      teamDirectory: team,
      now: () => now,
      // The tests drive the clock and call the check themselves.
      emailChangeCheckMs: 0,
      ...(withMailer ? { mailer } : {}),
    });
  }

  beforeEach(async () => {
    logs.length = 0;
    sent = [];
    mailWorks = true;
    now = START;
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    owner = team.seed({ username: "olive", firstName: "Olive", lastName: "Oak", role: "owner" });
    second = team.seed({ username: "otto", firstName: "Otto", lastName: "Ode", role: "owner" });
    admin = team.seed({ username: "adam", role: "admin" });
    member = team.seed({ username: "mia" });
  });

  afterEach(async () => {
    await server?.stop();
  });

  async function call(as: Person | null, method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Origin: TEST_ORIGIN };
    if (as) headers.Authorization = `Bearer ${await keys.sign({ sub: as.id, email: as.email ?? undefined, emailVerified: true })}`;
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

  function tokenOf(message: MailMessage | undefined): string {
    const match = /\/team\/block-email-change\?token=([A-Za-z0-9_-]{43})$/m.exec(message?.text ?? "");
    if (!match?.[1]) throw new Error("no block link");
    return match[1];
  }

  async function listed(): Promise<Record<string, Pending | null>> {
    const body = (await (await call(owner, "GET", "/api/v1/team/people")).json()) as {
      people: (Person & { pendingEmail: Pending | null })[];
    };
    return Object.fromEntries(body.people.map((p) => [p.username, p.pendingEmail]));
  }

  it("lets an Owner rename another Owner at once", async () => {
    await start();
    const response = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { firstName: "Ottilie", lastName: "Oy" });
    expect(response.status).toBe(200);
    expect(await team.get(second.id)).toMatchObject({ firstName: "Ottilie", lastName: "Oy", role: "owner" });
  });

  it("refuses an Owner's role change on another Owner with 403, even to the same role", async () => {
    await start();
    for (const role of ["admin", "owner"]) {
      const response = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { role });
      expect([response.status, await errorOf(response)]).toEqual([403, "not-allowed"]);
    }
    expect((await team.get(second.id))?.role).toBe("owner");
  });

  it("still refuses an Admin who edits an Owner", async () => {
    await start();
    const response = await call(admin, "PATCH", `/api/v1/team/people/${owner.id}`, { email: "x@example.com" });
    expect([response.status, await errorOf(response)]).toEqual([403, "not-allowed"]);
    expect(sent).toEqual([]);
  });

  it("answers 202 for another Owner's email and mails the old address with a block link", async () => {
    await start();
    const response = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, {
      email: "Otto.New@Example.com",
      firstName: "Ottilie",
    });
    expect(response.status).toBe(202);
    const appliesAt = new Date(START + 3 * DAY_MS).toISOString();
    const body = (await response.json()) as { person: Person; pendingEmail: Pending; mailSent: boolean };
    expect(body.pendingEmail).toEqual({ newEmail: "otto.new@example.com", appliesAt, needsConfirm: false });
    expect(body.mailSent).toBe(true);
    // The name applies now, and the email waits.
    expect(body.person).toMatchObject({ firstName: "Ottilie", email: "otto@example.com", emailVerified: true });
    expect(team.verifyMail).toEqual([]);

    expect(sent).toHaveLength(1);
    const [message] = sent;
    expect(message?.to).toBe("otto@example.com");
    expect(message?.subject).toBe("Your EventStorming email address is changing");
    expect(message?.text).toContain("Olive Oak (olive@example.com) asked to change");
    expect(message?.text).toContain("New address: otto.new@example.com");
    expect(message?.text).toContain(`applies on ${applyTimeText(new Date(appliesAt))}`);
    expect(applyTimeText(new Date(appliesAt))).toBe("Tuesday 29 December 2026 at 10:00 UTC");
    expect(message?.text).toContain(`${TEST_ORIGIN}/team/block-email-change?token=`);
    expect(message?.text).not.toMatch(/keycloak/i);
    tokenOf(message);

    expect(await listed()).toMatchObject({ otto: { newEmail: "otto.new@example.com", appliesAt }, olive: null, mia: null });
    expect(logs).toContainEqual(
      expect.objectContaining({ event: "email-change-requested", actor: owner.id, target: second.id, mailSent: true }),
    );
  });

  it("sends an Owner's own email change through the same wait", async () => {
    await start();
    const response = await call(owner, "PATCH", `/api/v1/team/people/${owner.id}`, { email: "olive.new@example.com" });
    expect(response.status).toBe(202);
    expect(sent[0]?.to).toBe("olive@example.com");
    expect(sent[0]?.text).toContain("You (olive@example.com) asked to change");
    expect((await team.get(owner.id))?.email).toBe("olive@example.com");
  });

  it("changes an Admin's or a Member's email at once, as before", async () => {
    await start();
    const response = await call(owner, "PATCH", `/api/v1/team/people/${member.id}`, { email: "mira@example.com" });
    expect(response.status).toBe(200);
    expect((await team.get(member.id))?.email).toBe("mira@example.com");
    expect(team.verifyMail).toEqual([member.id]);
    expect(sent).toEqual([]);
  });

  it("reports mailSent false when the server has no mailer, and keeps the change pending", async () => {
    await start(false);
    const response = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "otto.new@example.com" });
    expect(response.status).toBe(202);
    expect(((await response.json()) as { mailSent: boolean }).mailSent).toBe(false);
    expect((await listed()).otto).not.toBeNull();
  });

  it("refuses an address another person holds before anything waits", async () => {
    await start();
    const response = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: member.email });
    expect([response.status, await errorOf(response)]).toEqual([409, "person-exists"]);
    expect(sent).toEqual([]);
    expect((await listed()).otto).toBeNull();
  });

  it("applies the change after three days, not before, and asks the new address to confirm", async () => {
    await start();
    await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "otto.new@example.com" });

    expect(await server.applyDueEmailChanges(new Date(START + 3 * DAY_MS - 1))).toBe(0);
    now = START + 2 * DAY_MS;
    expect(await server.applyDueEmailChanges()).toBe(0);
    expect((await team.get(second.id))?.email).toBe("otto@example.com");
    expect(team.verifyMail).toEqual([]);

    now = START + 3 * DAY_MS;
    expect(await server.applyDueEmailChanges()).toBe(1);
    expect(await team.get(second.id)).toMatchObject({ email: "otto.new@example.com", emailVerified: false });
    expect(team.verifyMail).toEqual([second.id]);
    expect((await listed()).otto).toBeNull();
    // An applied change never applies again, and its link no longer blocks it.
    expect(await server.applyDueEmailChanges()).toBe(0);
    const late = await call(null, "POST", "/api/v1/team/email-change/block", { token: tokenOf(sent[0]) });
    expect([late.status, await errorOf(late)]).toEqual([404, "change-not-found"]);
    expect(logs).toContainEqual(expect.objectContaining({ event: "email-change-applied", target: second.id, mailSent: true }));
  });

  it("blocks the change for the link holder, signed out, and then never applies it", async () => {
    await start();
    await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "otto.new@example.com" });
    const token = tokenOf(sent[0]);

    const response = await call(null, "POST", "/api/v1/team/email-change/block", { token });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ status: "blocked" });
    expect((await listed()).otto).toBeNull();

    const again = await call(null, "POST", "/api/v1/team/email-change/block", { token });
    expect([again.status, await errorOf(again)]).toEqual([404, "change-not-found"]);

    now = START + 4 * DAY_MS;
    expect(await server.applyDueEmailChanges()).toBe(0);
    expect((await team.get(second.id))?.email).toBe("otto@example.com");
    expect(logs).toContainEqual(expect.objectContaining({ event: "email-change-blocked", target: second.id }));
  });

  it("answers 404 for a wrong token and 400 for a bad body, and the change stays pending", async () => {
    await start();
    await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "otto.new@example.com" });
    const token = tokenOf(sent[0]);
    const wrong = `${token.slice(0, -1)}${token.endsWith("A") ? "B" : "A"}`;
    for (const candidate of [wrong, "short", "a".repeat(43)]) {
      const response = await call(null, "POST", "/api/v1/team/email-change/block", { token: candidate });
      expect([response.status, await errorOf(response)]).toEqual([404, "change-not-found"]);
    }
    for (const body of [{}, { token: 5 }, { token, extra: 1 }, []]) {
      const response = await call(null, "POST", "/api/v1/team/email-change/block", body);
      expect([response.status, await errorOf(response)]).toEqual([400, "invalid-body"]);
    }
    const get = await call(null, "GET", "/api/v1/team/email-change/block");
    expect(get.status).toBe(404);
    expect((await listed()).otto).not.toBeNull();
  });

  it("replaces the pending change with a new request, whose old link no longer works", async () => {
    await start();
    await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "first@example.com" });
    now = START + DAY_MS;
    const response = await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "second@example.com" });
    expect(response.status).toBe(202);
    expect(sent).toHaveLength(2);
    const appliesAt = new Date(START + 4 * DAY_MS).toISOString();
    expect((await listed()).otto).toEqual({ newEmail: "second@example.com", appliesAt, needsConfirm: false });

    const old = await call(null, "POST", "/api/v1/team/email-change/block", { token: tokenOf(sent[0]) });
    expect(old.status).toBe(404);

    // The first request would have applied after three days. Only the second one applies, a day later.
    expect(await server.applyDueEmailChanges(new Date(START + 3 * DAY_MS))).toBe(0);
    expect(await server.applyDueEmailChanges(new Date(START + 4 * DAY_MS))).toBe(1);
    expect((await team.get(second.id))?.email).toBe("second@example.com");
  });

  it("drops a due change when the address got taken meanwhile", async () => {
    await start();
    await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "taken@example.com" });
    await team.update(member.id, { email: "taken@example.com" });
    expect(await server.applyDueEmailChanges(new Date(START + 3 * DAY_MS))).toBe(0);
    expect((await team.get(second.id))?.email).toBe("otto@example.com");
    expect(logs).toContainEqual(expect.objectContaining({ event: "email-change-dropped", reason: "person-exists" }));
    expect((await listed()).otto).toBeNull();
  });

  it("runs the check on its own timer", async () => {
    await server?.stop();
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      teamDirectory: team,
      mailer,
      now: () => now,
      emailChangeCheckMs: 20,
    });
    await call(owner, "PATCH", `/api/v1/team/people/${second.id}`, { email: "otto.new@example.com" });
    now = START + 3 * DAY_MS;
    await expect.poll(async () => (await team.get(second.id))?.email, { timeout: 5000 }).toBe("otto.new@example.com");
  });
});

/** The rules every store keeps, in memory and in PostgreSQL. */
function storeContract(name: string, make: () => Promise<EmailChangeStore>): void {
  describe(`0000161 ${name} email change store`, () => {
    const base = { subject: "s-1", oldEmail: "old@example.com", newEmail: "new@example.com", requestedBy: "r-1" };

    it("keeps one pending change per person and finds it by its token", async () => {
      const store = await make();
      const first = await store.request({ ...base, now: new Date(START) });
      const second = await store.request({ ...base, newEmail: "newer@example.com", now: new Date(START + DAY_MS) });
      expect(first.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(second.change.appliesAt.getTime()).toBe(START + DAY_MS + EMAIL_CHANGE_DELAY_MS);
      expect((await store.pending()).map((c) => c.newEmail)).toEqual(["newer@example.com"]);
      expect(await store.block(first.token)).toBeNull();
      expect((await store.block(second.token))?.status).toBe("blocked");
      expect(await store.pending()).toEqual([]);
    });

    it("lists due changes and settles each once", async () => {
      const store = await make();
      const { change } = await store.request({ ...base, now: new Date(START) });
      expect(await store.due(new Date(START + EMAIL_CHANGE_DELAY_MS - 1))).toEqual([]);
      expect((await store.due(new Date(START + EMAIL_CHANGE_DELAY_MS))).map((c) => c.id)).toEqual([change.id]);
      expect(await store.settle(change.id, "applied")).toBe(true);
      expect(await store.settle(change.id, "applied")).toBe(false);
      expect(await store.settle(change.id, "blocked", "applied")).toBe(true);
      expect(await store.due(new Date(START + 2 * EMAIL_CHANGE_DELAY_MS))).toEqual([]);
    });

    it("0000166: holds a change that needs confirmation until its confirm token arrives", async () => {
      const store = await make();
      const made = await store.request({ ...base, now: new Date(START), delayMs: 0, confirm: true });
      expect(made.confirmToken).toMatch(/^[A-Za-z0-9_-]{43}$/);
      expect(made.change).toMatchObject({ needsConfirm: true, confirmedAt: null });
      expect(await store.due(new Date(START + DAY_MS))).toEqual([]);
      expect(await store.confirm(made.token, new Date(START))).toBeNull();
      const confirmed = await store.confirm(made.confirmToken ?? "", new Date(START + 1000));
      expect(confirmed?.confirmedAt?.getTime()).toBe(START + 1000);
      expect(await store.confirm(made.confirmToken ?? "", new Date(START + 2000))).toBeNull();
      expect((await store.due(new Date(START + DAY_MS))).map((c) => c.id)).toEqual([made.change.id]);
    });

    it("0000166: refuses a confirm token after seven days, or after a newer request", async () => {
      const store = await make();
      const old = await store.request({ ...base, now: new Date(START), delayMs: 0, confirm: true });
      expect(await store.confirm(old.confirmToken ?? "", new Date(START + CONFIRM_LINK_MS))).toBeNull();
      const newer = await store.request({ ...base, newEmail: "newer@example.com", now: new Date(START), confirm: true });
      expect(await store.confirm(old.confirmToken ?? "", new Date(START))).toBeNull();
      expect(newer.change.needsConfirm).toBe(true);
      const plain = await store.request({ ...base, now: new Date(START) });
      expect(plain.confirmToken).toBeUndefined();
      expect(plain.change.needsConfirm).toBe(false);
    });
  });
}

storeContract("memory", async () => createMemoryEmailChangeStore());

describeWithDatabase("0000161 PostgreSQL email change table", () => {
  let pool: pg.Pool;
  const url = testDatabaseUrl ?? "";

  beforeAll(async () => {
    await resetDatabase(url);
    // A server start runs the migrations.
    const keys = await createTestKeys();
    const server = await createSyncServer({ port: 0, auth: { verifier: keys.verifier }, allowedOrigins: [TEST_ORIGIN], databaseUrl: url, logger: () => undefined });
    await server.stop();
    pool = new pg.Pool({ connectionString: url });
  });

  afterAll(async () => {
    await pool?.end();
  });

  beforeEach(async () => {
    await pool.query("delete from pending_email_changes");
  });

  storeContract("PostgreSQL", async () => createPostgresEmailChangeStore({ pool, log: () => undefined }));

  it("stores only the hash of the token", async () => {
    const store = createPostgresEmailChangeStore({ pool, log: () => undefined });
    const { token } = await store.request({
      subject: "s-2",
      oldEmail: "a@example.com",
      newEmail: "b@example.com",
      requestedBy: "r",
      now: new Date(START),
    });
    const rows = await pool.query<{ block_token_hash: string; status: string }>(
      "select block_token_hash, status from pending_email_changes",
    );
    expect(rows.rows).toEqual([{ block_token_hash: hashToken(token), status: "pending" }]);
  });
});
