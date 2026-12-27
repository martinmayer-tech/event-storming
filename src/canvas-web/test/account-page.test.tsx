import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { StrictMode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountPage } from "../src/AccountPage";
import { actionStatusOf, startAuth, type AuthUser, type IdentityClient } from "../src/auth";
import { ConfirmEmailPage } from "../src/ConfirmEmailPage";
import {
  confirmEmailChange,
  createTeamApi,
  TeamApiError,
  type ConfirmOutcome,
  type PendingEmail,
  type Person,
  type SelfUpdate,
  type TeamApi,
} from "../src/teamApi";
import { UserMenu } from "../src/UserMenu";

afterEach(cleanup);

const SAM: Person = {
  id: "3f1c2b4a-5d6e-4f70-8a9b-0c1d2e3f4a5b",
  username: "sokafor",
  email: "sam@acme.example",
  emailVerified: true,
  firstName: "Sam",
  lastName: "Okafor",
  enabled: true,
  role: "owner",
};

const LATER = "2099-12-30T10:00:00.000Z";

function fakeApi(
  me: () => Promise<Person>,
  updateMe: (patch: unknown) => Promise<SelfUpdate> = async () => ({ person: SAM, pendingEmail: null, mailSent: false }),
): TeamApi {
  const unused = vi.fn(async () => {
    throw new Error("not used");
  });
  return {
    me: vi.fn(me),
    updateMe: vi.fn(updateMe),
    list: unused,
    create: unused,
    update: unused,
    remove: unused,
    sendSetupEmail: unused,
    requestSupport: unused,
    withdrawRequest: unused,
  };
}

function renderPage(api: TeamApi, extra: Partial<Parameters<typeof AccountPage>[0]> = {}) {
  const changePassword = vi.fn(async () => undefined);
  render(
    <AccountPage
      api={api}
      username="sokafor"
      profile={{ name: "Sam Okafor", email: "sam@acme.example" }}
      changePassword={changePassword}
      {...extra}
    />,
  );
  return { changePassword };
}

async function loaded(): Promise<void> {
  await screen.findByLabelText("First name");
}

