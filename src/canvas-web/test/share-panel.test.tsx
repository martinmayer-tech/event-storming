import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createShareApi,
  ShareApiError,
  type AgentToken,
  type CanvasAccessList,
  type IssuedAgentToken,
  type ShareApi,
} from "../src/shareApi";
import { SharePanel } from "../src/SharePanel";

afterEach(cleanup);

/** Opens the agent form under "Add an AI agent" when it is closed, and returns its name field. */
function agentName(agents: HTMLElement): HTMLElement {
  const open = within(agents).queryByRole("button", { name: "Add an AI agent" });
  if (open) fireEvent.click(open);
  return within(agents).getByLabelText("Agent token name");
}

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

const SUMMARISER: AgentToken = {
  id: "7d6f1c1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f",
  name: "Summariser",
  role: "editor",
  createdBy: "sub-alice",
  createdAt: "2026-12-09T06:00:00Z",
  expiresAt: "2027-03-09T06:00:00Z",
};

const SECRET = `esa_${"A".repeat(43)}`;
const ROTATED_SECRET = `esa_${"R".repeat(43)}`;

function fakeApi(view: CanvasAccessList, tokens: AgentToken[] = []): ShareApi & { calls: string[] } {
  const calls: string[] = [];
  let active = [...tokens];
  return {
    calls,
    listAgentTokens: vi.fn(async () => [...active]),
    issueAgentToken: vi.fn(async (request: { name: string; role: string; expiresInDays?: number }) => {
      calls.push(`issue ${request.name} ${request.role}`);
      const issued: IssuedAgentToken = {
        ...SUMMARISER,
        id: "0b5e8a7c-1d2e-4f3a-9b8c-7d6e5f4a3b2c",
        name: request.name,
        role: request.role === "viewer" ? "viewer" : "editor",
        token: SECRET,
      };
      const { id, name, role, createdBy, createdAt, expiresAt } = issued;
      active = [...active, { id, name, role, createdBy, createdAt, expiresAt }];
      return issued;
    }),
    revokeAgentToken: vi.fn(async (tokenId: string) => {
      calls.push(`revoke ${tokenId}`);
      active = active.filter((token) => token.id !== tokenId);
    }),
    rotateAgentToken: vi.fn(async (tokenId: string, expiresIn: string) => {
      calls.push(`rotate ${tokenId} ${expiresIn}`);
      const current = active.find((token) => token.id === tokenId);
      if (!current) throw new ShareApiError(404, "token-not-found");
      const renewed = { ...current, status: "active" as const, expiresAt: "2027-04-09T06:00:00Z" };
      active = active.map((token) => (token.id === tokenId ? renewed : token));
      return { ...renewed, token: ROTATED_SECRET };
    }),
    renameAgentToken: vi.fn(async (tokenId: string, name: string) => {
      calls.push(`rename ${tokenId} ${name}`);
      const current = active.find((token) => token.id === tokenId);
      if (!current) throw new ShareApiError(404, "token-not-found");
      const renamed = { ...current, name };
      active = active.map((token) => (token.id === tokenId ? renamed : token));
      return renamed;
    }),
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

  it("raises ShareApiError with the status and code of a refused call", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(403, { error: "forbidden" }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    await expect(api.removeMember("sub-bob")).rejects.toEqual(new ShareApiError(403, "forbidden"));
  });

  it("REQ-001: lists the agent tokens of the canvas", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, [SUMMARISER]));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "token-a", fetchMock);
    expect(await api.listAgentTokens()).toEqual([SUMMARISER]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/agent-tokens");
    expect(init.method).toBe("GET");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-a");
  });

  it("REQ-001: issues an agent token and returns its secret once", async () => {
    const issued: IssuedAgentToken = { ...SUMMARISER, token: SECRET };
    const fetchMock = vi.fn(async () => jsonResponse(201, issued));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    expect(await api.issueAgentToken({ name: "Summariser", role: "editor", expiresInDays: 30 })).toEqual(issued);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/agent-tokens");
    expect(init.method).toBe("POST");
    expect(new Headers(init.headers).get("Content-Type")).toBe("application/json");
    expect(JSON.parse(String(init.body))).toEqual({ name: "Summariser", role: "editor", expiresInDays: 30 });
  });

  it("REQ-001: leaves expiresInDays out of the body when the caller gives none", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, { ...SUMMARISER, token: SECRET }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    await api.issueAgentToken({ name: "Summariser", role: "viewer" });
    const [, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toEqual({ name: "Summariser", role: "viewer" });
  });

  it("REQ-001: revokes an agent token by its id", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    await api.revokeAgentToken(SUMMARISER.id);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe(`http://127.0.0.1:1234/api/v1/canvases/c1/agent-tokens/${SUMMARISER.id}`);
    expect(init.method).toBe("DELETE");
  });

  it("REQ-001 AC-2: carries the error code of a refused call, such as token-limit", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(409, { error: "token-limit" }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "t", fetchMock);
    const refusal = await api.issueAgentToken({ name: "One more", role: "editor" }).catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(ShareApiError);
    expect(refusal).toMatchObject({ status: 409, code: "token-limit" });
  });
});

