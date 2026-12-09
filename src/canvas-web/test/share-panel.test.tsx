import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createShareApi, ShareApiError, type CanvasAccessList, type ShareApi } from "../src/shareApi";
import { SharePanel } from "../src/SharePanel";

afterEach(cleanup);

function jsonResponse(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

const OWNER_VIEW: CanvasAccessList = {
  canvasId: "c1",
  role: "owner",
  members: [
    { subject: "sub-alice", email: "alice@example.test", role: "owner" },
    { subject: "sub-bob", email: "bob@example.test", role: "editor" },
  ],
  invites: [{ email: "carol@example.test", role: "viewer", invitedAt: "2026-12-09T06:00:00Z" }],
};

function fakeApi(view: CanvasAccessList): ShareApi & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    listAccess: vi.fn(async () => view),
    putInvite: vi.fn(async (email: string, role: string) => {
      calls.push(`put ${email} ${role}`);
    }),
    deleteInvite: vi.fn(async (email: string) => {
      calls.push(`delete-invite ${email}`);
    }),
    removeMember: vi.fn(async (subject: string) => {
      calls.push(`remove ${subject}`);
    }),
  };
}

describe("req-004 share API client", () => {
  it("sends the bearer token to the members route", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, OWNER_VIEW));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "token-a", fetchMock);
    expect(await api.listAccess()).toEqual(OWNER_VIEW);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/members");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-a");
  });

  it("encodes the email in the invite path and sends the role", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { kind: "invite" }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    await api.putInvite("a+b@example.test", "viewer");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/invites/a%2Bb%40example.test");
    expect(init.method).toBe("PUT");
    expect(JSON.parse(String(init.body))).toEqual({ role: "viewer" });
  });

  it("raises ShareApiError with the status of a refused call", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(403, { error: "forbidden" }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    await expect(api.removeMember("sub-bob")).rejects.toEqual(new ShareApiError(403));
  });
});

describe("req-004 Share panel", () => {
  it("AC-1: lets the owner invite an email with a role", async () => {
    const api = fakeApi(OWNER_VIEW);
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "dave@example.test" } });
    fireEvent.change(screen.getByLabelText("Role"), { target: { value: "editor" } });
    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    await waitFor(() => expect(api.calls).toContain("put dave@example.test editor"));
    expect(api.listAccess).toHaveBeenCalledTimes(2);
  });

  it("AC-2: removes a member, but offers no removal of the owner", async () => {
    const api = fakeApi(OWNER_VIEW);
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const members = await screen.findByRole("list", { name: "Members" });
    const ownerRow = within(members).getByText("alice@example.test").closest("li");
    expect(ownerRow && within(ownerRow).queryByRole("button")).toBeNull();
    fireEvent.click(within(members).getByRole("button", { name: "Remove bob@example.test" }));
    await waitFor(() => expect(api.calls).toContain("remove sub-bob"));
  });

  it("withdraws a pending invite", async () => {
    const api = fakeApi(OWNER_VIEW);
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    fireEvent.click(await screen.findByRole("button", { name: "Withdraw carol@example.test" }));
    await waitFor(() => expect(api.calls).toContain("delete-invite carol@example.test"));
  });

  it("shows members, without controls, to an editor", async () => {
    const api = fakeApi({ ...OWNER_VIEW, role: "editor" });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    expect(screen.queryByLabelText("Email")).toBeNull();
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
  });

  it("reports a refused invite", async () => {
    const api = fakeApi(OWNER_VIEW);
    api.putInvite = vi.fn(async () => {
      throw new ShareApiError(400);
    });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "dave@example.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    expect((await screen.findByRole("alert")).textContent).toBe("The server refused the change (400).");
  });
});
