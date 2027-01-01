import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SetupPage } from "../src/SetupPage";
import { TeamApiError, type SetupApi, type SetupForm, tokenHasSetupRole } from "../src/teamApi";

afterEach(cleanup);

const HELD = new Set(["olive", "bob"]);

function fakeApi(overrides: Partial<SetupApi> = {}): SetupApi & { finished: SetupForm[] } {
  const finished: SetupForm[] = [];
  return {
    finished,
    getSetup: async () => ({ email: "alice@b.example", username: "alice-2", firstName: "", lastName: "" }),
    checkUsername: async (name) => (HELD.has(name) ? { available: false, reason: "taken" } : { available: true, reason: null }),
    finishSetup: async (form) => {
      finished.push(form);
      return { emailChanged: form.email !== "alice@b.example", verificationSent: true };
    },
    ...overrides,
  };
}

async function renderPage(api: SetupApi, onDone = vi.fn(), signInAgain = vi.fn()) {
  render(<SetupPage api={api} onDone={onDone} signInAgain={signInAgain} />);
  await screen.findByDisplayValue("alice@b.example");
  return { onDone, signInAgain };
}

function type(label: string | RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

async function settle() {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(400);
  });
}

describe("0000229 the set-up page of an invited account", () => {
  beforeEach(() => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it("REQ-001 AC-1: the form shows the invited address and the current username with a tick", async () => {
    await renderPage(fakeApi());
    expect(screen.getByLabelText("Email")).toHaveProperty("value", "alice@b.example");
    expect(screen.getByLabelText("Username")).toHaveProperty("value", "alice-2");
    await settle();
    expect(screen.getByText("Available")).toBeTruthy();
    expect(screen.getByTestId("username-mark").textContent).toBe("✓");
  });

  it("REQ-002 AC-1: a cross with Taken, or with the rule, follows the name as the person types", async () => {
    await renderPage(fakeApi());
    type("Username", "olive");
    await settle();
    expect(screen.getByText("Taken. Choose another name.")).toBeTruthy();
    expect(screen.getByTestId("username-mark").textContent).toBe("✗");
    type("Username", "Al");
    expect(screen.getByText(/Use 3 to 64/)).toBeTruthy();
    expect(screen.getByTestId("username-mark").textContent).toBe("✗");
    type("Username", "alice");
    await settle();
    expect(screen.getByText("Available")).toBeTruthy();
  });

  it("REQ-002 AC-1: the status sits in a polite live region that the username field names", async () => {
    await renderPage(fakeApi());
    const input = screen.getByLabelText("Username");
    const status = document.getElementById(input.getAttribute("aria-describedby") ?? "");
    expect(status?.getAttribute("aria-live")).toBe("polite");
    // The mark itself is decoration. The words carry the meaning.
    expect(screen.getByTestId("username-mark").getAttribute("aria-hidden")).toBe("true");
  });

  it("REQ-002: Finish set-up stays disabled until the name is free and every field holds a value", async () => {
    await renderPage(fakeApi());
    const button = screen.getByRole("button", { name: "Finish set-up" });
    await settle();
    expect(button).toHaveProperty("disabled", true);
    type("First name", "Alice");
    type("Last name", "Bell");
    expect(button).toHaveProperty("disabled", false);
    type("Username", "olive");
    await settle();
    expect(button).toHaveProperty("disabled", true);
    type("Username", "x!");
    expect(button).toHaveProperty("disabled", true);
  });

  it("REQ-001 AC-3: a free name and the same address finish the set-up and open the board", async () => {
    const api = fakeApi();
    const { onDone } = await renderPage(api);
    type("First name", "Alice");
    type("Last name", "Bell");
    type("Username", "alice");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Finish set-up" }));
    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(api.finished).toEqual([{ email: "alice@b.example", username: "alice", firstName: "Alice", lastName: "Bell" }]);
  });

  it("REQ-002 AC-2: a name taken after the check shows the cross again and asks for another", async () => {
    const api = fakeApi({
      finishSetup: async () => {
        throw new TeamApiError(409, "username-taken");
      },
    });
    const { onDone } = await renderPage(api);
    type("First name", "Alice");
    type("Last name", "Bell");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Finish set-up" }));
    expect(await screen.findByText("Taken. Choose another name.")).toBeTruthy();
    expect(screen.getByTestId("username-mark").textContent).toBe("✗");
    expect(screen.getByRole("button", { name: "Finish set-up" })).toHaveProperty("disabled", true);
    expect(onDone).not.toHaveBeenCalled();
  });

  it("REQ-003 AC-2: an address another account holds says it is not available and nothing more", async () => {
    const api = fakeApi({
      finishSetup: async () => {
        throw new TeamApiError(409, "email-unavailable");
      },
    });
    await renderPage(api);
    type("Email", "olive@example.test");
    type("First name", "Alice");
    type("Last name", "Bell");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Finish set-up" }));
    expect(await screen.findByText("This address is not available.")).toBeTruthy();
  });

  it("REQ-003 AC-3: a new address says where the link went, that sign-in waits, and offers a new link", async () => {
    const api = fakeApi();
    const { onDone, signInAgain } = await renderPage(api);
    type("Email", "alice@home.example");
    type("First name", "Alice");
    type("Last name", "Bell");
    await settle();
    fireEvent.click(screen.getByRole("button", { name: "Finish set-up" }));
    expect(await screen.findByRole("heading", { name: "Check your inbox" })).toBeTruthy();
    expect(screen.getByText(/alice@home\.example/)).toBeTruthy();
    expect(screen.getByText(/can't sign in until/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "Sign in to get a new link" }));
    expect(signInAgain).toHaveBeenCalled();
    expect(onDone).not.toHaveBeenCalled();
  });

  it("REQ-001: the page reads the set-up role from the access token", () => {
    const token = (payload: unknown) => `x.${btoa(JSON.stringify(payload)).replace(/=+$/, "")}.y`;
    expect(tokenHasSetupRole(token({ realm_access: { roles: ["account-setup", "board-guest"] } }))).toBe(true);
    expect(tokenHasSetupRole(token({ realm_access: { roles: ["board-guest"] } }))).toBe(false);
    expect(tokenHasSetupRole("not-a-token")).toBe(false);
  });
});
