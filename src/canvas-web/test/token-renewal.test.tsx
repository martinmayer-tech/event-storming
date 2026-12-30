import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AgentTokensPage } from "../src/AgentTokensPage";
import { SharePanel } from "../src/SharePanel";
import { ShareApiError, createShareApi, type AgentToken, type CanvasAccessList, type ShareApi } from "../src/shareApi";
import { TeamApiError, createTeamApi, type Person, type TeamAgentToken, type TeamAgentTokenApi, type TeamApi } from "../src/teamApi";
import { EXPIRING_SOON_HOURS, expiryLine, tokenNameProblem, tokenStatus } from "../src/TokenRenewal";

/** 0000201 (ADR-0211): token status, expiry dates, Rotate, Regenerate, and Remove. */

afterEach(cleanup);

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
const NOW = new Date("2027-01-10T12:00:00.000Z");
const SECRET = `esa_${"N".repeat(43)}`;

function at(offset: number): string {
  return new Date(Date.now() + offset).toISOString();
}

describe("0000201 token status", () => {
  it("reads active, expiring soon for the last 48 hours, and expired", () => {
    expect(EXPIRING_SOON_HOURS).toBe(48);
    const ends = (offset: number) => ({ expiresAt: new Date(NOW.getTime() + offset).toISOString() });
    expect(tokenStatus(ends(3 * DAY_MS), NOW)).toBe("active");
    expect(tokenStatus(ends(48 * HOUR_MS + 1000), NOW)).toBe("active");
    expect(tokenStatus(ends(48 * HOUR_MS), NOW)).toBe("expiring");
    expect(tokenStatus(ends(HOUR_MS), NOW)).toBe("expiring");
    expect(tokenStatus(ends(0), NOW)).toBe("expired");
    expect(tokenStatus(ends(-DAY_MS), NOW)).toBe("expired");
    // The server's word wins over a page clock that runs slow.
    expect(tokenStatus({ ...ends(DAY_MS), status: "expired" }, NOW)).toBe("expired");
  });

  it("names the expiry date, and the date a token expired", () => {
    expect(expiryLine({ expiresAt: "2027-03-28T10:00:00.000Z" }, NOW)).toBe("Ends 28 March 2027");
    expect(expiryLine({ expiresAt: "2027-01-02T10:00:00.000Z", status: "expired" }, NOW)).toBe("Expired 2 January 2027");
  });
});

describe("0000201 rotate clients", () => {
  function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }

  it("the Share panel client posts the expiry to the board rotate route", async () => {
    const fetchMock = vi.fn(async () => json(200, { id: "t1", token: SECRET }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "person", fetchMock as unknown as typeof fetch);
    expect((await api.rotateAgentToken("t1", "30d")).token).toBe(SECRET);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/agent-tokens/t1/rotate");
    expect(init.method).toBe("POST");
    expect(init.body).toBe(JSON.stringify({ expiresIn: "30d" }));
  });

  it("the team client posts the expiry to the team rotate route, and reads a refusal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(200, { id: "t2", token: SECRET }))
      .mockResolvedValueOnce(json(409, { error: "token-limit" }));
    const api = createTeamApi("http://127.0.0.1:1234", () => "person", fetchMock as unknown as typeof fetch);
    expect((await api.rotateAgentToken("t2", "7d")).token).toBe(SECRET);
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/agent-tokens/t2/rotate");
    expect(init.body).toBe(JSON.stringify({ expiresIn: "7d" }));
    await expect(api.rotateAgentToken("t2", "7d")).rejects.toMatchObject({ status: 409, code: "token-limit" });
  });
});

const OWNER_VIEW: CanvasAccessList = {
  canvasId: "c1",
  role: "owner",
  members: [{ subject: "sub-alice", email: "alice@example.test", role: "owner" }],
  invites: [],
};

function boardToken(id: string, name: string, expiresAt: string, status: "active" | "expired"): AgentToken {
  return { id, name, role: "editor", createdBy: "sub-alice", createdAt: at(-30 * DAY_MS), expiresAt, status };
}