describe("0000166 REQ-001 the account page shows the person", () => {
  it("AC-1: shows the name, email, username, and team role, and no way to set the role", async () => {
    renderPage(fakeApi(async () => SAM));
    expect(screen.getByRole("heading", { level: 1, name: "Your account" })).toBeTruthy();
    expect(screen.getByRole("status").textContent).toBe("Loading your account");
    await loaded();
    expect((screen.getByLabelText("First name") as HTMLInputElement).value).toBe("Sam");
    expect((screen.getByLabelText("Last name") as HTMLInputElement).value).toBe("Okafor");
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("sam@acme.example");
    const facts = within(screen.getByRole("form", { name: "Profile" }));
    expect(facts.getByText("Username").nextElementSibling?.textContent).toBe("sokafor");
    expect(facts.getByText("Team role").nextElementSibling?.textContent).toBe("Owner");
    expect(screen.queryByRole("combobox")).toBeNull();
    expect(screen.queryByLabelText(/role/i)).toBeNull();
    expect(screen.getByRole("link", { name: "Back to your canvases" }).getAttribute("href")).toBe("/");
  });

  it("AC-2: a person in no team sees the name, username, and email from the sign-in, read-only", async () => {
    renderPage(fakeApi(async () => Promise.reject(new TeamApiError(403, "not-in-team"))));
    expect(await screen.findByText(/You aren't in a team/)).toBeTruthy();
    const section = within(screen.getByRole("region", { name: "Profile" }));
    expect(section.getByText("Name").nextElementSibling?.textContent).toBe("Sam Okafor");
    expect(section.getByText("Username").nextElementSibling?.textContent).toBe("sokafor");
    expect(section.getByText("Email").nextElementSibling?.textContent).toBe("sam@acme.example");
    expect(section.queryByText("Team role")).toBeNull();
    expect(screen.queryByRole("textbox")).toBeNull();
    expect(screen.queryByRole("button", { name: "Save changes" })).toBeNull();
    expect(screen.getByRole("button", { name: "Change password" })).toBeTruthy();
  });

  it("AC-2: a server without the team API, or a failed load, falls back the same way", async () => {
    renderPage(fakeApi(async () => Promise.reject(new TeamApiError(503, "team-unavailable"))));
    expect(await screen.findByText(/You aren't in a team/)).toBeTruthy();
    cleanup();
    renderPage(fakeApi(async () => Promise.reject(new Error("offline"))), { profile: {} });
    expect(await screen.findByText(/could not load/)).toBeTruthy();
    expect(screen.getAllByText("Not set")).toHaveLength(2);
  });
});

describe("0000166 REQ-002 the person changes their name and email", () => {
  it("AC-1: saves only the changed name fields", async () => {
    const api = fakeApi(
      async () => SAM,
      async () => ({ person: { ...SAM, firstName: "Samuel" }, pendingEmail: null, mailSent: false }),
    );
    renderPage(api);
    await loaded();
    fireEvent.change(screen.getByLabelText("First name"), { target: { value: " Samuel " } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(api.updateMe).toHaveBeenCalledWith({ firstName: "Samuel" });
    expect(screen.getByText("Saved.")).toBeTruthy();
    expect((screen.getByLabelText("First name") as HTMLInputElement).value).toBe("Samuel");
  });

  it("AC-1: says nothing changed and sends nothing when the fields are as saved", async () => {
    const api = fakeApi(async () => SAM);
    renderPage(api);
    await loaded();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "SAM@acme.example " } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(api.updateMe).not.toHaveBeenCalled();
    expect(screen.getByText("Nothing changed.")).toBeTruthy();
  });

  it("AC-3: a new email shows that it waits for the link sent to it", async () => {
    const pending: PendingEmail = { newEmail: "sam.okafor@acme.example", appliesAt: "2026-01-01T00:00:00.000Z", needsConfirm: true };
    const api = fakeApi(async () => ({ ...SAM, role: "member" }), async () => ({ person: { ...SAM, role: "member" }, pendingEmail: pending, mailSent: true }));
    renderPage(api);
    await loaded();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "sam.okafor@acme.example" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(api.updateMe).toHaveBeenCalledWith({ email: "sam.okafor@acme.example" });
    const status = screen.getByRole("status");
    expect(status.textContent).toBe(
      "You asked to change your email to sam.okafor@acme.example. Open the link we sent there to confirm it. Until then, you sign in with your current email.",
    );
    // The field keeps the current address until the change applies.
    expect((screen.getByLabelText("Email") as HTMLInputElement).value).toBe("sam@acme.example");
    expect(screen.getByText("Saved. We sent a link to sam.okafor@acme.example.")).toBeTruthy();
  });

  it("AC-3: says so when the link did not go out", async () => {
    const pending: PendingEmail = { newEmail: "new@acme.example", appliesAt: "2026-01-01T00:00:00.000Z", needsConfirm: true };
    renderPage(fakeApi(async () => SAM, async () => ({ person: SAM, pendingEmail: pending, mailSent: false })));
    await loaded();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "new@acme.example" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(screen.getByRole("alert").textContent).toBe("The email to new@acme.example did not go out. Save the address again later.");
  });

  it("AC-4: an Owner's waiting change names the earliest date, before and after the confirmation", async () => {
    renderPage(fakeApi(async () => ({ ...SAM, pendingEmail: { newEmail: "o@acme.example", appliesAt: LATER, needsConfirm: true } })));
    await loaded();
    expect(screen.getByRole("status").textContent).toContain("As an Owner, the change applies on 30 December 2099");
    cleanup();
    renderPage(fakeApi(async () => ({ ...SAM, pendingEmail: { newEmail: "o@acme.example", appliesAt: LATER, needsConfirm: false } })));
    await loaded();
    expect(screen.getByRole("status").textContent).toMatch(/^Your email changes to o@acme.example on 30 December 2099/);
  });

  it("AC-5: checks the fields before it sends, and moves focus to the first error", async () => {
    const api = fakeApi(async () => SAM);
    renderPage(api);
    await loaded();
    fireEvent.change(screen.getByLabelText("First name"), { target: { value: "  " } });
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "not-an-email" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(api.updateMe).not.toHaveBeenCalled();
    const first = screen.getByLabelText("First name");
    expect(first.getAttribute("aria-invalid")).toBe("true");
    expect(document.getElementById(first.getAttribute("aria-describedby") ?? "")?.textContent).toBe("Enter a name.");
    expect(document.activeElement).toBe(first);
    expect(screen.getByLabelText("Email").getAttribute("aria-invalid")).toBe("true");
  });

  it("AC-5: shows the server's refusals by the field, or as an alert", async () => {
    let refusal = new TeamApiError(409, "person-exists");
    const api = fakeApi(async () => SAM, async () => Promise.reject(refusal));
    renderPage(api);
    await loaded();
    fireEvent.change(screen.getByLabelText("Email"), { target: { value: "taken@acme.example" } });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(screen.getByText("Another person already uses that email address.")).toBeTruthy();
    refusal = new TeamApiError(429, "rate-limited");
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Save changes" })));
    expect(screen.getByRole("alert").textContent).toBe("Too many changes at once. Wait a moment, then try again.");
  });
});

describe("0000166 REQ-003 change password", () => {
  it("AC-1: sends the person to the sign-in service, and shows a failure to leave", async () => {
    const { changePassword } = renderPage(fakeApi(async () => SAM));
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change password" })));
    expect(changePassword).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Opening the sign-in page" })).toHaveProperty("disabled", true);
    cleanup();
    renderPage(fakeApi(async () => SAM), { changePassword: async () => Promise.reject(new Error("offline")) });
    await act(async () => fireEvent.click(screen.getByRole("button", { name: "Change password" })));
    expect(screen.getByRole("alert").textContent).toBe("The sign-in page could not open. Try again.");
  });

  it("AC-2: shows the outcome when the person comes back", async () => {
    renderPage(fakeApi(async () => SAM), { passwordStatus: "success" });
    expect(screen.getByText("Your password changed.").getAttribute("role")).toBe("status");
    cleanup();
    renderPage(fakeApi(async () => SAM), { passwordStatus: "cancelled" });
    expect(screen.getByText("You kept your current password.")).toBeTruthy();
  });

  it("AC-2: reads the outcome from the callback, and runs the action through the identity client", async () => {
    expect(actionStatusOf("?code=a&kc_action_status=success")).toBe("success");
    expect(actionStatusOf("?kc_action_status=cancelled")).toBe("cancelled");
    expect(actionStatusOf("?kc_action_status=<b>")).toBeNull();
    expect(actionStatusOf("?code=a")).toBeNull();
    const user: AuthUser = { accessToken: "t", username: "sokafor", expiresAt: 2_000_000, name: "Sam Okafor", email: "sam@acme.example" };
    const client: IdentityClient = {
      getUser: vi.fn(async () => user),
      signinRedirect: vi.fn(async () => undefined),
      signinCallback: vi.fn(async () => ({ user, returnTo: "/" })),
      signoutRedirect: vi.fn(async () => undefined),
      renew: vi.fn(async () => user),
      onUserLoaded: () => () => undefined,
      actionRedirect: vi.fn(async () => undefined),
    };
    const session = await startAuth(client, { pathname: "/account", search: "" }, vi.fn(), () => 1_000_000);
    expect(session?.profile).toEqual({ name: "Sam Okafor", email: "sam@acme.example" });
    await session?.startAction?.("UPDATE_PASSWORD", "/account");
    expect(client.actionRedirect).toHaveBeenCalledWith("UPDATE_PASSWORD", "/account");
    // Only a same-site path comes back.
    await session?.startAction?.("UPDATE_PASSWORD", "https://evil.example/");
    expect(client.actionRedirect).toHaveBeenLastCalledWith("UPDATE_PASSWORD", "/");
  });
});

describe("0000166 REQ-004 the way in and the confirm page", () => {
  it("AC-1: the user menu links to Your account for every role", () => {
    render(<UserMenu session={{ username: "carol", getAccessToken: async () => "t", currentAccessToken: () => "t", signOut: async () => undefined }} />);
    expect(screen.getByRole("link", { name: "Your account" }).getAttribute("href")).toBe("/account");
  });

  it("AC-2: the confirm page posts the token once and says the address changed", async () => {
    const confirm = vi.fn(async (): Promise<ConfirmOutcome> => ({ status: "applied", email: "new@acme.example" }));
    render(
      <StrictMode>
        <ConfirmEmailPage token="tok-1" confirm={confirm} />
      </StrictMode>,
    );
    expect(screen.getByRole("status").textContent).toBe("Confirming your new email address.");
    expect((await screen.findByRole("alert")).textContent).toBe("Your email address is now new@acme.example.");
    expect(confirm).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("link", { name: "Go to your account" }).getAttribute("href")).toBe("/account");
  });

  it("AC-2: the confirm page words each other outcome", async () => {
    const cases: [ConfirmEmailPageCase, RegExp][] = [
      [async () => ({ status: "confirmed", appliesAt: LATER }), /^Your new address is confirmed. As an Owner, your email changes on 30 December 2099/],
      [async () => ({ status: "gone" }), /^This link has expired or was already used.$/],
      [async () => Promise.reject(new TeamApiError(409, "person-exists")), /^Another person now uses that address/],
      [async () => Promise.reject(new Error("offline")), /^Something went wrong/],
    ];
    for (const [confirm, text] of cases) {
      render(<ConfirmEmailPage token="tok" confirm={confirm} />);
      expect((await screen.findByRole("alert")).textContent).toMatch(text);
      cleanup();
    }
    const unused = vi.fn();
    render(<ConfirmEmailPage token={null} confirm={unused} />);
    expect(screen.getByRole("alert").textContent).toBe("This link has expired or was already used.");
    expect(unused).not.toHaveBeenCalled();
  });
});

type ConfirmEmailPageCase = (token: string) => Promise<ConfirmOutcome>;

describe("0000166 the account calls of the team client", () => {
  function jsonResponse(status: number, body: unknown): Response {
    return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
  }

  it("sends PATCH /me with only the given fields", async () => {
    const fetchMock = vi.fn(async () => jsonResponse(202, { person: SAM, pendingEmail: { newEmail: "n@x.example", appliesAt: LATER, needsConfirm: true }, mailSent: true }));
    const api = createTeamApi("http://127.0.0.1:1234", () => "token-a", fetchMock as unknown as typeof fetch);
    const result = await api.updateMe({ email: "n@x.example" });
    const [url, init] = fetchMock.mock.calls.at(-1) as unknown as [string, RequestInit];
    expect(url).toBe("http://127.0.0.1:1234/api/v1/team/me");
    expect(init.method).toBe("PATCH");
    expect(init.body).toBe(JSON.stringify({ email: "n@x.example" }));
    expect(new Headers(init.headers).get("Authorization")).toBe("Bearer token-a");
    expect(result.pendingEmail?.needsConfirm).toBe(true);
    const refused = vi.fn(async () => jsonResponse(403, { error: "not-allowed" }));
    const other = createTeamApi("http://127.0.0.1:1234", () => "token-a", refused as unknown as typeof fetch);
    await expect(other.updateMe({ firstName: "X" })).rejects.toMatchObject({ status: 403, code: "not-allowed" });
  });

  it("confirms a token with no sign-in, and reads 404 as gone", async () => {
    const ok = vi.fn(async () => jsonResponse(200, { status: "applied", email: "n@x.example" }));
    expect(await confirmEmailChange("http://h", "tok", ok as unknown as typeof fetch)).toEqual({ status: "applied", email: "n@x.example" });
    const [url, init] = ok.mock.calls.at(-1) as unknown as [string, RequestInit];
    expect(url).toBe("http://h/api/v1/team/email-change/confirm");
    expect(new Headers(init.headers).get("Authorization")).toBeNull();
    const gone = vi.fn(async () => jsonResponse(404, { error: "change-not-found" }));
    expect(await confirmEmailChange("http://h", "tok", gone as unknown as typeof fetch)).toEqual({ status: "gone" });
    const taken = vi.fn(async () => jsonResponse(409, { error: "person-exists" }));
    await expect(confirmEmailChange("http://h", "tok", taken as unknown as typeof fetch)).rejects.toMatchObject({ code: "person-exists" });
  });
});
