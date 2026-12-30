import { readFileSync } from "node:fs";
import path from "node:path";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createTeamApi,
  TeamApiError,
  type IssuedTeamToken,
  type Person,
  type TeamAgentToken,
  type TeamApi,
  type TeamTokenRequest,
} from "../src/teamApi";
import { AgentTokensPage } from "../src/AgentTokensPage";
import { TeamPage } from "../src/TeamPage";

afterEach(cleanup);

function jsonResponse(status: number, body: unknown): Response {
  return new Response(body === undefined ? null : JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

function caller(role: Person["role"]): Person {
  return {
    id: "alice-id",
    username: "alice",
    email: "alice@example.test",
    emailVerified: true,
    firstName: "Alice",
    lastName: "Test",
    enabled: true,
    role,
  };
}

const SUMMARISER: TeamAgentToken = {
  id: "7d6f1c1e-2b3a-4c5d-8e9f-0a1b2c3d4e5f",
  name: "Summariser",
  role: "editor",
  scope: "canvas",
  canvasId: "board-one",
  boards: [{ canvasId: "board-one", name: "Checkout flow" }],
  issuer: { id: "alice-id", name: "Alice Test" },
  createdAt: "2026-12-09T10:00:00.000Z",
  expiresAt: "2027-03-09T10:00:00.000Z",
};

const PLANNER: TeamAgentToken = {
  id: "8e7f2d2f-3c4b-4d6e-9f0a-1b2c3d4e5f60",
  name: "Planner",
  role: "viewer",
  scope: "team",
  canvasId: null,
  boards: [
    { canvasId: "board-two", name: "Refunds" },
    { canvasId: "board-three", name: "Onboarding" },
  ],
  issuer: { id: "bob-id", name: "Removed person" },
  createdAt: "2026-12-10T10:00:00.000Z",
  expiresAt: "2027-03-28T10:00:00.000Z",
};

const SCOUT: TeamAgentToken = {
  ...PLANNER,
  id: "9f803e30-4d5c-4e7f-8a1b-2c3d4e5f6071",
  name: "Scout",
  role: "editor",
  boards: [],
  issuer: { id: "alice-id", name: "Alice Test" },
};

const SECRET = `esa_${"B".repeat(43)}`;
const ROTATED_SECRET = `esa_${"S".repeat(43)}`;

type PageApi = Pick<TeamApi, "me"> & {
  listAgentTokens: () => Promise<TeamAgentToken[]>;
  issueTeamToken: (request: TeamTokenRequest) => Promise<IssuedTeamToken>;
  revokeAgentToken: (tokenId: string) => Promise<void>;
  rotateAgentToken: (tokenId: string, expiresIn: string) => Promise<IssuedTeamToken>;
  renameAgentToken: (tokenId: string, name: string) => Promise<TeamAgentToken>;
};

function fakeApi(role: Person["role"], tokens: TeamAgentToken[] = [SUMMARISER, PLANNER, SCOUT]): PageApi & { calls: string[] } {
  const calls: string[] = [];
  let active = [...tokens];
  return {
    calls,
    me: vi.fn(async () => caller(role)),
    listAgentTokens: vi.fn(async () => [...active]),
    issueTeamToken: vi.fn(async (request: TeamTokenRequest) => {
      calls.push(`issue ${JSON.stringify(request)}`);
      const issued: IssuedTeamToken = {
        id: "a0914f41-5e6d-4f80-9b2c-3d4e5f607182",
        name: request.name,
        role: request.role,
        scope: "team",
        canvasId: null,
        boards: [],
        issuer: { id: "alice-id", name: "Alice Test" },
        createdAt: "2026-12-28T10:00:00.000Z",
        expiresAt: "2027-03-28T10:00:00.000Z",
        token: SECRET,
      };
      const record: TeamAgentToken = { ...issued };
      delete (record as Partial<IssuedTeamToken>).token;
      active = [...active, record];
      return issued;
    }),
    revokeAgentToken: vi.fn(async (tokenId: string) => {
      calls.push(`revoke ${tokenId}`);
      active = active.filter((token) => token.id !== tokenId);
    }),
    rotateAgentToken: vi.fn(async (tokenId: string, expiresIn: string) => {
      calls.push(`rotate ${tokenId} ${expiresIn}`);
      const current = active.find((token) => token.id === tokenId);
      if (!current) throw new TeamApiError(404, "token-not-found");
      const renewed: TeamAgentToken = { ...current, status: "active", expiresAt: "2027-04-28T10:00:00.000Z" };
      active = active.map((token) => (token.id === tokenId ? renewed : token));
      return { ...renewed, token: ROTATED_SECRET };
    }),
    renameAgentToken: vi.fn(async (tokenId: string, name: string) => {
      calls.push(`rename ${tokenId} ${name}`);
      const current = active.find((token) => token.id === tokenId);
      if (!current) throw new TeamApiError(404, "token-not-found");
      const renamed: TeamAgentToken = { ...current, name };
      active = active.map((token) => (token.id === tokenId ? renamed : token));
      return renamed;
    }),
  };
}

async function rowOf(name: string): Promise<HTMLElement> {
  const table = await screen.findByRole("table", { name: "Agent tokens" });
  const row = within(table).getByText(name).closest("tr");
  if (!row) throw new Error(`no row for ${name}`);
  return row;
}

function issueForm(): HTMLElement {
  return screen.getByRole("form", { name: "Create a team token" });
}

describe("0000183 ADR-0194 team agent token client", () => {
  function api(fetchMock: ReturnType<typeof vi.fn>) {
    return createTeamApi("http://127.0.0.1:1234", () => "token-a", fetchMock as unknown as typeof fetch);
  }

  function lastCall(fetchMock: ReturnType<typeof vi.fn>): [string, RequestInit] {
    return fetchMock.mock.calls.at(-1) as unknown as [string, RequestInit];
  }

  it("lists every agent token of the team with the bearer token", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, { tokens: [SUMMARISER, PLANNER] }));
    expect(await api(fetchMock).listAgentTokens()).toEqual([SUMMARISER, PLANNER]);
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/agent-tokens");
    expect(init.method).toBe("GET");
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-a");
  });

  it("issues a team token and returns its secret", async () => {
    const issued: IssuedTeamToken = { ...PLANNER, boards: [], token: SECRET };
    const fetchMock = vi.fn(async () => jsonResponse(201, issued));
    const request = { name: "Planner", role: "viewer" as const, expiresInDays: 30 };
    expect(await api(fetchMock).issueTeamToken(request)).toEqual(issued);
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/agent-tokens");
    expect(init.method).toBe("POST");
    expect(JSON.parse(String(init.body))).toEqual(request);
  });

  it("revokes any agent token by its id and reads the refusal code", async () => {
    const fetchMock = vi.fn(async () => new Response(null, { status: 204 }));
    await api(fetchMock).revokeAgentToken(PLANNER.id);
    const [url, init] = lastCall(fetchMock);
    expect(url).toBe(`http://127.0.0.1:1234/api/v1/team/agent-tokens/${PLANNER.id}`);
    expect(init.method).toBe("DELETE");

    const refusing = vi.fn(async () => jsonResponse(409, { error: "token-limit" }));
    const refusal = await api(refusing)
      .issueTeamToken({ name: "One more", role: "editor" })
      .catch((error: unknown) => error);
    expect(refusal).toBeInstanceOf(TeamApiError);
    expect((refusal as TeamApiError).code).toBe("token-limit");
  });
});

