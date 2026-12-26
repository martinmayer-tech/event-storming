import { describe, expect, it, vi } from "vitest";
import {
  blockEmailChange,
  createTeamApi,
  mayEdit,
  mayGrant,
  mayInherit,
  mayManage,
  personState,
  TeamApiError,
  type Person,
} from "../src/teamApi";

function jsonResponse(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const CAROL: Person = {
  id: "3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b",
  username: "carol",
  email: "carol@example.test",
  emailVerified: true,
  firstName: "Carol",
  lastName: "Member",
  enabled: true,
  role: "member",
};

function api(fetchMock: ReturnType<typeof vi.fn>) {
  return createTeamApi("http://127.0.0.1:1234", () => "token-a", fetchMock as unknown as typeof fetch);
}

function lastCall(fetchMock: ReturnType<typeof vi.fn>): [string, RequestInit] {
  return fetchMock.mock.calls.at(-1) as unknown as [string, RequestInit];
}

describe("0000155 REQ-001 team API client", () => {
  it("AC-1: reads the caller and the people with the bearer token", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      url.endsWith("/me") ? jsonResponse(200, CAROL) : jsonResponse(200, { people: [CAROL] }),
    );
    const team = api(fetchMock);
    expect(await team.me()).toEqual(CAROL);
    expect(await team.list()).toEqual([CAROL]);
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/people");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-a");
  });

  it("AC-2: adds, edits, removes, and resends with the routes of the spec", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { person: CAROL, mailSent: true, boards: 2 }));
    const team = api(fetchMock);
    const input = { username: "dave", email: "dave@example.test", firstName: "Dave", lastName: "New", role: "member" as const };
    expect(await team.create(input)).toEqual({ person: CAROL, mailSent: true });
    expect(lastCall(fetchMock)[0]).toBe("http://127.0.0.1:1234/api/v1/team/people");
    expect(lastCall(fetchMock)[1].method).toBe("POST");
    expect(JSON.parse(String(lastCall(fetchMock)[1].body))).toEqual(input);

    await team.update(CAROL.id, { firstName: "Caro", role: "admin" });
    expect(lastCall(fetchMock)[0]).toBe(`http://127.0.0.1:1234/api/v1/team/people/${CAROL.id}`);
    expect(lastCall(fetchMock)[1].method).toBe("PATCH");

    expect(await team.remove(CAROL.id, "alice-id")).toEqual({ boards: 2 });
    expect(lastCall(fetchMock)[0]).toBe(`http://127.0.0.1:1234/api/v1/team/people/${CAROL.id}/remove`);
    expect(JSON.parse(String(lastCall(fetchMock)[1].body))).toEqual({ inheritor: "alice-id" });
    // 0000159 AC-3: a person with no boards goes without an inheritor.
    await team.remove(CAROL.id, null);
    expect(JSON.parse(String(lastCall(fetchMock)[1].body))).toEqual({});
    expect(await team.sendSetupEmail(CAROL.id)).toBe(true);
    expect(lastCall(fetchMock)[0]).toMatch(/\/setup-email$/);
    expect(lastCall(fetchMock)[1].method).toBe("POST");
  });

  it("AC-2: raises TeamApiError with the code of a refusal", async () => {
    const team = api(vi.fn(async () => jsonResponse(409, { error: "inheritor-needed" })));
    await expect(team.remove(CAROL.id, null)).rejects.toEqual(new TeamApiError(409, "inheritor-needed"));
  });

  it("0000159 AC-1: an Owner manages Admins and Members, and an Admin manages and grants Member only", () => {
    expect(mayManage("owner", "owner")).toBe(false);
    expect(mayManage("owner", "admin")).toBe(true);
    expect(mayGrant("owner", "owner")).toBe(true);
    expect(mayManage("admin", "member")).toBe(true);
    expect(mayManage("admin", "admin")).toBe(false);
    expect(mayManage("admin", "owner")).toBe(false);
    expect(mayManage("member", "member")).toBe(false);
    expect(mayGrant("owner", "admin")).toBe(true);
    expect(mayGrant("admin", "member")).toBe(true);
    expect(mayGrant("admin", "admin")).toBe(false);
  });

  it("0000159 AC-2: only a confirmed, enabled Owner or Admin other than the person may inherit", () => {
    const owner = { ...CAROL, id: "owner-id", role: "owner" as const };
    expect(mayInherit(owner, CAROL)).toBe(true);
    expect(mayInherit({ ...owner, role: "admin" }, CAROL)).toBe(true);
    expect(mayInherit({ ...owner, role: "member" }, CAROL)).toBe(false);
    expect(mayInherit({ ...owner, emailVerified: false }, CAROL)).toBe(false);
    expect(mayInherit({ ...owner, enabled: false }, CAROL)).toBe(false);
    expect(mayInherit(CAROL, CAROL)).toBe(false);
  });

  it("AC-1: reads the state of a person", () => {
    expect(personState(CAROL)).toBe("active");
    expect(personState({ ...CAROL, emailVerified: false })).toBe("waiting");
    expect(personState({ ...CAROL, enabled: false })).toBe("removed");
  });
});

