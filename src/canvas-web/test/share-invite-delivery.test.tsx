import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createShareApi, ShareApiError, type CanvasAccessList, type InviteDelivery, type ShareApi } from "../src/shareApi";
import { deliveryText, SharePanel } from "../src/SharePanel";
import type { TeamRole } from "../src/teamApi";

afterEach(cleanup);

const VIEW: CanvasAccessList = {
  canvasId: "c1",
  role: "owner",
  members: [
    { subject: "sub-alice", email: "alice@example.test", role: "owner", team: "member" },
    { subject: "sub-gus", email: "gus@example.test", role: "editor", team: "guest" },
  ],
  invites: [{ email: "carol@example.test", role: "viewer", invitedAt: "2026-12-09T06:00:00Z" }],
};

const SENT: InviteDelivery = { account: "created", team: "guest", mail: "sent", reason: null };

function fakeApi(view: CanvasAccessList, delivery: InviteDelivery = SENT) {
  const calls: string[] = [];
  const api: ShareApi = {
    listAccess: vi.fn(async () => view),
    putInvite: vi.fn(async (email: string, role: string, account?: string) => {
      calls.push(`put ${email} ${role} ${account ?? "-"}`);
      return { kind: "invite" as const, delivery };
    }),
    resendInvite: vi.fn(async (email: string) => {
      calls.push(`resend ${email}`);
      return delivery;
    }),
    deleteInvite: vi.fn(async () => undefined),
    removeMember: vi.fn(async () => undefined),
    listAgentTokens: vi.fn(async () => []),
    issueAgentToken: vi.fn(),
    revokeAgentToken: vi.fn(),
    rotateAgentToken: vi.fn(),
    renameAgentToken: vi.fn(),
  } as unknown as ShareApi;
  return { api, calls };
}

const teamOf = (role: TeamRole) => ({ me: vi.fn(async () => ({ role }) as never) });

async function openPanel(api: ShareApi, role: TeamRole): Promise<HTMLElement> {
  render(<SharePanel api={api} canvasName="Orders" teamApi={teamOf(role)} />);
  fireEvent.click(screen.getByRole("button", { name: "Share" }));
  const dialog = await screen.findByRole("dialog");
  await within(dialog).findByRole("list", { name: "Members" });
  return dialog;
}

function invite(dialog: HTMLElement, email: string): void {
  fireEvent.change(within(dialog).getByLabelText("Invite by email"), { target: { value: email } });
  fireEvent.click(within(dialog).getByRole("button", { name: "Invite" }));
}

describe("0000228 REQ-004 the Share panel says what the invite did", () => {
  it("AC-3: an Owner or Admin picks Board guest or Team member for a new address", async () => {
    const { api, calls } = fakeApi(VIEW, { ...SENT, team: "member" });
    const dialog = await openPanel(api, "admin");
    const choice = await within(dialog).findByRole("group", { name: "If they have no account yet" });
    expect((within(choice).getByLabelText("Board guest") as HTMLInputElement).checked).toBe(true);
    fireEvent.click(within(choice).getByLabelText("Team member"));
    invite(dialog, "New@Example.com");
    await waitFor(() => expect(calls).toEqual(["put new@example.com editor member"]));
    expect(await within(dialog).findByText(/Invitation sent to new@example.com/)).toBeTruthy();
    expect(within(dialog).getByText(/They join as a team member/)).toBeTruthy();
  });

  it("AC-3: a Member sees no choice, and the invite asks for nothing", async () => {
    const { api, calls } = fakeApi(VIEW);
    const dialog = await openPanel(api, "member");
    await within(dialog).findByText("If they have no account yet, they join as a board guest.");
    expect(within(dialog).queryByRole("group", { name: "If they have no account yet" })).toBeNull();
    invite(dialog, "new@example.com");
    await waitFor(() => expect(calls).toEqual(["put new@example.com editor -"]));
    expect(await within(dialog).findByText(/They join as a board guest/)).toBeTruthy();
  });

  it("AC-1 and AC-2: mail off and mail failed keep the row and say so", async () => {
    const off = fakeApi(VIEW, { account: "existing", team: "member", mail: "off", reason: null });
    let dialog = await openPanel(off.api, "owner");
    invite(dialog, "bob@example.test");
    expect(await within(dialog).findByText("The invite is saved, but this server sends no email. Send bob@example.test the board link yourself.")).toBeTruthy();
    cleanup();
    const failed = fakeApi(VIEW, { account: "existing", team: "member", mail: "failed", reason: null });
    dialog = await openPanel(failed.api, "owner");
    invite(dialog, "bob@example.test");
    expect(await within(dialog).findByText(/did not go out. Use Send email again/)).toBeTruthy();
  });

  it("AC-3: send again runs for a pending invite and says the outcome", async () => {
    const { api, calls } = fakeApi(VIEW, { account: "existing", team: "guest", mail: "sent", reason: null });
    const dialog = await openPanel(api, "owner");
    const pending = within(dialog).getByRole("list", { name: "Pending invites" });
    fireEvent.click(within(pending).getByRole("button", { name: "Send email again to carol@example.test" }));
    await waitFor(() => expect(calls).toEqual(["resend carol@example.test"]));
    expect(await within(dialog).findByText("Email sent to carol@example.test with a link to the board.")).toBeTruthy();
  });

  it("REQ-001 AC-3: a member row names a board guest", async () => {
    const { api } = fakeApi(VIEW);
    const dialog = await openPanel(api, "owner");
    const members = within(dialog).getByRole("list", { name: "Members" });
    const row = within(members).getByText("gus@example.test").closest("li") as HTMLElement;
    expect(within(row).getByText("Board guest")).toBeTruthy();
  });

  it("names who can create an account when the inviter can't, and a refusal of a member choice", async () => {
    expect(deliveryText("y@example.com", { account: "none", team: null, mail: "none", reason: "inviter-cannot-create" })).toBe(
      "The invite is saved, but y@example.com has no account yet, and only team members can create accounts. Ask the board owner, or a team Owner or Admin, to invite them.",
    );
    const { api } = fakeApi(VIEW);
    api.putInvite = vi.fn(async () => {
      throw new ShareApiError(403, "member-needs-team-admin");
    });
    const dialog = await openPanel(api, "owner");
    invite(dialog, "z@example.com");
    expect((await within(dialog).findByRole("alert")).textContent).toContain("Only a team Owner or Admin can add a team member.");
  });
});

describe("0000228 share API client", () => {
  it("sends the account choice, reads the delivery, and posts the resend", async () => {
    const fetchMock = vi.fn(async (url: string) =>
      new Response(JSON.stringify(url.endsWith("/email") ? { delivery: SENT } : { kind: "invite", delivery: SENT }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    );
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock as unknown as typeof fetch);
    expect(await api.putInvite("a+b@example.test", "editor", "member")).toEqual({ kind: "invite", delivery: SENT });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ role: "editor", account: "member" });
    expect(await api.resendInvite?.("a+b@example.test")).toEqual(SENT);
    const [url, again] = fetchMock.mock.calls[1] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/invites/a%2Bb%40example.test/email");
    expect(again.method).toBe("POST");
  });
});
