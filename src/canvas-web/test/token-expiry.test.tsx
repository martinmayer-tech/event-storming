// 0000191 REQ-008: the Ends after choice, its warnings, and the time left of each token (ADR-0197).
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AgentTokensPage } from "../src/AgentTokensPage";
import { SharePanel } from "../src/SharePanel";
import type { AgentToken, CanvasAccessList, IssuedAgentToken, ShareApi } from "../src/shareApi";
import type { IssuedTeamToken, Person, TeamAgentToken, TeamApi, TeamTokenRequest } from "../src/teamApi";
import {
  CAUTION_TEXT,
  DEFAULT_EXPIRY,
  EXPIRY_CHOICES,
  expiryWarning,
  isLongLived,
  timeLeftText,
  WARNING_TEXT,
} from "../src/tokenExpiry";

const NOW = new Date("2026-12-28T10:00:00.000Z");
const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;

const LABELS = ["6 hours", "12 hours", "1 day", "3 days", "7 days", "14 days", "30 days", "60 days", "90 days", "6 months", "12 months"];
const IDS = ["6h", "12h", "1d", "3d", "7d", "14d", "30d", "60d", "90d", "6mo", "12mo"];
const SECRET = `esa_${"C".repeat(43)}`;

function at(ms: number): string {
  return new Date(NOW.getTime() + ms).toISOString();
}