describe("0000183 ADR-0194 Agent tokens page", () => {
  it("lists every agent token with each column", async () => {
    render(<AgentTokensPage api={fakeApi("owner")} />);
    const table = await screen.findByRole("table", { name: "Agent tokens" });
    const headers = within(table)
      .getAllByRole("columnheader")
      .map((cell) => cell.textContent);
    for (const column of ["Agent token name", "Kind", "Board", "Token permission", "Issued by", "Ends on"]) {
      expect(headers).toContain(column);
    }

    const summariser = await rowOf("Summariser");
    expect(within(summariser).getByText("Board token")).toBeTruthy();
    expect(within(summariser).getByRole("link", { name: "Checkout flow" }).getAttribute("href")).toBe("/c/board-one");
    expect(within(summariser).getByText("Editor")).toBeTruthy();
    expect(within(summariser).getByText("Alice Test")).toBeTruthy();
    expect(within(summariser).getByText("9 March 2027")).toBeTruthy();

    const planner = await rowOf("Planner");
    expect(within(planner).getByText("Team token")).toBeTruthy();
    expect(within(planner).getByRole("link", { name: "Refunds" }).getAttribute("href")).toBe("/c/board-two");
    expect(within(planner).getByRole("link", { name: "Onboarding" }).getAttribute("href")).toBe("/c/board-three");
    expect(within(planner).getByText("Viewer")).toBeTruthy();
    expect(within(planner).getByText("Removed person")).toBeTruthy();
    expect(within(planner).getByText("28 March 2027")).toBeTruthy();

    expect(within(await rowOf("Scout")).getByText("No boards yet")).toBeTruthy();
  });

  it("an Admin sees the page as an Owner does, inside the app header", async () => {
    render(<AgentTokensPage api={fakeApi("admin")} account={<span>Account menu</span>} />);
    expect(await screen.findByRole("table", { name: "Agent tokens" })).toBeTruthy();
    expect(screen.getByRole("banner").textContent).toContain("Account menu");
    expect(screen.getByRole("heading", { level: 1, name: "Agent tokens" })).toBeTruthy();
  });

  it("revoke asks to confirm first, then calls the API and reloads the list", async () => {
    const api = fakeApi("owner");
    render(<AgentTokensPage api={api} />);
    const revoke = within(await rowOf("Planner")).getByRole("button", { name: "Revoke Planner" });
    expect(revoke.classList.contains("es-icon-button-danger")).toBe(true);
    fireEvent.click(revoke);
    const dialog = screen.getByRole("dialog", { name: "Revoke Planner?" });
    expect(api.revokeAgentToken).not.toHaveBeenCalled();

    fireEvent.click(within(dialog).getByRole("button", { name: "Cancel" }));
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.revokeAgentToken).not.toHaveBeenCalled();

    fireEvent.click(within(await rowOf("Planner")).getByRole("button", { name: "Revoke Planner" }));
    fireEvent.click(within(screen.getByRole("dialog", { name: "Revoke Planner?" })).getByRole("button", { name: "Revoke" }));
    await waitFor(() => expect(api.calls).toContain(`revoke ${PLANNER.id}`));
    await waitFor(() => expect(screen.queryByText("Planner")).toBeNull());
    expect(await screen.findByText("Revoked Planner.")).toBeTruthy();
  });

  it("issuing a team token shows the secret once with Copy and Done", async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const api = fakeApi("owner");
    render(<AgentTokensPage api={api} />);
    await rowOf("Summariser");

    const form = issueForm();
    expect(within(form).getByText("A team token can create boards and works only on the boards it creates.")).toBeTruthy();
    const name = within(form).getByLabelText("Agent token name");
    const hint = document.getElementById(name.getAttribute("aria-describedby") ?? "");
    expect(hint?.textContent).toBe("The agent appears under this name on the board.");
    // 0000191 REQ-008: Ends after is a choice, 7 days by default.
    const endsAfter = within(form).getByLabelText("Ends after") as HTMLSelectElement;
    expect(endsAfter.tagName).toBe("SELECT");
    expect(endsAfter.value).toBe("7d");

    fireEvent.change(name, { target: { value: "Writer" } });
    fireEvent.change(within(form).getByLabelText("Token permission"), { target: { value: "viewer" } });
    fireEvent.change(endsAfter, { target: { value: "30d" } });
    fireEvent.click(within(form).getByRole("button", { name: "Create team token" }));
    await waitFor(() =>
      expect(api.calls).toContain(`issue ${JSON.stringify({ name: "Writer", role: "viewer", expiresIn: "30d" })}`),
    );

    const secret = (await screen.findByLabelText("New team token")) as HTMLInputElement;
    expect(secret.value).toBe(SECRET);
    expect(secret.readOnly).toBe(true);
    expect(await rowOf("Writer")).toBeTruthy();

    fireEvent.click(screen.getByRole("button", { name: "Copy" }));
    await waitFor(() => expect(writeText).toHaveBeenCalledWith(SECRET));

    fireEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(screen.queryByLabelText("New team token")).toBeNull();
    expect(document.body.innerHTML).not.toContain(SECRET);
  });

  it.each([
    ["token-limit", 409, "The team holds the most agent tokens allowed. Revoke one before you add another."],
    ["not-allowed", 403, "Only Owners and Admins manage agent tokens."],
    ["rate-limited", 429, "Too many requests. Wait a minute, then try again."],
    ["something-else", 500, "The server refused the change. Try again."],
  ])("shows the %s refusal as a short sentence", async (code, status, text) => {
    const api = fakeApi("owner");
    api.issueTeamToken = vi.fn(async () => {
      throw new TeamApiError(status, code);
    });
    render(<AgentTokensPage api={api} />);
    await rowOf("Summariser");
    const form = issueForm();
    fireEvent.change(within(form).getByLabelText("Agent token name"), { target: { value: "One more" } });
    fireEvent.click(within(form).getByRole("button", { name: "Create team token" }));
    expect((await screen.findByRole("alert")).textContent).toBe(text);
  });

  it("a Member sees the message and no table", async () => {
    const api = fakeApi("member");
    render(<AgentTokensPage api={api} />);
    expect(await screen.findByText("Only Owners and Admins manage agent tokens.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(screen.queryByRole("form", { name: "Create a team token" })).toBeNull();
    expect(api.listAgentTokens).not.toHaveBeenCalled();
  });
});

