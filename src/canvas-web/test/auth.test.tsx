import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  CALLBACK_PATH,
  RENEWAL_MARGIN_MS,
  displayName,
  RenewalError,
  safeReturnPath,
  SignInError,
  startAuth,
  type AuthSession,
  type AuthUser,
  type IdentityClient,
} from "../src/auth";
import { UserMenu } from "../src/UserMenu";

afterEach(cleanup);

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
    renew: vi.fn(async () => user({ accessToken: "token-renewed", expiresAt: NOW + 300_000 })),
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
    expect(await session?.getAccessToken()).toBe("token-a");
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
    expect(await session?.getAccessToken()).toBe("token-b");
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

describe("req-001 token renewal before connect", () => {
  async function signedIn(
    client: IdentityClient,
    clock: { now: number },
    online: { value: boolean } = { value: true },
  ) {
    const session = await startAuth(
      client,
      { pathname: "/c/abc", search: "" },
      vi.fn(),
      () => clock.now,
      () => online.value,
    );
    if (!session) throw new Error("expected a session");
    return session;
  }

  it("AC-2: hands out the current token while it has 30 s or more left", async () => {
    const clock = { now: NOW };
    const client = fakeClient({ getUser: vi.fn(async () => user({ expiresAt: NOW + RENEWAL_MARGIN_MS })) });
    const session = await signedIn(client, clock);
    expect(await session.getAccessToken()).toBe("token-a");
    expect(client.renew).not.toHaveBeenCalled();
  });

  it("AC-2: renews a token with less than 30 s left through silent renewal before it returns one", async () => {
    const clock = { now: NOW };
    const client = fakeClient({ getUser: vi.fn(async () => user({ expiresAt: NOW + 60_000 })) });
    const session = await signedIn(client, clock);
    clock.now = NOW + 60_000 - RENEWAL_MARGIN_MS + 1;
    expect(await session.getAccessToken()).toBe("token-renewed");
    expect(client.renew).toHaveBeenCalledTimes(1);
    // The renewed token lasts, so the next call renews nothing.
    expect(await session.getAccessToken()).toBe("token-renewed");
    expect(client.renew).toHaveBeenCalledTimes(1);
  });

  it("AC-2: concurrent calls share one renewal", async () => {
    const clock = { now: NOW + 120_000 };
    const client = fakeClient({ getUser: vi.fn(async () => user({ expiresAt: NOW + 200_000 })) });
    const session = await signedIn(client, clock);
    clock.now = NOW + 200_000;
    const tokens = await Promise.all([session.getAccessToken(), session.getAccessToken()]);
    expect(tokens).toEqual(["token-renewed", "token-renewed"]);
    expect(client.renew).toHaveBeenCalledTimes(1);
  });

  it("AC-2: renews on demand when the server refused a token the clock still calls valid", async () => {
    const clock = { now: NOW };
    const client = fakeClient({ getUser: vi.fn(async () => user()) });
    const session = await signedIn(client, clock);
    expect(await session.getAccessToken({ forceRenewal: true })).toBe("token-renewed");
    expect(client.renew).toHaveBeenCalledTimes(1);
  });

  it("AC-2: a failed renewal while offline keeps the session and tries again on the next connect", async () => {
    const clock = { now: NOW };
    const online = { value: false };
    const renew = vi
      .fn<IdentityClient["renew"]>()
      .mockRejectedValueOnce(new Error("network"))
      .mockResolvedValueOnce(user({ accessToken: "token-renewed", expiresAt: NOW + 300_000 }));
    const client = fakeClient({ getUser: vi.fn(async () => user({ expiresAt: NOW + 10_000 })), renew });
    const session = await signedIn(client, clock, online);

    const failure = await session.getAccessToken().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(RenewalError);
    expect((failure as RenewalError).offline).toBe(true);
    expect(client.signoutRedirect).not.toHaveBeenCalled();
    expect(session.username).toBe("alice");

    online.value = true;
    expect(await session.getAccessToken()).toBe("token-renewed");
    expect(renew).toHaveBeenCalledTimes(2);
  });

  it("AC-2: a failed renewal while online reports a renewal failure that is not offline", async () => {
    const clock = { now: NOW };
    const client = fakeClient({
      getUser: vi.fn(async () => user({ expiresAt: NOW + 10_000 })),
      renew: vi.fn(async () => {
        throw new Error("login_required");
      }),
    });
    const session = await signedIn(client, clock);
    const failure = await session.getAccessToken().catch((error: unknown) => error);
    expect(failure).toBeInstanceOf(RenewalError);
    expect((failure as RenewalError).offline).toBe(false);
  });

  describe("0000057 REQ-002 ended session stop (ADR-0073)", () => {
    async function failureFor(error: unknown): Promise<RenewalError> {
      const client = fakeClient({
        getUser: vi.fn(async () => user({ expiresAt: NOW + 10_000 })),
        renew: vi.fn(async () => {
          throw error;
        }),
      });
      const session = await signedIn(client, { now: NOW });
      const failure = await session.getAccessToken().catch((caught: unknown) => caught);
      expect(failure).toBeInstanceOf(RenewalError);
      return failure as RenewalError;
    }

    /** The shape of an oidc-client-ts ErrorResponse: an Error with the OAuth code in `error`. */
    function oauthError(code: string): Error {
      return Object.assign(new Error(code), { error: code });
    }

    it.each(["invalid_grant", "login_required", "interaction_required", "consent_required"])(
      "AC-1: the provider code %s ends the session",
      async (code) => {
        const failure = await failureFor(oauthError(code));
        expect(failure.ended).toBe(true);
        expect(failure.offline).toBe(false);
      },
    );

    it("AC-2: a network error while online does not end the session", async () => {
      const failure = await failureFor(new TypeError("Failed to fetch"));
      expect(failure.ended).toBe(false);
      expect(failure.offline).toBe(false);
    });

    it("AC-2: an OAuth code that names a passing fault does not end the session", async () => {
      const failure = await failureFor(oauthError("temporarily_unavailable"));
      expect(failure.ended).toBe(false);
    });
  });

  it("keeps the last token for callers that cannot wait, such as the sharing API", async () => {
    const client = fakeClient({ getUser: vi.fn(async () => user()) });
    const session = await signedIn(client, { now: NOW });
    expect(session.currentAccessToken()).toBe("token-a");
    client.emit(user({ accessToken: "token-b" }));
    expect(session.currentAccessToken()).toBe("token-b");
  });
});