function shareApi(tokens: AgentToken[]): ShareApi & { calls: string[] } {
  const calls: string[] = [];
  let list = [...tokens];
  return {
    calls,
    listAccess: vi.fn(async () => OWNER_VIEW),
    putInvite: vi.fn(async () => undefined),
    deleteInvite: vi.fn(async () => undefined),
    removeMember: vi.fn(async () => undefined),
    listAgentTokens: vi.fn(async () => [...list]),
    issueAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    revokeAgentToken: vi.fn(async (tokenId: string) => {
      calls.push(`revoke ${tokenId}`);
      list = list.filter((token) => token.id !== tokenId);
    }),
    rotateAgentToken: vi.fn(async (tokenId: string, expiresIn: string) => {
      calls.push(`rotate ${tokenId} ${expiresIn}`);
      const current = list.find((token) => token.id === tokenId);
      if (!current) throw new ShareApiError(404, "token-not-found");
      const renewed: AgentToken = { ...current, status: "active", expiresAt: at(30 * DAY_MS) };
      list = list.map((token) => (token.id === tokenId ? renewed : token));
      return { ...renewed, token: SECRET };
    }),
    renameAgentToken: vi.fn(async (tokenId: string, name: string) => {
      calls.push(`rename ${tokenId} ${name}`);
      const current = list.find((token) => token.id === tokenId);
      if (!current) throw new ShareApiError(404, "token-not-found");
      const renamed: AgentToken = { ...current, name };
      list = list.map((token) => (token.id === tokenId ? renamed : token));
      return renamed;
    }),
  };
}

async function openAgents(api: ShareApi): Promise<HTMLElement> {
  render(<SharePanel api={api} />);
  fireEvent.click(screen.getByRole("button", { name: "Share" }));
  return screen.findByRole("region", { name: "AI agents" });
}

function rowNamed(scope: HTMLElement, name: string): HTMLElement {
  const row = within(scope).getByText(name).closest("li");
  if (!row) throw new Error(`no row for ${name}`);
  return row;
}

describe("0000201 REQ-003 the Share panel", () => {
  const tokens = () => [
    boardToken("a1", "Summariser", at(20 * DAY_MS), "active"),
    boardToken("a2", "Nightly", at(5 * HOUR_MS), "active"),
    boardToken("a3", "Stale", at(-2 * DAY_MS), "expired"),
  ];

  it("AC-1: lists active, expiring, and expired tokens with a status and the expiry date", async () => {
    const agents = await openAgents(shareApi(tokens()));
    await within(agents).findByText("Summariser");
    expect(rowNamed(agents, "Summariser").textContent).toMatch(/Active.*token ends in 20 days/);
    expect(rowNamed(agents, "Nightly").textContent).toContain("Expiring soon");
    const stale = rowNamed(agents, "Stale");
    expect(stale.textContent).toContain("Expired");
    expect(stale.textContent).toMatch(/token expired · \d{4}-\d{2}-\d{2}/);
    expect(stale.className).toContain("share-row-expired");
  });

  it("AC-2: an active token offers Rotate and Revoke, and an expired one Regenerate and Remove", async () => {
    const agents = await openAgents(shareApi(tokens()));
    await within(agents).findByText("Summariser");
    const active = within(rowNamed(agents, "Summariser"));
    expect(active.getByRole("button", { name: "Rotate Summariser" })).toBeTruthy();
    expect(active.getByRole("button", { name: "Revoke Summariser" })).toBeTruthy();
    expect(active.queryByRole("button", { name: "Regenerate Summariser" })).toBeNull();
    const stale = within(rowNamed(agents, "Stale"));
    expect(stale.getByRole("button", { name: "Regenerate Stale" })).toBeTruthy();
    expect(stale.getByRole("button", { name: "Remove Stale" })).toBeTruthy();
    expect(stale.queryByRole("button", { name: "Rotate Stale" })).toBeNull();
  });

  it("AC-3: Rotate asks for an expiry, then shows the new secret once", async () => {
    const api = shareApi(tokens());
    const agents = await openAgents(api);
    fireEvent.click(await within(agents).findByRole("button", { name: "Rotate Summariser" }));
    const form = within(agents).getByRole("form", { name: "Rotate Summariser" });
    expect(document.activeElement?.textContent).toBe("Rotate Summariser");
    expect(form.textContent).toContain("The current secret stops at once");
    fireEvent.change(within(form).getByLabelText("Ends after"), { target: { value: "30d" } });
    fireEvent.click(within(form).getByRole("button", { name: "Rotate token" }));
    await waitFor(() => expect(api.calls).toEqual(["rotate a1 30d"]));
    expect(await within(agents).findByLabelText("New agent token")).toHaveProperty("value", SECRET);
    expect(within(agents).getByText("Rotated Summariser.")).toBeTruthy();
    expect(within(agents).queryByRole("form", { name: "Rotate Summariser" })).toBeNull();
    fireEvent.click(within(agents).getByRole("button", { name: "Done" }));
    expect(within(agents).queryByLabelText("New agent token")).toBeNull();
  });

  it("AC-3: Regenerate brings back an expired token, and Escape cancels the form", async () => {
    const api = shareApi(tokens());
    const agents = await openAgents(api);
    fireEvent.click(await within(agents).findByRole("button", { name: "Regenerate Stale" }));
    const form = within(agents).getByRole("form", { name: "Regenerate Stale" });
    fireEvent.keyDown(within(form).getByLabelText("Ends after"), { key: "Escape" });
    expect(within(agents).queryByRole("form", { name: "Regenerate Stale" })).toBeNull();
    // Escape closed the form, not the Share dialog.
    expect(screen.getByRole("dialog")).toBeTruthy();
    fireEvent.click(within(agents).getByRole("button", { name: "Regenerate Stale" }));
    fireEvent.click(within(agents).getByRole("button", { name: "Regenerate token" }));
    await waitFor(() => expect(api.calls).toEqual(["rotate a3 7d"]));
    await within(agents).findByText("Regenerated Stale.");
    await waitFor(() => expect(rowNamed(agents, "Stale").textContent).toContain("Active"));
  });

  it("AC-2: Remove clears an expired token from the list", async () => {
    const api = shareApi(tokens());
    const agents = await openAgents(api);
    fireEvent.click(await within(agents).findByRole("button", { name: "Remove Stale" }));
    await waitFor(() => expect(api.calls).toEqual(["revoke a3"]));
    await within(agents).findByText("Removed Stale.");
    expect(within(agents).queryByText("Stale")).toBeNull();
  });

  it("AC-3: a full board refuses a regenerate with the limit text", async () => {
    const api = shareApi(tokens());
    api.rotateAgentToken = vi.fn(async () => Promise.reject(new ShareApiError(409, "token-limit")));
    const agents = await openAgents(api);
    fireEvent.click(await within(agents).findByRole("button", { name: "Regenerate Stale" }));
    fireEvent.click(within(agents).getByRole("button", { name: "Regenerate token" }));
    expect((await within(agents).findByRole("alert")).textContent).toContain("already holds 20 agent tokens");
  });
});

