import { describe, expect, it, vi } from "vitest";
import { createTeamApi, mayGrant, mayInherit, mayManage, personState, TeamApiError, type Person } from "../src/teamApi";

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
