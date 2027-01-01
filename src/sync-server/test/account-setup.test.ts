import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { createMemoryAccessStore, type AccessStore } from "../src/access";
import { USERNAME_RULE } from "../src/accountSetup";
import { createSyncServer } from "../src/index";
import { PersonExistsError, type Person } from "../src/team";
import { createMemoryTeamDirectory, type MemoryTeamDirectory } from "./teamDirectory";
import { createTestKeys, TEST_ORIGIN, type TestKeys } from "./tokens";

type SyncServer = Awaited<ReturnType<typeof createSyncServer>>;

const SETUP = "/api/v1/team/me/setup";
const CHECK = "/api/v1/team/me/username-availability";

describe("0000229 the set-up of an invited account", () => {
  let server: SyncServer;
  let keys: TestKeys;
  let team: MemoryTeamDirectory;
  let store: AccessStore;
  let owner: Person;
  let newcomer: Person;
  const logs: Record<string, unknown>[] = [];

  beforeEach(async () => {
    logs.length = 0;
    keys = await createTestKeys();
    team = createMemoryTeamDirectory();
    store = createMemoryAccessStore({ log: () => {} });
    owner = team.seed({ username: "olive", role: "owner", firstName: "Olive", lastName: "Oak" });
    newcomer = team.seed({
      username: "alice-2",
      email: "alice@b.example",
      emailVerified: true,
      firstName: "",
      lastName: "",
      role: "guest",
      setupPending: true,
    });
    server = await createSyncServer({
      port: 0,
      auth: { verifier: keys.verifier },
      allowedOrigins: [TEST_ORIGIN],
      logger: (event) => logs.push(event),
      accessStore: store,
      teamDirectory: team,
    });
  });

  afterEach(async () => {
    await server?.stop();
  });

  async function call(as: Person, method: string, path: string, body?: unknown): Promise<Response> {
    const headers: Record<string, string> = {
      Origin: TEST_ORIGIN,
      Authorization: `Bearer ${await keys.sign({ sub: as.id, email: as.email ?? undefined, emailVerified: as.emailVerified })}`,
    };
    if (body !== undefined) headers["Content-Type"] = "application/json";
    return fetch(`http://127.0.0.1:${server.port}${path}`, {
      method,
      headers,
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
  }

  async function check(name: string): Promise<{ available: boolean; reason: string | null }> {
    const response = await call(newcomer, "GET", `${CHECK}?name=${encodeURIComponent(name)}`);
    expect(response.status).toBe(200);
    return (await response.json()) as { available: boolean; reason: string | null };
  }

  const form = (changes: Partial<Record<"email" | "username" | "firstName" | "lastName", string>> = {}) => ({
    email: "alice@b.example",
    username: "alice",
    firstName: "Alice",
    lastName: "Bell",
    ...changes,
  });

  it("the username rule takes 3 to 64 of a-z, 0-9, dot, underscore, and hyphen, and never service-account-", () => {
    for (const good of ["abc", "alice.b", "a_b-c", "9lives", "a".repeat(64)]) expect(USERNAME_RULE.test(good)).toBe(true);
    for (const bad of ["ab", "Alice", "-alice", ".a.b", "a".repeat(65), "service-account-x", "al ice", "alice@b"]) {
      expect(USERNAME_RULE.test(bad)).toBe(false);
    }
  });

  it("REQ-001 AC-1: GET setup returns the address, username, and names of a person in set-up", async () => {
    const response = await call(newcomer, "GET", SETUP);
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ email: "alice@b.example", username: "alice-2", firstName: "", lastName: "" });
  });

  it("REQ-001: anyone not in set-up gets 403 not-in-setup from every set-up route", async () => {
    for (const [method, path, body] of [
      ["GET", SETUP, undefined],
      ["GET", `${CHECK}?name=alice`, undefined],
      ["PUT", SETUP, form()],
    ] as const) {
      const response = await call(owner, method, path, body);
      expect(response.status).toBe(403);
      expect(await response.json()).toEqual({ error: "not-in-setup" });
    }
  });

  it("REQ-002 AC-1: the check answers format, taken, or available, and the person's own name is available", async () => {
    expect(await check("ab")).toEqual({ available: false, reason: "format" });
    expect(await check("service-account-x")).toEqual({ available: false, reason: "format" });
    expect(await check("olive")).toEqual({ available: false, reason: "taken" });
    expect(await check("alice-2")).toEqual({ available: true, reason: null });
    expect(await check("alice")).toEqual({ available: true, reason: null });
  });

  it("REQ-002: the check allows 30 calls a minute for each person", async () => {
    for (let i = 0; i < 30; i += 1) expect((await check(`name${i}x`)).available).toBe(true);
    const response = await call(newcomer, "GET", `${CHECK}?name=another`);
    expect(response.status).toBe(429);
  });

  it("REQ-001 AC-3, REQ-003 AC-1: the same address saves the name, ends set-up, and sends no email", async () => {
    const response = await call(newcomer, "PUT", SETUP, form());
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ emailChanged: false, verificationSent: false });
    const saved = await team.get(newcomer.id);
    expect(saved).toMatchObject({ username: "alice", firstName: "Alice", lastName: "Bell", emailVerified: true, setupPending: false });
    expect(team.mail).toEqual([]);
    expect(team.endedSessions).toEqual([]);
    const done = logs.find((event) => event.event === "account-setup-done");
    expect(done).toEqual({ event: "account-setup-done", target: newcomer.id, emailChanged: false, mailSent: false });
  });

  it("REQ-002 AC-2: a name someone holds answers 409 username-taken and changes nothing", async () => {
    const response = await call(newcomer, "PUT", SETUP, form({ username: "olive" }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "username-taken" });
    expect(await team.get(newcomer.id)).toMatchObject({ username: "alice-2", setupPending: true });
  });

  it("REQ-002 AC-2: a name taken after the check meets the directory's refusal and answers 409 username-taken", async () => {
    const update = team.update;
    team.update = async () => {
      throw new PersonExistsError("username");
    };
    const response = await call(newcomer, "PUT", SETUP, form({ username: "alicia" }));
    team.update = update;
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "username-taken" });
    expect(await team.get(newcomer.id)).toMatchObject({ setupPending: true });
  });

  it("REQ-003 AC-2: an address another account holds answers 409 email-unavailable and nothing more", async () => {
    const response = await call(newcomer, "PUT", SETUP, form({ email: owner.email ?? "" }));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: "email-unavailable" });
    expect(await team.get(newcomer.id)).toMatchObject({ email: "alice@b.example", setupPending: true });
  });

  it("REQ-003 AC-3: a new address turns unverified, gets its own link, ends the sessions, and the invites become memberships", async () => {
    await store.resolveRole("board-one", { subject: owner.id, email: owner.email ?? undefined, emailVerified: true });
    await store.putInvite("board-one", "alice@b.example", "editor", owner.id);
    const response = await call(newcomer, "PUT", SETUP, form({ email: "Alice@Home.Example" }));
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ emailChanged: true, verificationSent: true });
    const saved = await team.get(newcomer.id);
    expect(saved).toMatchObject({ email: "alice@home.example", emailVerified: false, setupPending: false });
    expect(team.requiredActions.get(newcomer.id)).toEqual(["VERIFY_EMAIL"]);
    expect(team.mail).toEqual([{ id: newcomer.id, actions: ["VERIFY_EMAIL"], redirectTo: expect.any(String) }]);
    expect(team.endedSessions).toEqual([newcomer.id]);
    const access = await store.listAccess("board-one");
    expect(access.invites).toEqual([]);
    expect(access.members.map((m) => [m.subject, m.role])).toContainEqual([newcomer.id, "editor"]);
  });

  it("REQ-001: a form that breaks a rule answers 400 with a named code", async () => {
    const cases: [Record<string, unknown>, string][] = [
      [form({ username: "A!" }), "invalid-username"],
      [form({ firstName: "" }), "invalid-name"],
      [form({ lastName: "x".repeat(65) }), "invalid-name"],
      [form({ email: "not-an-address" }), "invalid-email"],
      [{ username: "alice" }, "invalid-email"],
    ];
    for (const [body, code] of cases) {
      const response = await call(newcomer, "PUT", SETUP, body);
      expect(response.status).toBe(400);
      expect(await response.json()).toEqual({ error: code });
    }
  });

  it("REQ-001 AC-2: an invite that creates an account asks for the password only, with the set-up role", async () => {
    const admin = team.seed({ username: "adam", role: "admin" });
    await store.resolveRole("new-board", { subject: admin.id, email: admin.email ?? undefined, emailVerified: true });
    const response = await call(admin, "PUT", "/api/v1/canvases/new-board/invites/new%40c.example", { role: "editor" });
    expect(response.status).toBe(200);
    const created = await team.findByEmail("new@c.example");
    expect(created?.setupPending).toBe(true);
    expect(team.mail.at(-1)?.actions).toEqual(["VERIFY_EMAIL", "UPDATE_PASSWORD"]);
  });
});