function person(): Person {
  return {
    id: "alice-id",
    username: "alice",
    email: "alice@example.test",
    emailVerified: true,
    firstName: "Alice",
    lastName: "Test",
    enabled: true,
    role: "owner",
  };
}

function teamToken(id: string, name: string, scope: "canvas" | "team", expiresAt: string, status: "active" | "expired"): TeamAgentToken {
  return {
    id,
    name,
    role: "editor",
    scope,
    canvasId: scope === "canvas" ? "c1" : null,
    boards: [{ canvasId: "c1", name: "Order flow" }],
    issuer: { id: "alice-id", name: "Alice Test" },
    createdAt: at(-30 * DAY_MS),
    expiresAt,
    status,
  };
}

function pageApi(tokens: TeamAgentToken[]): Pick<TeamApi, "me"> & TeamAgentTokenApi & { calls: string[] } {
  const calls: string[] = [];
  let list = [...tokens];
  return {
    calls,
    me: vi.fn(async () => person()),
    listAgentTokens: vi.fn(async () => [...list]),
    issueTeamToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    revokeAgentToken: vi.fn(async (tokenId: string) => {
      calls.push(`revoke ${tokenId}`);
      list = list.filter((token) => token.id !== tokenId);
    }),
    rotateAgentToken: vi.fn(async (tokenId: string, expiresIn: string) => {
      calls.push(`rotate ${tokenId} ${expiresIn}`);
      const current = list.find((token) => token.id === tokenId);
      if (!current) throw new TeamApiError(404, "token-not-found");
      const renewed: TeamAgentToken = { ...current, status: "active", expiresAt: at(14 * DAY_MS) };
      list = list.map((token) => (token.id === tokenId ? renewed : token));
      return { ...renewed, token: SECRET };
    }),
    renameAgentToken: vi.fn(async (tokenId: string, name: string) => {
      calls.push(`rename ${tokenId} ${name}`);
      const current = list.find((token) => token.id === tokenId);
      if (!current) throw new TeamApiError(404, "token-not-found");
      const renamed: TeamAgentToken = { ...current, name };
      list = list.map((token) => (token.id === tokenId ? renamed : token));
      return renamed;
    }),
  };
}

async function tableRow(name: string): Promise<HTMLElement> {
  const table = await screen.findByRole("table", { name: "Agent tokens" });
  const row = within(table).getByText(name).closest("tr");
  if (!row) throw new Error(`no row for ${name}`);
  return row;
}

