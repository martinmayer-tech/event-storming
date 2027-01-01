import { HocuspocusProvider } from "@hocuspocus/provider";
import * as Y from "yjs";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createSyncServer } from "../src/index";
import type { MailMessage } from "../src/mailer";
import { mayGrant, mayInherit, mayManage, type Person, type TeamRole } from "../src/team";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

describe("0000228 REQ-001 board guest rules (ADR-0231)", () => {
  const roles: TeamRole[] = ["owner", "admin", "member", "guest"];

  it("lets Owners manage and grant guests, and Admins manage and grant Members and guests", () => {
    expect(roles.map((role) => mayManage("owner", role))).toEqual([false, true, true, true]);
    expect(roles.map((role) => mayGrant("owner", role))).toEqual([true, true, true, true]);
    expect(roles.map((role) => mayManage("admin", role))).toEqual([false, false, true, true]);
    expect(roles.map((role) => mayGrant("admin", role))).toEqual([false, false, true, true]);
  });

  it("lets Members and guests manage nobody", () => {
    for (const actor of ["member", "guest"] as const) {
      expect(roles.map((role) => mayManage(actor, role))).toEqual([false, false, false, false]);
      expect(roles.map((role) => mayGrant(actor, role))).toEqual([false, false, false, false]);
    }
  });

  it("never lets a guest or a Member inherit boards", () => {
    const person = (role: TeamRole, id: string): Person => ({
      id,
      username: id,
      email: `${id}@example.com`,
      emailVerified: true,
      firstName: id,
      lastName: "Test",
      enabled: true,
      role,
    });
    const target = person("member", "target");
    expect(mayInherit(person("guest", "g"), target)).toBe(false);
    expect(mayInherit(person("member", "m"), target)).toBe(false);
    expect(mayInherit(person("admin", "a"), target)).toBe(true);
  });
});

describe("0000228 REQ-001 and REQ-006 board guests on a running server", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let owner: Person;
  let admin: Person;
  let member: Person;
  let guest: Person;
  let sent: MailMessage[];
  let mailWorks: boolean;
  const providers: HocuspocusProvider[] = [];

  async function start(withMail = true): Promise<void> {
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: () => {},
      teamDirectory: team,
      ...(withMail
        ? {
            mailer: {
              send: async (message: MailMessage) => {
                if (!mailWorks) return false;
                sent.push(message);
                return true;
              },
            },
          }
        : {}),
    });
  }

  beforeEach(async () => {
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    owner = team.seed({ username: "olive", role: "owner" });
    admin = team.seed({ username: "adam", role: "admin" });
    member = team.seed({ username: "mia" });
    guest = team.seed({ username: "gus", role: "guest" });
    sent = [];
    mailWorks = true;
  });

  afterEach(async () => {
    while (providers.length > 0) providers.pop()?.destroy();
    await server?.stop();
  });

  const tokenOf = (person: Person) => keys.sign({ sub: person.id, email: person.email ?? undefined, emailVerified: true });

  async function call(as: Person, method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = { Authorization: `Bearer ${await tokenOf(as)}`, Origin: TEST_ORIGIN };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function open(canvasId: string, person: Person): Promise<string> {
    const provider = new HocuspocusProvider({
      url: server.url,
      name: canvasId,
      document: new Y.Doc(),
      token: () => tokenOf(person),
    });
    providers.push(provider);
    return new Promise<string>((resolve) => {
      provider.on("synced", () => resolve("synced"));
      provider.on("authenticationFailed", ({ reason }: { reason: string }) => resolve(reason));
    });
  }

  it("AC-1: a guest creates no board, but opens a board shared with them", async () => {
    await start();
    expect(await open("guest-new", guest)).toBe("guest");
    expect(await open("member-new", member)).toBe("synced");
    const invite = await call(member, "PUT", `/api/v1/canvases/member-new/invites/${guest.email}`, { role: "editor" });
    expect(invite.status).toBe(200);
    expect(await open("member-new", guest)).toBe("synced");
  });

  it("AC-2: a guest sees only their own team record", async () => {
    await start();
    const me = await call(guest, "GET", "/api/v1/team/me");
    expect(await me.json()).toMatchObject({ id: guest.id, role: "guest" });
    const people = await call(guest, "GET", "/api/v1/team/people");
    expect([people.status, await people.json()]).toEqual([403, { error: "not-allowed" }]);
  });

  it("AC-3: the people list names the guest, and an Admin adds one from the Team page", async () => {
    await start();
    const list = (await (await call(admin, "GET", "/api/v1/team/people")).json()) as { people: Person[] };
    expect(list.people.find((p) => p.id === guest.id)?.role).toBe("guest");
    const added = await call(admin, "POST", "/api/v1/team/people", {
      username: "gwen",
      email: "gwen@example.com",
      firstName: "Gwen",
      lastName: "Guest",
      role: "guest",
    });
    expect(added.status).toBe(201);
    expect(((await added.json()) as { person: Person }).person.role).toBe("guest");
  });

  it("REQ-006 AC-1: an Admin makes a guest a member, who keeps the board and gets a notice only", async () => {
    await start();
    expect(await open("shared", owner)).toBe("synced");
    await call(owner, "PUT", `/api/v1/canvases/shared/invites/${guest.email}`, { role: "editor" });
    expect(await open("shared", guest)).toBe("synced");
    team.mail.length = 0;
    sent.length = 0;

    const response = await call(admin, "PATCH", `/api/v1/team/people/${guest.id}`, { role: "member" });
    expect(response.status).toBe(200);
    const body = (await response.json()) as { person: Person; mailSent: boolean };
    expect(body.person.role).toBe("member");
    expect(body.mailSent).toBe(true);
    expect(sent).toHaveLength(1);
    expect(sent[0]?.to).toBe(guest.email);
    expect(sent[0]?.subject).toBe("You are now a member of the EventStorming team");
    expect(team.mail).toEqual([]);
    const members = (await (await call(owner, "GET", "/api/v1/canvases/shared/members")).json()) as {
      members: { subject: string; role: string }[];
    };
    expect(members.members.find((m) => m.subject === guest.id)?.role).toBe("editor");
    expect(await open("member-made", guest)).toBe("synced");
  });

  it("REQ-006 AC-2: a promotion with mail off or failing changes the role and says no mail went out", async () => {
    await start(false);
    const off = await call(owner, "PATCH", `/api/v1/team/people/${guest.id}`, { role: "member" });
    expect(await off.json()).toMatchObject({ person: { role: "member" }, mailSent: false });
    await server.stop();
    const other = team.seed({ username: "gia", role: "guest" });
    mailWorks = false;
    await start(true);
    const failed = await call(owner, "PATCH", `/api/v1/team/people/${other.id}`, { role: "member" });
    expect(await failed.json()).toMatchObject({ person: { role: "member" }, mailSent: false });
  });

  it("REQ-006 AC-3: a Member can't promote a guest", async () => {
    await start();
    const response = await call(member, "PATCH", `/api/v1/team/people/${guest.id}`, { role: "member" });
    expect([response.status, await response.json()]).toEqual([403, { error: "not-allowed" }]);
    expect((await team.get(guest.id))?.role).toBe("guest");
  });
});
