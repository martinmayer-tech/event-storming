import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { CONFIRM_LINK_MS } from "../src/emailChanges";
import { createSyncServer } from "../src/index";
import type { MailMessage, Mailer } from "../src/mailer";
import type { Person } from "../src/team";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const START = Date.parse("2026-12-27T10:00:00Z");
const DAY_MS = 24 * 60 * 60 * 1000;

interface Pending {
  newEmail: string;
  appliesAt: string;
  needsConfirm: boolean;
}

describe("0000166 the account API (ADR-0182)", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let owner: Person;
  let admin: Person;
  let member: Person;
  let now: number;
  let sent: MailMessage[];
  const logs: Record<string, unknown>[] = [];
  const mailer: Mailer = {
    async send(message) {
      sent.push(message);
      return true;
    },
  };

  async function start(options: { withMailer?: boolean; withTeam?: boolean } = {}): Promise<void> {
    const { withMailer = true, withTeam = true } = options;
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      ...(withTeam ? { teamDirectory: team } : {}),
      now: () => now,
      emailChangeCheckMs: 0,
      ...(withMailer ? { mailer } : {}),
    });
  }

  beforeEach(async () => {
    logs.length = 0;
    sent = [];
    now = START;
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    owner = team.seed({ username: "olive", firstName: "Olive", lastName: "Oak", role: "owner" });
    admin = team.seed({ username: "adam", role: "admin" });
    member = team.seed({ username: "mia", firstName: "Mia", lastName: "Moss" });
  });

  afterEach(async () => {
    await server?.stop();
  });

  async function call(as: Person | string | null, method: string, path: string, body?: unknown, origin = TEST_ORIGIN) {
    const headers: Record<string, string> = { Origin: origin };
    if (typeof as === "string") headers.Authorization = `Bearer ${as}`;
    else if (as) headers.Authorization = `Bearer ${await keys.sign({ sub: as.id })}`;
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

  function confirmTokenOf(message: MailMessage | undefined): string {
    const match = /\/account\/confirm-email\?token=([A-Za-z0-9_-]{43})$/m.exec(message?.text ?? "");
    if (!match?.[1]) throw new Error("no confirm link");
    return match[1];
  }

  /** The token of the newest link sent to `to`. */
  function confirmTokenTo(to: string): string {
    return confirmTokenOf(sent.filter((message) => message.to === to).at(-1));
  }

  const confirm = (token: unknown) => call(null, "POST", "/api/v1/team/email-change/confirm", { token });
  const me = async (as: Person) => (await (await call(as, "GET", "/api/v1/team/me")).json()) as Person & { pendingEmail: Pending | null };

  it("REQ-001 AC-1: GET /me shows the person, their role, and no pending change", async () => {
    await start();
    expect(await me(member)).toMatchObject({ username: "mia", email: "mia@example.com", role: "member", pendingEmail: null });
  });

  it("REQ-002 AC-1: a person renames themselves at once", async () => {
    await start();
    const response = await call(member, "PATCH", "/api/v1/team/me", { firstName: " Mira ", lastName: "Moor" });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { person: Person; pendingEmail: Pending | null; mailSent: boolean };
    expect(body).toMatchObject({ person: { firstName: "Mira", lastName: "Moor" }, pendingEmail: null, mailSent: false });
    expect(await team.get(member.id)).toMatchObject({ firstName: "Mira", lastName: "Moor", email: "mia@example.com" });
  });

  it("REQ-002 AC-2: nobody sets their own role, and bad input changes nothing", async () => {
    await start();
    for (const as of [owner, admin, member]) {
      const response = await call(as, "PATCH", "/api/v1/team/me", { role: "owner", firstName: "X" });
      expect([response.status, await errorOf(response)]).toEqual([403, "not-allowed"]);
    }
    const cases: [unknown, string][] = [
      [{}, "invalid-body"],
      [[], "invalid-body"],
      [{ username: "mallory" }, "invalid-body"],
      [{ enabled: false }, "invalid-body"],
      [{ firstName: "" }, "invalid-name"],
      [{ lastName: "a".repeat(65) }, "invalid-name"],
      [{ firstName: "Mia\u0007" }, "invalid-name"],
      [{ email: "not-an-email" }, "invalid-email"],
      [{ email: 42 }, "invalid-email"],
    ];
    for (const [body, code] of cases) {
      const response = await call(member, "PATCH", "/api/v1/team/me", body);
      expect([response.status, await errorOf(response)]).toEqual([400, code]);
    }
    expect(await team.get(member.id)).toMatchObject({ firstName: "Mia", lastName: "Moss", role: "member" });
    expect((await team.get(owner.id))?.role).toBe("owner");
    expect(sent).toEqual([]);
  });

  it("REQ-002 AC-3: a new email waits until the person confirms it from the new address", async () => {
    await start();
    const response = await call(member, "PATCH", "/api/v1/team/me", { email: "Mia.New@Example.com", firstName: "Mira" });
    expect(response.status).toBe(202);
    const body = (await response.json()) as { person: Person; pendingEmail: Pending; mailSent: boolean };
    expect(body.mailSent).toBe(true);
    expect(body.pendingEmail).toEqual({ newEmail: "mia.new@example.com", appliesAt: new Date(START).toISOString(), needsConfirm: true });
    // The name applies at once. The address stays until the confirmation.
    expect(body.person).toMatchObject({ firstName: "Mira", email: "mia@example.com", emailVerified: true });
    expect((await me(member)).pendingEmail).toEqual(body.pendingEmail);
    expect(await server.applyDueEmailChanges(new Date(START + 30 * DAY_MS))).toBe(0);

    // The old address hears of it first, with a block link, then the new address gets the confirm link.
    expect(sent.map((m) => m.to)).toEqual(["mia@example.com", "mia.new@example.com"]);
    expect(sent[0]?.text).toContain("You (mia@example.com) asked to change");
    expect(sent[0]?.text).toContain("The change applies once someone opens the link sent to the new address.");
    expect(sent[0]?.text).toMatch(/\/team\/block-email-change\?token=/);
    expect(sent[1]?.subject).toBe("Confirm your new email address for EventStorming");
    expect(sent[1]?.text).toContain("Until the change applies, you keep your current address.");
    const token = confirmTokenOf(sent[1]);

    const confirmed = await confirm(token);
    expect(confirmed.status).toBe(200);
    expect(await confirmed.json()).toEqual({ status: "applied", email: "mia.new@example.com" });
    // The link proved the address, so it is verified and needs no second email (ADR-0173).
    expect(await team.get(member.id)).toMatchObject({ email: "mia.new@example.com", emailVerified: true });
    expect(team.verifyMail).toEqual([]);
    expect((await me(member)).pendingEmail).toBeNull();
    expect(await errorOf(await confirm(token))).toBe("change-not-found");
    expect(logs).toContainEqual(expect.objectContaining({ event: "email-change-confirmed", target: member.id }));
    expect(logs).toContainEqual(expect.objectContaining({ event: "email-change-applied", target: member.id, verified: true }));
  });

  it("REQ-002 AC-4: an Owner's own change also waits three days, and the old address can block it", async () => {
    await start();
    const response = await call(owner, "PATCH", "/api/v1/team/me", { email: "olive.new@example.com" });
    expect(response.status).toBe(202);
    const appliesAt = new Date(START + 3 * DAY_MS).toISOString();
    expect(((await response.json()) as { pendingEmail: Pending }).pendingEmail).toEqual({
      newEmail: "olive.new@example.com",
      appliesAt,
      needsConfirm: true,
    });
    expect(sent.map((m) => m.to)).toEqual(["olive@example.com", "olive.new@example.com"]);
    expect(sent[0]?.text).toContain("The change applies on Wednesday 30 December 2026 at 10:00 UTC.");
    expect(sent[1]?.text).toContain("As an Owner, the change applies on Wednesday 30 December 2026 at 10:00 UTC at the earliest.");

    // Confirmed but not due: it still waits.
    const confirmed = await confirm(confirmTokenOf(sent[1]));
    expect(await confirmed.json()).toEqual({ status: "confirmed", appliesAt });
    expect((await me(owner)).pendingEmail).toMatchObject({ needsConfirm: false });
    expect(await server.applyDueEmailChanges(new Date(START + 3 * DAY_MS - 1))).toBe(0);
    expect((await team.get(owner.id))?.email).toBe("olive@example.com");
    expect(await server.applyDueEmailChanges(new Date(START + 3 * DAY_MS))).toBe(1);
    expect(await team.get(owner.id)).toMatchObject({ email: "olive.new@example.com", emailVerified: true });
    expect(team.verifyMail).toEqual([]);
  });

  it("REQ-002 AC-4: an Owner who confirms after the three days gets the change at once", async () => {
    await start();
    await call(owner, "PATCH", "/api/v1/team/me", { email: "olive.new@example.com" });
    now = START + 4 * DAY_MS;
    expect(await server.applyDueEmailChanges(new Date(now))).toBe(0);
    expect(await (await confirm(confirmTokenOf(sent[1]))).json()).toEqual({ status: "applied", email: "olive.new@example.com" });
    expect((await team.get(owner.id))?.email).toBe("olive.new@example.com");
  });

  it("REQ-002 AC-5: the old address blocks a person's own change, and the confirm link then fails", async () => {
    await start();
    await call(member, "PATCH", "/api/v1/team/me", { email: "thief@example.com" });
    const block = /\/team\/block-email-change\?token=([A-Za-z0-9_-]{43})$/m.exec(sent[0]?.text ?? "")?.[1];
    const blocked = await call(null, "POST", "/api/v1/team/email-change/block", { token: block });
    expect(blocked.status).toBe(200);
    expect(await errorOf(await confirm(confirmTokenTo("thief@example.com")))).toBe("change-not-found");
    expect((await team.get(member.id))?.email).toBe("mia@example.com");
    expect((await me(member)).pendingEmail).toBeNull();
  });

  it("REQ-002 AC-5: the confirm link stops working after seven days and after a newer request", async () => {
    await start();
    await call(member, "PATCH", "/api/v1/team/me", { email: "one@example.com" });
    const first = confirmTokenTo("one@example.com");
    await call(member, "PATCH", "/api/v1/team/me", { email: "two@example.com" });
    expect(await errorOf(await confirm(first))).toBe("change-not-found");
    now = START + CONFIRM_LINK_MS;
    const second = await confirm(confirmTokenTo("two@example.com"));
    expect([second.status, await errorOf(second)]).toEqual([404, "change-not-found"]);
    expect((await team.get(member.id))?.email).toBe("mia@example.com");
  });

  it("REQ-002 AC-5: refuses a taken address, at the request and at the confirmation", async () => {
    await start();
    const taken = await call(member, "PATCH", "/api/v1/team/me", { email: "adam@example.com" });
    expect([taken.status, await errorOf(taken)]).toEqual([409, "person-exists"]);
    expect(sent).toEqual([]);

    await call(member, "PATCH", "/api/v1/team/me", { email: "free@example.com" });
    await team.update(admin.id, { email: "free@example.com" });
    const late = await confirm(confirmTokenTo("free@example.com"));
    expect([late.status, await errorOf(late)]).toEqual([409, "person-exists"]);
    expect((await team.get(member.id))?.email).toBe("mia@example.com");
    expect((await me(member)).pendingEmail).toBeNull();
  });

  it("REQ-002 AC-5: saving the current email again changes nothing and keeps a pending change", async () => {
    await start();
    await call(member, "PATCH", "/api/v1/team/me", { email: "next@example.com" });
    const again = await call(member, "PATCH", "/api/v1/team/me", { email: "mia@example.com", lastName: "Mint" });
    expect(again.status).toBe(200);
    expect(((await again.json()) as { pendingEmail: Pending }).pendingEmail).toMatchObject({ newEmail: "next@example.com" });
    expect(sent).toHaveLength(2);
  });

  it("REQ-002 AC-3: reports mailSent false without a mailer, and the change still waits", async () => {
    await start({ withMailer: false });
    const response = await call(member, "PATCH", "/api/v1/team/me", { email: "mia.new@example.com" });
    expect(response.status).toBe(202);
    expect(((await response.json()) as { mailSent: boolean }).mailSent).toBe(false);
    expect((await me(member)).pendingEmail).toMatchObject({ newEmail: "mia.new@example.com", needsConfirm: true });
  });

  it("REQ-002 AC-3: the team page's own edit takes the same confirmation", async () => {
    await start();
    const response = await call(admin, "PATCH", `/api/v1/team/people/${admin.id}`, { email: "adam.new@example.com" });
    expect(response.status).toBe(202);
    expect(((await response.json()) as { pendingEmail: Pending }).pendingEmail.needsConfirm).toBe(true);
    expect((await team.get(admin.id))?.email).toBe("adam@example.com");
    expect(sent.map((m) => m.to)).toEqual(["adam@example.com", "adam.new@example.com"]);
    // An Owner's edit of a Member still applies at once, as before (ADR-0173).
    const other = await call(owner, "PATCH", `/api/v1/team/people/${member.id}`, { email: "mira@example.com" });
    expect(other.status).toBe(200);
    expect((await team.get(member.id))?.email).toBe("mira@example.com");
  });

  it("REQ-003 AC-1: the routes need a person's sign-in, an allowed origin, and the team directory", async () => {
    await start();
    expect((await call(null, "PATCH", "/api/v1/team/me", { firstName: "X" })).status).toBe(401);
    expect((await call("not-a-token", "PATCH", "/api/v1/team/me", { firstName: "X" })).status).toBe(401);
    const forged = await keys.signForged({ sub: member.id });
    expect((await call(forged, "PATCH", "/api/v1/team/me", { firstName: "X" })).status).toBe(401);
    const agent = await call(`esa_${"a".repeat(43)}`, "PATCH", "/api/v1/team/me", { firstName: "X" });
    expect([agent.status, await errorOf(agent)]).toEqual([403, "human-only"]);
    const foreign = await call(member, "PATCH", "/api/v1/team/me", { firstName: "X" }, "http://evil.example");
    expect(foreign.status).toBe(403);
    const stranger = await keys.sign({ sub: "00000000-0000-4000-8000-000000000000" });
    expect(await errorOf(await call(stranger, "PATCH", "/api/v1/team/me", { firstName: "X" }))).toBe("not-in-team");
    expect((await team.get(member.id))?.firstName).toBe("Mia");
  });

  it("REQ-003 AC-2: the confirm route checks its body and token", async () => {
    await start();
    for (const body of [{}, { token: 1 }, { token: "a".repeat(43), extra: 1 }]) {
      const response = await call(null, "POST", "/api/v1/team/email-change/confirm", body);
      expect([response.status, await errorOf(response)]).toEqual([400, "invalid-body"]);
    }
    expect(await errorOf(await confirm("short"))).toBe("change-not-found");
    expect(await errorOf(await confirm("a".repeat(43)))).toBe("change-not-found");
    const foreign = await call(null, "POST", "/api/v1/team/email-change/confirm", { token: "a".repeat(43) }, "http://evil.example");
    expect(foreign.status).toBe(403);
  });

  it("REQ-003 AC-2: answers 503 without the team directory", async () => {
    await start({ withTeam: false });
    expect(await errorOf(await confirm("a".repeat(43)))).toBe("team-unavailable");
    expect(await errorOf(await call(member, "PATCH", "/api/v1/team/me", { firstName: "X" }))).toBe("team-unavailable");
  });
});