describe("0000201 REQ-004 the Agent tokens page", () => {
  const tokens = () => [
    teamToken("b1", "Board bot", "canvas", at(20 * DAY_MS), "active"),
    teamToken("b2", "Builder", "team", at(-3 * DAY_MS), "expired"),
  ];

  it("AC-1: shows a Status column, the expiry date, and the date an expired token ended", async () => {
    render(<AgentTokensPage api={pageApi(tokens())} />);
    const table = await screen.findByRole("table", { name: "Agent tokens" });
    expect(within(table).getByRole("columnheader", { name: "Status" })).toBeTruthy();
    const active = await tableRow("Board bot");
    expect(active.textContent).toContain("Active");
    expect(active.textContent).toMatch(/ends in 20 days/);
    const expired = await tableRow("Builder");
    expect(expired.className).toBe("agent-tokens-expired");
    expect(expired.textContent).toMatch(/Expired.*Expired \d{1,2} \w+ \d{4}/);
    expect(expired.textContent).not.toContain("ends in");
  });

  it("AC-2: rotates a board token and regenerates a team token, showing each secret once", async () => {
    const api = pageApi(tokens());
    render(<AgentTokensPage api={api} />);
    fireEvent.click(within(await tableRow("Board bot")).getByRole("button", { name: "Rotate Board bot" }));
    fireEvent.click(within(screen.getByRole("form", { name: "Rotate Board bot" })).getByRole("button", { name: "Rotate token" }));
    expect(await screen.findByLabelText("New board token")).toHaveProperty("value", SECRET);
    await screen.findByText("Rotated Board bot.");
    fireEvent.click(screen.getByRole("button", { name: "Done" }));

    fireEvent.click(within(await tableRow("Builder")).getByRole("button", { name: "Regenerate Builder" }));
    const form = screen.getByRole("form", { name: "Regenerate Builder" });
    fireEvent.change(within(form).getByLabelText("Ends after"), { target: { value: "14d" } });
    fireEvent.click(within(form).getByRole("button", { name: "Regenerate token" }));
    expect(await screen.findByLabelText("New team token")).toHaveProperty("value", SECRET);
    expect(api.calls).toEqual(["rotate b1 7d", "rotate b2 14d"]);
    await waitFor(async () => expect((await tableRow("Builder")).textContent).toContain("Active"));
  });

  it("AC-2: Remove asks first, then clears an expired token", async () => {
    const api = pageApi(tokens());
    render(<AgentTokensPage api={api} />);
    fireEvent.click(within(await tableRow("Builder")).getByRole("button", { name: "Remove Builder" }));
    const dialog = screen.getByRole("dialog", { name: "Remove Builder?" });
    expect(dialog.textContent).toContain("nobody can regenerate it");
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(api.calls).toEqual(["revoke b2"]));
    await screen.findByText("Removed Builder.");
  });
});

/** 0000211 (ADR-0215): Rename on each token, in both lists. */
describe("0000211 REQ-001 rename clients", () => {
  function json(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }

  it("the Share panel client patches the board token route with the name only", async () => {
    const fetchMock = vi.fn(async () => json(200, { id: "t1", name: "Scribe" }));
    const api = createShareApi("http://127.0.0.1:1234", "c1", () => "person", fetchMock as unknown as typeof fetch);
    expect((await api.renameAgentToken("t1", "Scribe")).name).toBe("Scribe");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/canvases/c1/agent-tokens/t1");
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ name: "Scribe" }));
  });

  it("the team client patches the team token route, and reads a refusal", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(json(200, { id: "t2", name: "Builder two" }))
      .mockResolvedValueOnce(json(400, { error: "invalid-body" }));
    const api = createTeamApi("http://127.0.0.1:1234", () => "person", fetchMock as unknown as typeof fetch);
    expect((await api.renameAgentToken("t2", "Builder two")).name).toBe("Builder two");
    const [url, init] = fetchMock.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/agent-tokens/t2");
    expect(init.method).toBe("PATCH");
    await expect(api.renameAgentToken("t2", "x")).rejects.toMatchObject({ status: 400, code: "invalid-body" });
  });

  it("names the rule a new name breaks", () => {
    expect(tokenNameProblem("Scribe")).toBeNull();
    expect(tokenNameProblem("  ")).toBe("Enter a name for the agent token.");
    expect(tokenNameProblem("x".repeat(65))).toBe("Use at most 64 characters for the agent token name.");
    expect(tokenNameProblem("😀".repeat(64))).toBeNull();
    expect(tokenNameProblem("bot@example.com")).toMatch(/@ sign/);
  });
});