describe("0000160 support requests in the team API client", () => {
  const REQUEST = {
    id: "request-1",
    kind: "change-owner-role" as const,
    requester: "alice-id",
    target: CAROL.id,
    role: "admin" as const,
    inheritor: null,
    reasons: "They moved to another team.",
    status: "pending" as const,
    createdAt: "2026-12-26T10:00:00.000Z",
    decidedAt: null,
    note: null,
  };

  it("asks support with the route and body of the spec", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, { request: REQUEST, mailSent: true }));
    const team = api(fetchMock);
    const input = { kind: "change-owner-role" as const, reasons: "They moved to another team.", role: "admin" as const };
    expect(await team.requestSupport(CAROL.id, input)).toEqual({ request: REQUEST, mailSent: true });
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe(`http://127.0.0.1:1234/api/v1/team/people/${CAROL.id}/support-request`);
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(init.body))).toEqual(input);
  });

  it("withdraws a request and reads no body from the 204", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    const team = api(fetchMock);
    await expect(team.withdrawRequest("request-1")).resolves.toBeUndefined();
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/support-requests/request-1");
    expect(init.method).toBe("DELETE");
    expect(init.body).toBeUndefined();
  });

  it("raises TeamApiError with the code of a refused request or withdrawal", async () => {
    const asked = api(vi.fn(async () => jsonResponse(409, { error: "request-pending" })));
    await expect(asked.requestSupport(CAROL.id, { kind: "remove-owner", reasons: "Left the company." })).rejects.toEqual(
      new TeamApiError(409, "request-pending"),
    );
    const withdrawn = api(vi.fn(async () => jsonResponse(403, { error: "not-allowed" })));
    await expect(withdrawn.withdrawRequest("request-1")).rejects.toEqual(new TeamApiError(403, "not-allowed"));
  });
});

describe("0000161 owner email change in the team API client", () => {
  const PENDING = { newEmail: "carol@new.test", appliesAt: "2026-12-29T10:00:00.000Z" };

  it("an edit answered 202 carries the pending change, and a 200 carries none", async () => {
    const team = api(vi.fn(async () => jsonResponse(202, { person: CAROL, pendingEmail: PENDING, mailSent: false })));
    expect(await team.update(CAROL.id, { email: "carol@new.test" })).toEqual({
      person: CAROL,
      mailSent: false,
      pendingEmail: PENDING,
    });
    const plain = api(vi.fn(async () => jsonResponse(200, { person: CAROL, mailSent: true })));
    expect(await plain.update(CAROL.id, { firstName: "Caro" })).toEqual({ person: CAROL, mailSent: true });
  });

  it("the list carries the pending change of a person", async () => {
    const team = api(vi.fn(async () => jsonResponse(200, { people: [{ ...CAROL, pendingEmail: PENDING }] })));
    expect((await team.list())[0]?.pendingEmail).toEqual(PENDING);
  });

  it("an Owner edits another Owner, and an Admin does not", () => {
    expect(mayEdit("owner", "owner")).toBe(true);
    expect(mayEdit("owner", "member")).toBe(true);
    expect(mayEdit("admin", "owner")).toBe(false);
    expect(mayEdit("admin", "admin")).toBe(false);
    expect(mayEdit("admin", "member")).toBe(true);
    expect(mayEdit("member", "member")).toBe(false);
  });

  it("blocks a change with the token and no Authorization header", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { status: "blocked" }));
    expect(await blockEmailChange("http://127.0.0.1:1234", "tok-1", fetchMock as unknown as typeof fetch)).toBe("blocked");
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/email-change/block");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual({ token: "tok-1" });
    expect(new Headers(init.headers).get("Authorization")).toBeNull();
  });

  it("an unknown token is gone, and other failures throw", async () => {
    const gone = vi.fn(async () => jsonResponse(404, { error: "change-not-found" }));
    expect(await blockEmailChange("http://h", "old", gone as unknown as typeof fetch)).toBe("gone");
    const broken = vi.fn(async () => jsonResponse(400, { error: "invalid-body" }));
    await expect(blockEmailChange("http://h", "x", broken as unknown as typeof fetch)).rejects.toEqual(
      new TeamApiError(400, "invalid-body"),
    );
    const down = vi.fn(async () => jsonResponse(503, undefined));
    await expect(blockEmailChange("http://h", "x", down as unknown as typeof fetch)).rejects.toBeInstanceOf(TeamApiError);
  });
});
