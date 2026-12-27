import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { AuthSession } from "../src/auth";
import { TeamApiError, type Person, type TeamApi } from "../src/teamApi";
import { UserMenu } from "../src/UserMenu";

afterEach(cleanup);

const session: AuthSession = {
  username: "alice",
  getAccessToken: async () => "token",
  currentAccessToken: () => "token",
  signOut: async () => undefined,
};

function teamApi(me: () => Promise<Person>): TeamApi {
  const unused = vi.fn(async () => {
    throw new Error("not used");
  });
  return {
    me: vi.fn(me),
    updateMe: unused,
    list: unused,
    create: unused,
    update: unused,
    remove: unused,
    sendSetupEmail: unused,
    requestSupport: unused,
    withdrawRequest: unused,
  };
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

describe("0000155 REQ-001 the Team link", () => {
  it("AC-1: Owners and Admins see Team in the user menu", async () => {
    for (const role of ["owner", "admin"] as const) {
      render(<UserMenu session={session} teamApi={teamApi(async () => caller(role))} />);
      const link = await screen.findByRole("link", { name: "Team" });
      expect(link.getAttribute("href")).toBe("/team");
      cleanup();
    }
  });

  it("AC-4: a Member sees no Team link", async () => {
    const api = teamApi(async () => caller("member"));
    render(<UserMenu session={session} teamApi={api} />);
    await vi.waitFor(() => expect(api.me).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByRole("link", { name: "Team" })).toBeNull();
  });

  it("AC-4: no link shows when the team API refuses or is off", async () => {
    const api = teamApi(async () => {
      throw new TeamApiError(503, "team-unavailable");
    });
    render(<UserMenu session={session} teamApi={api} />);
    await vi.waitFor(() => expect(api.me).toHaveBeenCalled());
    await Promise.resolve();
    expect(screen.queryByRole("link", { name: "Team" })).toBeNull();
    expect(screen.getByRole("button", { name: "Sign out" })).toBeTruthy();
  });
});