describe("req-004 Share panel", () => {
  it("AC-1: lets the owner invite an email with a role", async () => {
    const api = fakeApi(OWNER_VIEW);
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    fireEvent.change(screen.getByLabelText("Invite by email"), { target: { value: "dave@example.test" } });
    fireEvent.click(screen.getByRole("radio", { name: "Editor" }));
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
    fireEvent.click(await screen.findByRole("button", { name: "Cancel invite for carol@example.test" }));
    await waitFor(() => expect(api.calls).toContain("delete-invite carol@example.test"));
  });

  it("0000154 REQ-001 AC-4: an editor invites, but sees no Remove or Withdraw", async () => {
    const api = fakeApi({ ...OWNER_VIEW, role: "editor" });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
    expect(screen.queryByRole("button", { name: /Cancel invite/ })).toBeNull();
    expect(screen.queryByRole("heading", { name: "AI agents" })).toBeNull();
    fireEvent.change(screen.getByLabelText("Invite by email"), { target: { value: "dave@example.test" } });
    fireEvent.click(screen.getByRole("radio", { name: "Viewer" }));
    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    await waitFor(() => expect(api.calls).toContain("put dave@example.test viewer"));
  });

  it("0000154 REQ-001 AC-4: an editor sees why an invite for someone on the board changes nothing", async () => {
    const api = fakeApi({ ...OWNER_VIEW, role: "editor" });
    api.putInvite = vi.fn(async () => {
      throw new ShareApiError(409, "already-shared");
    });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    fireEvent.change(screen.getByLabelText("Invite by email"), { target: { value: "bob@example.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    expect((await screen.findByRole("alert")).textContent).toBe(
      "That person already has access or an invite. Ask the owner to change their role.",
    );
  });

  it("shows members, without controls, to a viewer", async () => {
    const api = fakeApi({ ...OWNER_VIEW, role: "viewer" });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    expect(screen.queryByLabelText("Invite by email")).toBeNull();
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
    fireEvent.change(screen.getByLabelText("Invite by email"), { target: { value: "dave@example.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
    expect((await screen.findByRole("alert")).textContent).toBe("The server refused the change (400).");
  });
});

describe("req-001 Agents section of the Share panel", () => {
  async function openAgents(api: ShareApi): Promise<HTMLElement> {
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    return screen.findByRole("region", { name: "AI agents" });
  }

  it("AC-2: the owner sees the active tokens with name, role, and expiry", async () => {
    const api = fakeApi(OWNER_VIEW, [SUMMARISER]);
    const agents = await openAgents(api);
    const list = await within(agents).findByRole("list", { name: "Agent tokens" });
    const row = within(list).getByText("Summariser").closest("li");
    expect(row?.textContent).toContain("Editor");
    // 0000191 REQ-008: the row shows the time left and the end date.
    expect(row?.textContent).toMatch(/token ends in \d+ (days|months) · 2027-03-09/);
  });

  it("0000183 ADR-0194: the form names the token and says how the agent appears on the board", async () => {
    const agents = await openAgents(fakeApi(OWNER_VIEW));
    const name = agentName(agents);
    expect(within(agents).queryByLabelText("Agent name")).toBeNull();
    expect(within(agents).getByLabelText("Token permission").tagName).toBe("SELECT");
    expect(within(agents).queryByLabelText("Agent permission")).toBeNull();
    const hintId = name.getAttribute("aria-describedby");
    expect(hintId).toBeTruthy();
    const hint = document.getElementById(hintId ?? "");
    expect(hint?.textContent).toBe("The agent appears under this name on the board.");
    expect(hint?.classList.contains("es-help")).toBe(true);
  });

  it("AC-2: a canvas with no tokens shows the empty text", async () => {
    const agents = await openAgents(fakeApi(OWNER_VIEW));
    expect(await within(agents).findByText("No agent has a token for this canvas.")).toBeTruthy();
  });

  it("AC-2: the owner adds an agent and sees the secret once with a copy control", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const api = fakeApi(OWNER_VIEW);
    const agents = await openAgents(api);
    await within(agents).findByText("No agent has a token for this canvas.");

    fireEvent.change(agentName(agents), { target: { value: "Summariser" } });
    fireEvent.change(within(agents).getByLabelText("Token permission"), { target: { value: "viewer" } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    await waitFor(() => expect(api.calls).toContain("issue Summariser viewer"));

    const secret = (await within(agents).findByLabelText("New agent token")) as HTMLInputElement;
    expect(secret.value).toBe(SECRET);
    expect(secret.readOnly).toBe(true);
    expect(within(agents).getByText("Copy it now. The token will not show again.")).toBeTruthy();
    expect(await within(agents).findByText("Summariser")).toBeTruthy();

    fireEvent.click(within(agents).getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(SECRET));
    expect(await within(agents).findByText("Copied.")).toBeTruthy();

    fireEvent.click(within(agents).getByRole("button", { name: "Done" }));
    expect(within(agents).queryByLabelText("New agent token")).toBeNull();
    expect(document.body.innerHTML).not.toContain(SECRET);
  });

  it("AC-2: closing the panel drops the secret from the page", async () => {
    const api = fakeApi(OWNER_VIEW);
    const agents = await openAgents(api);
    fireEvent.change(agentName(agents), { target: { value: "Summariser" } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    await within(agents).findByLabelText("New agent token");

    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByRole("region", { name: "AI agents" });
    expect(screen.queryByLabelText("New agent token")).toBeNull();
    expect(document.body.innerHTML).not.toContain(SECRET);
  });

  it("AC-2: the owner revokes a token", async () => {
    const api = fakeApi(OWNER_VIEW, [SUMMARISER]);
    const agents = await openAgents(api);
    fireEvent.click(await within(agents).findByRole("button", { name: "Revoke Summariser" }));
    await waitFor(() => expect(api.calls).toContain(`revoke ${SUMMARISER.id}`));
    expect(await within(agents).findByText("No agent has a token for this canvas.")).toBeTruthy();
  });

  it("AC-2: shows the token-limit refusal as text", async () => {
    const api = fakeApi(OWNER_VIEW);
    api.issueAgentToken = vi.fn(async () => {
      throw new ShareApiError(409, "token-limit");
    });
    const agents = await openAgents(api);
    fireEvent.change(agentName(agents), { target: { value: "One more" } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    expect((await within(agents).findByRole("alert")).textContent).toBe(
      "This canvas already holds 20 agent tokens. Revoke one before you add another.",
    );
  });

  it("AC-2: a member who is not the owner sees no Agents section", async () => {
    const api = fakeApi({ ...OWNER_VIEW, role: "editor" }, [SUMMARISER]);
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    expect(screen.queryByRole("region", { name: "AI agents" })).toBeNull();
    expect(screen.queryByText("Summariser")).toBeNull();
    expect(api.listAgentTokens).not.toHaveBeenCalled();
  });

  it("0000011 REQ-003: Escape on a form field closes the panel and focuses Share", async () => {
    const api = fakeApi(OWNER_VIEW);
    render(<SharePanel api={api} />);
    const share = screen.getByRole("button", { name: "Share" });
    fireEvent.click(share);
    expect(document.activeElement).toBe(screen.getByRole("heading", { level: 2, name: /^Share “/ }));
    await screen.findByText("bob@example.test");
    const email = screen.getByLabelText("Invite by email");
    email.focus();

    fireEvent.keyDown(email, { key: "Escape" });

    expect(screen.queryByLabelText("Invite by email")).toBeNull();
    expect(share.getAttribute("aria-expanded")).toBe("false");
    expect(document.activeElement).toBe(share);
  });
});

describe("0000028 req-002-share-step: the invite event", () => {
  async function invite(api: ShareApi, onInvite: () => void): Promise<void> {
    render(<SharePanel api={api} onInvite={onInvite} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    fireEvent.change(screen.getByLabelText("Invite by email"), { target: { value: "dave@example.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Invite" }));
  }

  it("AC-1: a sent invite calls onInvite once, with no argument", async () => {
    const api = fakeApi(OWNER_VIEW);
    const onInvite = vi.fn();
    await invite(api, onInvite);
    await waitFor(() => expect(onInvite).toHaveBeenCalledTimes(1));
    expect(onInvite).toHaveBeenCalledWith();
  });

  it("AC-2: a refused invite does not call onInvite", async () => {
    const api = fakeApi(OWNER_VIEW);
    api.putInvite = vi.fn(async () => {
      throw new ShareApiError(400);
    });
    const onInvite = vi.fn();
    await invite(api, onInvite);
    await screen.findByRole("alert");
    expect(onInvite).not.toHaveBeenCalled();
  });

  it("AC-3: adding an agent does not call onInvite", async () => {
    const api = fakeApi(OWNER_VIEW);
    const onInvite = vi.fn();
    render(<SharePanel api={api} onInvite={onInvite} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    fireEvent.change(agentName(await screen.findByRole("region", { name: "AI agents" })), { target: { value: "Summariser" } });
    fireEvent.click(screen.getByRole("button", { name: "Add agent" }));
    await screen.findByLabelText("New agent token");
    expect(onInvite).not.toHaveBeenCalled();
  });
});

describe("0000045 REQ-001 Share panel fresh list (ADR-0061)", () => {
  /** A fake API whose access calls wait until the test answers them, in any order. */
  function heldApi() {
    const api = fakeApi(OWNER_VIEW);
    const pending: Array<{ resolve: (view: CanvasAccessList) => void; reject: (error: unknown) => void }> = [];
    api.listAccess = vi.fn(
      () =>
        new Promise<CanvasAccessList>((resolve, reject) => {
          pending.push({ resolve, reject });
        }),
    );
    return { api, pending };
  }

  const WITHOUT_BOB: CanvasAccessList = {
    ...OWNER_VIEW,
    members: OWNER_VIEW.members.filter((member) => member.subject !== "sub-bob"),
  };

  it("AC-1: a reopen shows Loading members and no old list until the fresh list arrives", async () => {
    const { api, pending } = heldApi();
    render(<SharePanel api={api} />);
    const share = screen.getByRole("button", { name: "Share" });
    fireEvent.click(share);
    pending[0]!.resolve(OWNER_VIEW);
    await screen.findByText("bob@example.test");
    fireEvent.click(share);

    fireEvent.click(share);
    expect(screen.getByRole("status").textContent).toBe("Loading members");
    expect(screen.queryByText("bob@example.test")).toBeNull();
    expect(screen.queryByRole("button", { name: /Remove/ })).toBeNull();
    pending[1]!.resolve(WITHOUT_BOB);
    await screen.findByText("alice@example.test");
    expect(screen.queryByText("bob@example.test")).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("AC-1: a failed load shows the error with no list", async () => {
    const { api, pending } = heldApi();
    render(<SharePanel api={api} />);
    const share = screen.getByRole("button", { name: "Share" });
    fireEvent.click(share);
    pending[0]!.resolve(OWNER_VIEW);
    await screen.findByText("bob@example.test");
    fireEvent.click(share);
    fireEvent.click(share);
    pending[1]!.reject(new ShareApiError(503));

    expect((await screen.findByRole("alert")).textContent).toBe("The server refused the change (503).");
    expect(screen.queryByRole("list", { name: "Members" })).toBeNull();
  });

  it("AC-2: a late answer from a closed open never replaces the newer list", async () => {
    const { api, pending } = heldApi();
    render(<SharePanel api={api} />);
    const share = screen.getByRole("button", { name: "Share" });
    fireEvent.click(share);
    fireEvent.click(share);
    fireEvent.click(share);

    pending[1]!.resolve(WITHOUT_BOB);
    await screen.findByText("alice@example.test");
    pending[0]!.resolve(OWNER_VIEW);
    await new Promise((settle) => setTimeout(settle, 0));
    expect(screen.queryByText("bob@example.test")).toBeNull();
  });
});

describe("0000055 REQ-001 agent single submit (ADR-0071)", () => {
  /** Holds each issue request until the test settles it. */
  function heldIssue() {
    const api = fakeApi(OWNER_VIEW);
    const settle: Array<() => void> = [];
    const issue = api.issueAgentToken;
    api.issueAgentToken = vi.fn(
      (request: Parameters<ShareApi["issueAgentToken"]>[0]) =>
        new Promise<IssuedAgentToken>((resolve, reject) => {
          settle.push(() => {
            issue(request).then(resolve, reject);
          });
        }),
    );
    return { api, settle };
  }

  async function fillAgent(api: ShareApi): Promise<HTMLElement> {
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const agents = await screen.findByRole("region", { name: "AI agents" });
    await within(agents).findByText("No agent has a token for this canvas.");
    fireEvent.change(agentName(agents), { target: { value: "Summariser" } });
    return agents;
  }

  it("AC-1: a double submit sends one issue request and shows its secret", async () => {
    const { api, settle } = heldIssue();
    const agents = await fillAgent(api);
    const add = within(agents).getByRole("button", { name: "Add agent" });
    fireEvent.click(add);
    fireEvent.click(add);
    expect(api.issueAgentToken).toHaveBeenCalledTimes(1);
    expect(agents.getAttribute("aria-busy")).toBe("true");

    settle[0]!();
    const secret = (await within(agents).findByLabelText("New agent token")) as HTMLInputElement;
    expect(secret.value).toBe(SECRET);
    await waitFor(() => expect(agents.getAttribute("aria-busy")).toBe("false"));
    expect(api.issueAgentToken).toHaveBeenCalledTimes(1);
  });

  it("AC-2: a submit after the request settles sends a second request", async () => {
    const { api, settle } = heldIssue();
    const agents = await fillAgent(api);
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    settle[0]!();
    await within(agents).findByLabelText("New agent token");
    await waitFor(() => expect(agents.getAttribute("aria-busy")).toBe("false"));

    fireEvent.change(agentName(agents), { target: { value: "Reviewer" } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    expect(api.issueAgentToken).toHaveBeenCalledTimes(2);
  });

  it("AC-2: a failed request frees the section for the next submit", async () => {
    const api = fakeApi(OWNER_VIEW);
    api.issueAgentToken = vi.fn(async () => {
      throw new ShareApiError(503);
    });
    const agents = await fillAgent(api);
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    await within(agents).findByRole("alert");
    await waitFor(() => expect(agents.getAttribute("aria-busy")).toBe("false"));
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    expect(api.issueAgentToken).toHaveBeenCalledTimes(2);
  });
});

describe("0000055 REQ-002 share single submit (ADR-0071)", () => {
  it("AC-1: a double submit sends one invite request", async () => {
    const api = fakeApi(OWNER_VIEW);
    const settle: Array<() => void> = [];
    api.putInvite = vi.fn(
      (email: string) =>
        new Promise<void>((resolve) => {
          settle.push(() => {
            api.calls.push(`put ${email}`);
            resolve();
          });
        }),
    );
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    fireEvent.change(screen.getByLabelText("Invite by email"), { target: { value: "dave@example.test" } });
    const invite = screen.getByRole("button", { name: "Invite" });
    fireEvent.click(invite);
    fireEvent.click(invite);
    fireEvent.click(screen.getByRole("button", { name: "Cancel invite for carol@example.test" }));
    expect(api.putInvite).toHaveBeenCalledTimes(1);
    expect(api.deleteInvite).not.toHaveBeenCalled();

    settle[0]!();
    await waitFor(() => expect((screen.getByLabelText("Invite by email") as HTMLInputElement).value).toBe(""));
    fireEvent.click(screen.getByRole("button", { name: "Cancel invite for carol@example.test" }));
    await waitFor(() => expect(api.deleteInvite).toHaveBeenCalledTimes(1));
  });
});

describe("0000063 REQ-002 agent name in code points (ADR-0079)", () => {
  async function openAgents(api: ShareApi): Promise<HTMLElement> {
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    return screen.findByRole("region", { name: "AI agents" });
  }

  it("AC-1: a name of 40 emoji issues a token whole", async () => {
    const api = fakeApi(OWNER_VIEW);
    const agents = await openAgents(api);
    const field = agentName(agents) as HTMLInputElement;
    // HTML maxLength counts UTF-16 units, so the field must not set it.
    expect(field.hasAttribute("maxlength")).toBe(false);
    const emoji = "\u{1F916}".repeat(40);
    fireEvent.change(field, { target: { value: ` ${emoji} ` } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    await waitFor(() => expect(api.calls).toContain(`issue ${emoji} editor`));
  });

  it("AC-2: a name of 65 code points shows the limit and sends nothing", async () => {
    const api = fakeApi(OWNER_VIEW);
    const agents = await openAgents(api);
    await within(agents).findByText("No agent has a token for this canvas.");
    const before = api.calls.length;
    fireEvent.change(agentName(agents), { target: { value: "\u{1F916}".repeat(65) } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    expect(await within(agents).findByRole("alert")).toHaveProperty(
      "textContent",
      "Use at most 64 characters for the agent token name.",
    );
    expect(api.calls.length).toBe(before);
  });
});

describe("0000073 REQ-001 refresh after a refused change (ADR-0089)", () => {
  it("AC-1: a refused withdraw reloads the access list and shows the refusal", async () => {
    let view: CanvasAccessList = OWNER_VIEW;
    const api = fakeApi(OWNER_VIEW);
    api.listAccess = vi.fn(async () => view);
    api.deleteInvite = vi.fn(async () => {
      throw new ShareApiError(404, "invite-not-found");
    });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const withdraw = await screen.findByRole("button", { name: "Cancel invite for carol@example.test" });
    // Carol accepts in her own browser, so the server holds her as a member and no invite.
    view = {
      ...OWNER_VIEW,
      members: [...OWNER_VIEW.members, { subject: "sub-carol", email: "carol@example.test", role: "viewer" }],
      invites: [],
    };
    fireEvent.click(withdraw);
    await waitFor(() => expect(screen.queryByRole("button", { name: "Cancel invite for carol@example.test" })).toBeNull());
    expect(within(screen.getByLabelText("Members")).getByText("carol@example.test")).toBeTruthy();
    expect(screen.getByRole("alert").textContent).not.toBe("");
    expect(api.listAccess).toHaveBeenCalledTimes(2);
  });

  it("AC-2: a refused revoke reloads the token list and shows the refusal", async () => {
    const api = fakeApi(OWNER_VIEW, [SUMMARISER]);
    let tokens: AgentToken[] = [SUMMARISER];
    api.listAgentTokens = vi.fn(async () => [...tokens]);
    api.revokeAgentToken = vi.fn(async () => {
      throw new ShareApiError(404, "token-not-found");
    });
    render(<SharePanel api={api} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const agents = await screen.findByRole("region", { name: "AI agents" });
    const revoke = await within(agents).findByRole("button", { name: "Revoke Summariser" });
    // Another owner session revoked the token first.
    tokens = [];
    fireEvent.click(revoke);
    expect(await within(agents).findByText("No agent has a token for this canvas.")).toBeTruthy();
    expect(within(agents).getByRole("alert").textContent).not.toBe("");
    expect(api.listAgentTokens).toHaveBeenCalledTimes(2);
  });
});

describe("0000167 share dialog (ADR-0183)", () => {
  it("opens a modal dialog titled with the canvas name, with the team role note", async () => {
    render(<SharePanel api={fakeApi(OWNER_VIEW)} canvasName="Checkout flow" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const dialog = screen.getByRole("dialog", { name: "Share “Checkout flow”" });
    expect(dialog.getAttribute("aria-modal")).toBe("true");
    expect(document.activeElement).toBe(within(dialog).getByRole("heading", { level: 2 }));
    expect(dialog.textContent).toContain(
      "A team role gives no access to boards. Only the people on this list can open “Checkout flow”.",
    );
    const members = await within(dialog).findByRole("list", { name: "Members" });
    expect(within(members).getByText("alice@example.test").closest("li")?.textContent).toContain("Board owner");
    expect(within(members).getByRole("button", { name: "Remove bob@example.test" })).toBeTruthy();
    expect(within(dialog).getByRole("button", { name: "Cancel invite for carol@example.test" })).toBeTruthy();
  });

  it("shows what each invite role may do, and Tab stays inside the dialog", async () => {
    render(<SharePanel api={fakeApi(OWNER_VIEW)} canvasName="Checkout flow" />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const dialog = screen.getByRole("dialog");
    await within(dialog).findByRole("list", { name: "Members" });
    expect(dialog.textContent).toContain("Editors add, move, and change stickies, and can share the board.");
    fireEvent.click(screen.getByRole("radio", { name: "Viewer" }));
    expect(dialog.textContent).toContain("Viewers see the board and its panels, but can’t change anything.");

    await within(dialog).findByRole("button", { name: "Add an AI agent" });
    // 0000191 REQ-008: the board name copy button beside the title is the first stop.
    const first = within(dialog).getByRole("button", { name: "Copy board name" });
    const buttons = within(dialog).getAllByRole("button");
    expect(buttons[0]).toBe(first);
    const last = buttons[buttons.length - 1]!;
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "Tab", shiftKey: true });
    expect(document.activeElement).toBe(last);
  });

  it("closes on the scrim and on Close, and focus returns to Share", () => {
    render(<SharePanel api={fakeApi(OWNER_VIEW)} />);
    const share = screen.getByRole("button", { name: "Share" });
    fireEvent.click(share);
    fireEvent.click(screen.getByRole("button", { name: "Close" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(document.activeElement).toBe(share);
    fireEvent.click(share);
    fireEvent.click(document.querySelector(".es-scrim") as HTMLElement);
    expect(screen.queryByRole("dialog")).toBeNull();
  });
});

describe("0000185 team tokens in the Share panel (ADR-0195)", () => {
  const BUILDER = {
    id: "2c4e6a8b-1d3f-4a5b-9c7d-8e6f4a2b0c1d",
    name: "Builder",
    role: "editor" as const,
    createdAt: "2026-12-20T06:00:00Z",
    expiresAt: "2027-03-20T06:00:00Z",
  };

  function teamApi(role: "owner" | "admin" | "member") {
    return { me: vi.fn(async () => ({ role }) as Awaited<ReturnType<import("../src/teamApi").TeamApi["me"]>>) };
  }

  async function openTeamTokens(api: ShareApi, team?: ReturnType<typeof teamApi>): Promise<HTMLElement> {
    render(<SharePanel api={api} teamApi={team} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    return screen.findByRole("region", { name: "Team agent tokens" });
  }

  it("the client reads the team tokens of the board", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { tokens: [BUILDER] }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "token-a", fetchMock);
    expect(await api.listTeamTokens?.()).toEqual([BUILDER]);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/team-tokens");
    expect(init.method).toBe("GET");
  });

  it("lists each team token with its permission and expiry, read-only, to an editor", async () => {
    const api = { ...fakeApi({ ...OWNER_VIEW, role: "editor" }), listTeamTokens: vi.fn(async () => [BUILDER]) };
    const region = await openTeamTokens(api, teamApi("member"));
    const list = await within(region).findByRole("list", { name: "Team agent tokens on this board" });
    const row = within(list).getByText("Builder").closest("li");
    expect(row?.textContent).toContain("Editor");
    expect(row?.textContent).toMatch(/token ends in \d+ (days|months) · 2027-03-20/);
    expect(within(region).queryByRole("button")).toBeNull();
    expect(within(region).queryByRole("link")).toBeNull();
  });

  it("gives team Owners and Admins a link to the Agent tokens page", async () => {
    for (const role of ["owner", "admin"] as const) {
      const api = { ...fakeApi(OWNER_VIEW), listTeamTokens: vi.fn(async () => [BUILDER]) };
      const region = await openTeamTokens(api, teamApi(role));
      const link = await within(region).findByRole("link", { name: "Manage team tokens on the Agent tokens page" });
      expect(link.getAttribute("href")).toBe("/team/agent-tokens");
      cleanup();
    }
  });

  it("shows no team token section on a board that no team token works on", async () => {
    const api = { ...fakeApi(OWNER_VIEW), listTeamTokens: vi.fn(async () => []) };
    render(<SharePanel api={api} teamApi={teamApi("owner")} />);
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    await screen.findByText("bob@example.test");
    await waitFor(() => expect(api.listTeamTokens).toHaveBeenCalled());
    expect(screen.queryByRole("region", { name: "Team agent tokens" })).toBeNull();
  });
});