beforeEach(() => {
  // Only the clock is fake, so the Testing Library waits still run.
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(NOW);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("0000191 REQ-008 AC-1 and AC-2: the shared expiry module", () => {
  it("lists the eleven choices in order, with 7 days as the default", () => {
    expect(EXPIRY_CHOICES.map((choice) => choice.id)).toEqual(IDS);
    expect(EXPIRY_CHOICES.map((choice) => choice.label)).toEqual(LABELS);
    expect(DEFAULT_EXPIRY).toBe("7d");
  });

  it("warns for nothing up to 30 days, cautions at 60 and 90 days, and warns at 6 and 12 months", () => {
    expect(IDS.map((id) => expiryWarning(id))).toEqual([
      "none", "none", "none", "none", "none", "none", "none", "caution", "caution", "warning", "warning",
    ]);
    expect(CAUTION_TEXT).toBe("A longer-lived token is a bigger risk if it leaks. Revoke it when the work ends.");
    expect(WARNING_TEXT).toBe(
      "Long-lived tokens are risky. If this token leaks, anyone can use it until it ends or someone revokes it. " +
        "Choose the shortest time that covers the work.",
    );
  });
});

describe("0000191 REQ-008 AC-3: the time left of a token", () => {
  it.each([
    [30 * 60 * 1000, "ends in less than an hour"],
    [HOUR_MS, "ends in 1 hour"],
    [5 * HOUR_MS, "ends in 5 hours"],
    [5.5 * HOUR_MS, "ends in 5 hours"],
    [23 * HOUR_MS, "ends in 23 hours"],
    [DAY_MS, "ends in 1 day"],
    [7 * DAY_MS - 1000, "ends in 7 days"],
    [60 * DAY_MS, "ends in 60 days"],
    [90 * DAY_MS - 1000, "ends in 90 days"],
    [182.5 * DAY_MS, "ends in 6 months"],
    [335 * DAY_MS, "ends in 11 months"],
    [365 * DAY_MS, "ends in 12 months"],
  ])("shows %i ms as %s", (ms, text) => {
    expect(timeLeftText(at(ms), NOW)).toBe(text);
  });

  it("calls a token long-lived only with more than 90 days left", () => {
    expect(isLongLived(at(90 * DAY_MS), NOW)).toBe(false);
    expect(isLongLived(at(90 * DAY_MS + HOUR_MS), NOW)).toBe(true);
    expect(isLongLived(at(DAY_MS), NOW)).toBe(false);
  });
});

const OWNER_VIEW: CanvasAccessList = {
  canvasId: "c1",
  role: "owner",
  members: [{ subject: "sub-alice", email: "alice@example.test", role: "owner" }],
  invites: [],
};

function boardToken(name: string, expiresAt: string): AgentToken {
  return { id: `id-${name}`, name, role: "editor", createdBy: "sub-alice", createdAt: NOW.toISOString(), expiresAt };
}

function shareApi(tokens: AgentToken[] = []): ShareApi & { requests: unknown[] } {
  const requests: unknown[] = [];
  return {
    requests,
    listAgentTokens: vi.fn(async () => tokens),
    issueAgentToken: vi.fn(async (request: Parameters<ShareApi["issueAgentToken"]>[0]) => {
      requests.push(request);
      const issued: IssuedAgentToken = { ...boardToken(request.name, at(7 * DAY_MS)), token: SECRET };
      return issued;
    }),
    revokeAgentToken: vi.fn(async () => undefined),
    rotateAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    renameAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    listAccess: vi.fn(async () => OWNER_VIEW),
    putInvite: vi.fn(async () => undefined),
    deleteInvite: vi.fn(async () => undefined),
    removeMember: vi.fn(async () => undefined),
  };
}

async function openShareForm(api: ShareApi): Promise<HTMLElement> {
  render(<SharePanel api={api} canvasName="Checkout" canvasId="checkout-flow" />);
  fireEvent.click(screen.getByRole("button", { name: "Share" }));
  const agents = await screen.findByRole("region", { name: "AI agents" });
  fireEvent.click(within(agents).getByRole("button", { name: "Add an AI agent" }));
  return agents;
}

/** Checks the select, then each warning level as the choice changes. */
function checkWarnings(scope: HTMLElement): void {
  const select = within(scope).getByLabelText("Ends after") as HTMLSelectElement;
  expect(select.tagName).toBe("SELECT");
  expect(select.value).toBe("7d");
  expect([...select.options].map((option) => [option.value, option.textContent])).toEqual(IDS.map((id, i) => [id, LABELS[i]]));
  expect(within(scope).queryByText(CAUTION_TEXT)).toBeNull();
  expect(within(scope).queryByRole("alert")).toBeNull();

  for (const id of ["60d", "90d"]) {
    fireEvent.change(select, { target: { value: id } });
    expect(within(scope).getByText(CAUTION_TEXT)).toBeTruthy();
    expect(within(scope).queryByText(WARNING_TEXT)).toBeNull();
  }

  for (const id of ["6mo", "12mo"]) {
    fireEvent.change(select, { target: { value: id } });
    const warning = within(scope).getByRole("alert");
    expect(warning.textContent).toContain(WARNING_TEXT);
    // The warning style and its icon.
    expect(warning.className).toContain("es-warning-note");
    expect(warning.querySelector("svg")).not.toBeNull();
    expect(within(scope).queryByText(CAUTION_TEXT)).toBeNull();
  }

  fireEvent.change(select, { target: { value: "30d" } });
  expect(within(scope).queryByText(CAUTION_TEXT)).toBeNull();
  expect(within(scope).queryByText(WARNING_TEXT)).toBeNull();
}

describe("0000191 REQ-008 AC-1 and AC-2: the Share panel board token form", () => {
  it("offers Ends after with the eleven choices and shows each warning as the choice changes", async () => {
    checkWarnings(await openShareForm(shareApi()));
  });

  it("sends the default choice, and keeps the warning and the button label for 12 months", async () => {
    const api = shareApi();
    const agents = await openShareForm(api);
    fireEvent.change(within(agents).getByLabelText("Agent token name"), { target: { value: "Scribe" } });
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    await waitFor(() => expect(api.requests).toEqual([{ name: "Scribe", role: "editor", expiresIn: "7d" }]));

    fireEvent.click(within(agents).getByRole("button", { name: "Done" }));
    fireEvent.change(agentForm(agents),{ target: { value: "Archivist" } });
    fireEvent.change(within(agents).getByLabelText("Ends after"), { target: { value: "12mo" } });
    expect(within(agents).getByRole("alert").textContent).toContain(WARNING_TEXT);
    fireEvent.click(within(agents).getByRole("button", { name: "Add agent" }));
    await waitFor(() => expect(api.requests).toContainEqual({ name: "Archivist", role: "editor", expiresIn: "12mo" }));
  });

  it("shows the time left of each board token", async () => {
    render(
      <SharePanel
        api={shareApi([boardToken("Brief", at(5 * HOUR_MS)), boardToken("Long", at(335 * DAY_MS)), boardToken("Day", at(DAY_MS))])}
        canvasName="Checkout"
        canvasId="checkout-flow"
      />,
    );
    fireEvent.click(screen.getByRole("button", { name: "Share" }));
    const list = await screen.findByRole("list", { name: "Agent tokens" });
    const row = (name: string) => within(list).getByText(name).closest("li")?.textContent ?? "";
    expect(row("Brief")).toContain("ends in 5 hours");
    expect(row("Long")).toContain("ends in 11 months");
    expect(row("Day")).toContain("ends in 1 day");
  });
});

/** Opens the agent form again when it closed. */
function agentForm(agents: HTMLElement): HTMLElement {
  const open = within(agents).queryByRole("button", { name: "Add an AI agent" });
  if (open) fireEvent.click(open);
  return within(agents).getByLabelText("Agent token name");
}

function caller(): Person {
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

function teamToken(name: string, expiresAt: string): TeamAgentToken {
  return {
    id: `id-${name}`,
    name,
    role: "editor",
    scope: "team",
    canvasId: null,
    boards: [],
    issuer: { id: "alice-id", name: "Alice Test" },
    createdAt: NOW.toISOString(),
    expiresAt,
  };
}

type PageApi = Pick<TeamApi, "me"> & {
  listAgentTokens: () => Promise<TeamAgentToken[]>;
  issueTeamToken: (request: TeamTokenRequest) => Promise<IssuedTeamToken>;
  revokeAgentToken: (tokenId: string) => Promise<void>;
  rotateAgentToken: (tokenId: string, expiresIn: string) => Promise<IssuedTeamToken>;
  renameAgentToken: (tokenId: string, name: string) => Promise<TeamAgentToken>;
};

function pageApi(tokens: TeamAgentToken[] = []): PageApi & { requests: unknown[] } {
  const requests: unknown[] = [];
  return {
    requests,
    me: vi.fn(async () => caller()),
    listAgentTokens: vi.fn(async () => tokens),
    issueTeamToken: vi.fn(async (request: TeamTokenRequest) => {
      requests.push(request);
      return { ...teamToken(request.name, at(7 * DAY_MS)), token: SECRET };
    }),
    revokeAgentToken: vi.fn(async () => undefined),
    rotateAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
    renameAgentToken: vi.fn(async () => Promise.reject(new Error("unused"))),
  };
}

async function teamForm(api: PageApi): Promise<HTMLElement> {
  render(<AgentTokensPage api={api} />);
  return screen.findByRole("form", { name: "Create a team token" });
}

describe("0000191 REQ-008 AC-1 and AC-2: the Agent tokens page team token form", () => {
  it("offers Ends after with the eleven choices and shows each warning as the choice changes", async () => {
    checkWarnings(await teamForm(pageApi()));
  });

  it("sends the chosen expiry by name, and the Create button keeps its label", async () => {
    const api = pageApi();
    const form = await teamForm(api);
    fireEvent.change(within(form).getByLabelText("Agent token name"), { target: { value: "Writer" } });
    fireEvent.change(within(form).getByLabelText("Ends after"), { target: { value: "6mo" } });
    expect(within(form).getByRole("alert").textContent).toContain(WARNING_TEXT);
    fireEvent.click(within(form).getByRole("button", { name: "Create team token" }));
    await waitFor(() => expect(api.requests).toEqual([{ name: "Writer", role: "editor", expiresIn: "6mo" }]));
  });
});

describe("0000191 REQ-008 AC-3: the Agent tokens page list", () => {
  it("shows the time left of each token, and marks tokens with more than 90 days left in words", async () => {
    render(
      <AgentTokensPage
        api={pageApi([
          teamToken("Brief", at(5 * HOUR_MS)),
          teamToken("Quarter", at(90 * DAY_MS)),
          teamToken("Year", at(335 * DAY_MS)),
        ])}
      />,
    );
    const table = await screen.findByRole("table", { name: "Agent tokens" });
    const row = (name: string) => within(table).getByText(name).closest("tr") as HTMLElement;

    expect(row("Brief").textContent).toContain("ends in 5 hours");
    expect(row("Year").textContent).toContain("ends in 11 months");
    expect(row("Quarter").textContent).toContain("ends in 90 days");

    expect(within(row("Year")).getByText("More than 90 days left")).toBeTruthy();
    expect(row("Year").className).toContain("agent-tokens-long");
    for (const name of ["Brief", "Quarter"]) {
      expect(within(row(name)).queryByText("More than 90 days left")).toBeNull();
      expect(row(name).className).not.toContain("agent-tokens-long");
    }
  });
});