describe("0000211 REQ-003 Rename in the Share panel", () => {
  it("AC-1, AC-2: an active and an expired token offer Rename, the form takes focus, and the list shows the new name", async () => {
    const api = shareApi([
      boardToken("a1", "Summariser", at(20 * DAY_MS), "active"),
      boardToken("a3", "Stale", at(-2 * DAY_MS), "expired"),
    ]);
    const agents = await openAgents(api);
    await within(agents).findByText("Summariser");
    expect(within(rowNamed(agents, "Stale")).getByRole("button", { name: "Rename Stale" })).toBeTruthy();
    const button = within(rowNamed(agents, "Summariser")).getByRole("button", { name: "Rename Summariser" });
    button.focus();
    fireEvent.click(button);
    const form = within(agents).getByRole("form", { name: "Rename Summariser" });
    const field = within(form).getByLabelText("New agent token name");
    expect(document.activeElement).toBe(field);
    expect(field).toHaveProperty("value", "Summariser");
    expect(form.textContent).toContain("The secret stays the same.");
    fireEvent.change(field, { target: { value: "  Board scribe  " } });
    fireEvent.click(within(form).getByRole("button", { name: "Rename token" }));
    await within(agents).findByText("Renamed Summariser to Board scribe.");
    expect(api.calls).toEqual(["rename a1 Board scribe"]);
    expect(within(agents).getByText("Board scribe")).toBeTruthy();
    expect(within(agents).queryByRole("form", { name: "Rename Summariser" })).toBeNull();
    // No secret shows, because the secret stays.
    expect(within(agents).queryByLabelText("New agent token")).toBeNull();
  });

  it("AC-2: a long or empty name stays on the page with a reason, and Escape cancels the form", async () => {
    const api = shareApi([boardToken("a1", "Summariser", at(20 * DAY_MS), "active")]);
    const agents = await openAgents(api);
    await within(agents).findByText("Summariser");
    const button = within(rowNamed(agents, "Summariser")).getByRole("button", { name: "Rename Summariser" });
    button.focus();
    fireEvent.click(button);
    const form = within(agents).getByRole("form", { name: "Rename Summariser" });
    const field = within(form).getByLabelText("New agent token name");
    fireEvent.change(field, { target: { value: "x".repeat(65) } });
    fireEvent.click(within(form).getByRole("button", { name: "Rename token" }));
    expect(within(form).getByRole("alert").textContent).toBe("Use at most 64 characters for the agent token name.");
    expect(field.getAttribute("aria-invalid")).toBe("true");
    expect(field.getAttribute("aria-describedby")).toContain("share-agent-rename-error");
    expect(api.calls).toEqual([]);
    fireEvent.keyDown(field, { key: "Escape" });
    expect(within(agents).queryByRole("form", { name: "Rename Summariser" })).toBeNull();
    expect(document.activeElement).toBe(button);
  });
});

describe("0000211 REQ-003 Rename on the Agent tokens page", () => {
  it("AC-1: renames a board token and an expired team token, and keeps each secret hidden", async () => {
    const api = pageApi([
      teamToken("b1", "Board bot", "canvas", at(20 * DAY_MS), "active"),
      teamToken("b2", "Builder", "team", at(-3 * DAY_MS), "expired"),
    ]);
    render(<AgentTokensPage api={api} />);
    fireEvent.click(within(await tableRow("Builder")).getByRole("button", { name: "Rename Builder" }));
    const form = screen.getByRole("form", { name: "Rename Builder" });
    fireEvent.change(within(form).getByLabelText("New agent token name"), { target: { value: "Night builder" } });
    fireEvent.click(within(form).getByRole("button", { name: "Rename token" }));
    await screen.findByText("Renamed Builder to Night builder.");
    expect((await tableRow("Night builder")).textContent).toContain("Expired");

    fireEvent.click(within(await tableRow("Board bot")).getByRole("button", { name: "Rename Board bot" }));
    const second = screen.getByRole("form", { name: "Rename Board bot" });
    fireEvent.change(within(second).getByLabelText("New agent token name"), { target: { value: "Reviewer" } });
    fireEvent.click(within(second).getByRole("button", { name: "Rename token" }));
    await screen.findByText("Renamed Board bot to Reviewer.");
    expect(api.calls).toEqual(["rename b2 Night builder", "rename b1 Reviewer"]);
    expect(screen.queryByLabelText("New team token")).toBeNull();
  });
});