describe("0000046 REQ-001 sign-out failure (ADR-0062)", () => {
  /** A session whose sign-out waits until the test settles it. */
  function heldSession() {
    const runs: { resolve: () => void; reject: (error: Error) => void }[] = [];
    const session: AuthSession = {
      username: "alice",
      getAccessToken: async () => "token-a",
      currentAccessToken: () => "token-a",
      signOut: vi.fn(
        () =>
          new Promise<void>((resolve, reject) => {
            runs.push({ resolve, reject });
          }),
      ),
    };
    return { session, runs };
  }

  it("AC-1: a failed sign-out shows an alert and enables the button", async () => {
    const { session, runs } = heldSession();
    render(<UserMenu session={session} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await act(async () => runs[0]?.reject(new Error("identity provider down")));
    expect(screen.getByRole("alert").textContent).toBe("Sign-out did not finish. Try again.");
    expect((screen.getByRole("button", { name: "Sign out" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("AC-2: a running sign-out shows Signing out and takes no second press", () => {
    const { session } = heldSession();
    render(<UserMenu session={session} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    const button = screen.getByRole("button", { name: "Signing out" });
    expect((button as HTMLButtonElement).disabled).toBe(true);
    fireEvent.click(button);
    expect(session.signOut).toHaveBeenCalledTimes(1);
  });

  it("AC-2: a retry after a failure clears the alert and signs out again", async () => {
    const { session, runs } = heldSession();
    render(<UserMenu session={session} />);
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    await act(async () => runs[0]?.reject(new Error("identity provider down")));
    fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
    expect(screen.queryByRole("alert")).toBeNull();
    expect(session.signOut).toHaveBeenCalledTimes(2);
  });
});

describe("0000097 REQ-001 display name code points (ADR-0113)", () => {
  it("AC-1: cuts the name at 64 code points with no lone surrogate", () => {
    const emoji = "\u{1F600}";
    expect(displayName(emoji.repeat(40))).toBe(emoji.repeat(40));
    const cut = displayName(`a${emoji.repeat(70)}`);
    expect(cut).toBe(`a${emoji.repeat(63)}`);
    expect(cut).not.toMatch(/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/);
  });
});

describe("0000229 REQ-004: the session username follows a rename (ADR-0234)", () => {
  it("reads the username from the renewed token", async () => {
    const client = fakeClient({
      getUser: vi.fn(async () => user()),
      renew: vi.fn(async () => user({ username: "alice-b", accessToken: "token-renewed", expiresAt: NOW + 300_000 })),
    });
    const session = (await startAuth(client, { pathname: "/", search: "" }, () => {}, () => NOW)) as AuthSession;
    expect(session.username).toBe("alice");
    await session.getAccessToken({ forceRenewal: true });
    expect(session.username).toBe("alice-b");
  });
});
