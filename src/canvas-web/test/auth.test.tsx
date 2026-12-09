import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import {
  CALLBACK_PATH,
  safeReturnPath,
  SignInError,
  startAuth,
  type AuthUser,
  type IdentityClient,
} from "../src/auth";
import { UserMenu } from "../src/UserMenu";

const NOW = 1_000_000;

function user(overrides: Partial<AuthUser> = {}): AuthUser {
  return { accessToken: "token-a", username: "alice", expiresAt: NOW + 60_000, ...overrides };
}

function fakeClient(overrides: Partial<IdentityClient> = {}): IdentityClient & {
  emit(user: AuthUser): void;
} {
  const listeners = new Set<(user: AuthUser) => void>();
  return {
    getUser: vi.fn(async () => null),
    signinRedirect: vi.fn(async () => {}),
    signinCallback: vi.fn(async () => ({ user: user(), returnTo: "/c/abc" })),
    signoutRedirect: vi.fn(async () => {}),
    onUserLoaded(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    emit(next) {
      for (const listener of listeners) listener(next);
    },
    ...overrides,
  };
}

describe("req-001 sign-in", () => {
  it("AC-1: sends a visitor with no session to the identity provider", async () => {
    const client = fakeClient();
    const session = await startAuth(client, { pathname: "/c/abc", search: "?perf=1" }, vi.fn(), () => NOW);
    expect(session).toBeNull();
    expect(client.signinRedirect).toHaveBeenCalledWith("/c/abc?perf=1");
  });

  it("AC-1: sends a visitor with an expired token to the identity provider", async () => {
    const client = fakeClient({ getUser: vi.fn(async () => user({ expiresAt: NOW - 1 })) });
    expect(await startAuth(client, { pathname: "/c/abc", search: "" }, vi.fn(), () => NOW)).toBeNull();
    expect(client.signinRedirect).toHaveBeenCalled();
  });

  it("AC-1: completes the callback and returns to the canvas", async () => {
    const client = fakeClient();
    const replace = vi.fn();
    const session = await startAuth(client, { pathname: CALLBACK_PATH, search: "?code=x&state=y" }, replace, () => NOW);
    expect(replace).toHaveBeenCalledWith("/c/abc");
    expect(session?.username).toBe("alice");
    expect(session?.getAccessToken()).toBe("token-a");
  });

  it("refuses a return path that leaves the site", () => {
    expect(safeReturnPath("//evil.example/x")).toBe("/");
    expect(safeReturnPath("https://evil.example/")).toBe("/");
    expect(safeReturnPath(42)).toBe("/");
    expect(safeReturnPath(`${CALLBACK_PATH}?code=1`)).toBe("/");
    expect(safeReturnPath("/c/abc")).toBe("/c/abc");
  });

  it("throws SignInError when the callback fails", async () => {
    const client = fakeClient({
      signinCallback: vi.fn(async () => {
        throw new Error("invalid_grant");
      }),
    });
    await expect(startAuth(client, { pathname: CALLBACK_PATH, search: "" }, vi.fn(), () => NOW)).rejects.toBeInstanceOf(
      SignInError,
    );
  });

  it("AC-3: hands out the renewed token after a silent renewal", async () => {
    const client = fakeClient({ getUser: vi.fn(async () => user()) });
    const session = await startAuth(client, { pathname: "/c/abc", search: "" }, vi.fn(), () => NOW);
    client.emit(user({ accessToken: "token-b" }));
    expect(session?.getAccessToken()).toBe("token-b");
  });

  it("AC-2: shows the username and signs out from the user menu", async () => {
    const client = fakeClient({ getUser: vi.fn(async () => user({ username: "a".repeat(80) })) });
    const session = await startAuth(client, { pathname: "/c/abc", search: "" }, vi.fn(), () => NOW);
    if (!session) throw new Error("expected a session");
    render(<UserMenu session={session} />);
    expect(screen.getByTestId("user-menu").textContent).toContain("a".repeat(64));
    expect(screen.getByTestId("user-menu").textContent).not.toContain("a".repeat(65));
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(client.signoutRedirect).toHaveBeenCalled();
  });
});