describe("0000183 ADR-0194 the Agent tokens link on the Team page", () => {
  function teamApi(role: Person["role"]): TeamApi {
    const unused = vi.fn(async () => {
      throw new Error("not used");
    });
    return {
      me: vi.fn(async () => caller(role)),
      updateMe: unused,
      list: vi.fn(async () => [caller(role)]),
      create: unused,
      update: unused,
      remove: unused,
      sendSetupEmail: unused,
      requestSupport: unused,
      withdrawRequest: unused,
    };
  }

  it("Owners and Admins see the link", async () => {
    for (const role of ["owner", "admin"] as const) {
      render(<TeamPage api={teamApi(role)} />);
      const link = await screen.findByRole("link", { name: "Agent tokens" });
      expect(link.getAttribute("href")).toBe("/team/agent-tokens");
      cleanup();
    }
  });

  it("a Member sees no link", async () => {
    const api = teamApi("member");
    render(<TeamPage api={api} />);
    await waitFor(() => expect(api.me).toHaveBeenCalled());
    await screen.findByRole("heading", { level: 1, name: "Team" });
    await Promise.resolve();
    expect(screen.queryByRole("link", { name: "Agent tokens" })).toBeNull();
  });
});

describe("0000183 ADR-0194 the /team/agent-tokens route", () => {
  it("main.tsx loads the page as its own chunk for that path", () => {
    const source = readFileSync(path.join(import.meta.dirname, "..", "src", "main.tsx"), "utf8");
    expect(source).toContain('import("./AgentTokensPage")');
    expect(source).toContain("team\\/agent-tokens");
    expect(source).toContain("<AgentTokensPage");
  });
});
