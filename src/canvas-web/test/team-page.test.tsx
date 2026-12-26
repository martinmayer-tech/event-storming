import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  TeamApiError,
  type NewPerson,
  type Person,
  type PersonPatch,
  type SupportRequestInput,
  type TeamApi,
} from "../src/teamApi";
import { TeamPage } from "../src/TeamPage";

afterEach(cleanup);

function person(username: string, role: Person["role"], extra: Partial<Person> = {}): Person {
  const name = username[0]?.toUpperCase() + username.slice(1);
  return {
    id: `${username}-id`,
    username,
    email: `${username}@example.test`,
    emailVerified: true,
    firstName: name,
    lastName: "Test",
    enabled: true,
    role,
    ...extra,
  };
}

const ALICE = person("alice", "owner");
const BOB = person("bob", "admin");
const CAROL = person("carol", "member", { boards: 3 });
const DAVE = person("dave", "member", { emailVerified: false });
const ERIN = person("erin", "member", { enabled: false });
const PEOPLE = [ALICE, BOB, CAROL, DAVE, ERIN];

function fakeApi(me: Person, people: Person[] = PEOPLE): TeamApi & { calls: string[] } {
  const calls: string[] = [];
  return {
    calls,
    me: vi.fn(async () => me),
    list: vi.fn(async () => people),
    create: vi.fn(async (input: NewPerson) => {
      calls.push(`create ${JSON.stringify(input)}`);
      return { person: person(input.username, input.role), mailSent: true };
    }),
    update: vi.fn(async (id: string, patch: PersonPatch) => {
      calls.push(`update ${id} ${JSON.stringify(patch)}`);
      return { person: CAROL, mailSent: false };
    }),
    remove: vi.fn(async (id: string, inheritor: string | null) => {
      calls.push(`remove ${id} ${inheritor ?? "without inheritor"}`);
      return { boards: inheritor ? 3 : 0 };
    }),
    sendSetupEmail: vi.fn(async (id: string) => {
      calls.push(`setup-email ${id}`);
      return true;
    }),
    requestSupport: vi.fn(async (id: string, input: SupportRequestInput) => {
      calls.push(`support ${id} ${JSON.stringify(input)}`);
      const request = {
        id: "request-1",
        kind: input.kind,
        requester: me.id,
        target: id,
        role: input.role ?? null,
        inheritor: input.inheritor ?? null,
        reasons: input.reasons,
        status: "pending" as const,
        createdAt: "2026-12-26T10:00:00.000Z",
        decidedAt: null,
        note: null,
      };
      return { request, mailSent: true };
    }),
    withdrawRequest: vi.fn(async (requestId: string) => {
      calls.push(`withdraw ${requestId}`);
    }),
  };
}

async function rowOf(username: string): Promise<HTMLElement> {
  const table = await screen.findByRole("table", { name: "People" });
  const cell = within(table).getByText(username);
  const row = cell.closest("tr");
  if (!row) throw new Error(`no row for ${username}`);
  return row;
}

describe("0000155 REQ-001 team page", () => {
  it("AC-1: an Owner sees every person with role and state", async () => {
    render(<TeamPage api={fakeApi(ALICE)} />);
    expect(within(await rowOf("bob")).getByText("Admin")).toBeTruthy();
    expect(within(await rowOf("alice")).getByText("Owner")).toBeTruthy();
    expect(within(await rowOf("carol")).getByText("Active")).toBeTruthy();
    expect(within(await rowOf("dave")).getByText("Waiting for set-up")).toBeTruthy();
    expect(within(await rowOf("erin")).getByText("Removed")).toBeTruthy();
    expect(within(await rowOf("carol")).getByText("carol@example.test")).toBeTruthy();
  });

  it("AC-2: adds a person, reloads the list, and says the email went out", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    await rowOf("carol");
    const form = screen.getByRole("form", { name: "Add a person" });
    fireEvent.change(within(form).getByLabelText("User name"), { target: { value: "frank" } });
    fireEvent.change(within(form).getByLabelText("Email"), { target: { value: "frank@example.test" } });
    fireEvent.change(within(form).getByLabelText("First name"), { target: { value: "Frank" } });
    fireEvent.change(within(form).getByLabelText("Last name"), { target: { value: "New" } });
    fireEvent.change(within(form).getByLabelText("Team role"), { target: { value: "admin" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add person" }));
    await waitFor(() =>
      expect(api.calls).toContain(
        `create ${JSON.stringify({ username: "frank", email: "frank@example.test", firstName: "Frank", lastName: "New", role: "admin" })}`,
      ),
    );
    expect(await screen.findByText("Added frank. They'll get an email inviting them to set a password.")).toBeTruthy();
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("AC-2: says so when the invitation did not go out", async () => {
    const api = fakeApi(ALICE);
    api.create = vi.fn(async (input: NewPerson) => ({ person: person(input.username, input.role), mailSent: false }));
    render(<TeamPage api={api} />);
    await rowOf("carol");
    const form = screen.getByRole("form", { name: "Add a person" });
    fireEvent.change(within(form).getByLabelText("User name"), { target: { value: "frank" } });
    fireEvent.change(within(form).getByLabelText("Email"), { target: { value: "frank@example.test" } });
    fireEvent.change(within(form).getByLabelText("First name"), { target: { value: "Frank" } });
    fireEvent.change(within(form).getByLabelText("Last name"), { target: { value: "New" } });
    fireEvent.click(within(form).getByRole("button", { name: "Add person" }));
    expect(
      await screen.findByText("Added frank, but the invitation did not send. Check the mail settings, then resend it."),
    ).toBeTruthy();
  });

  it("AC-2: an edit sends only the changed fields", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("carol")).getByRole("button", { name: "Edit carol" }));
    const dialog = screen.getByRole("dialog", { name: "Edit carol" });
    fireEvent.change(within(dialog).getByLabelText("First name"), { target: { value: "Caro" } });
    fireEvent.change(within(dialog).getByLabelText("Team role"), { target: { value: "admin" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    await waitFor(() => expect(api.calls).toContain(`update carol-id ${JSON.stringify({ firstName: "Caro", role: "admin" })}`));
    await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });

  it("0000159 AC-2: removal offers only confirmed, enabled Owners and Admins as inheritors", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, person("una", "admin", { emailVerified: false })]);
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("carol")).getByRole("button", { name: "Remove carol" }));
    const dialog = screen.getByRole("dialog", { name: "Remove carol" });
    expect(within(dialog).getByText(/loses access at once/)).toBeTruthy();
    const options = within(within(dialog).getByLabelText("Inheritor")).getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Alice Test (alice)", "Bob Test (bob)"]);
    fireEvent.change(within(dialog).getByLabelText("Inheritor"), { target: { value: "bob-id" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(api.calls).toContain("remove carol-id bob-id"));
    expect(await screen.findByText("Removed carol. Bob Test (bob) now owns their 3 boards.")).toBeTruthy();
  });

  it("0000159 AC-3: a person with no boards is removed without an inheritor question", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("dave")).getByRole("button", { name: "Remove dave" }));
    const dialog = screen.getByRole("dialog", { name: "Remove dave" });
    expect(within(dialog).queryByLabelText("Inheritor")).toBeNull();
    expect(within(dialog).getByText(/owns no boards/)).toBeTruthy();
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(api.calls).toContain("remove dave-id without inheritor"));
    expect(await screen.findByText("Removed dave.")).toBeTruthy();
  });

  it("0000159 AC-4: a removed person has no Restore, and a waiting person gets the invitation again", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    expect(within(await rowOf("erin")).queryByRole("button")).toBeNull();
    fireEvent.click(within(await rowOf("dave")).getByRole("button", { name: "Resend invitation to dave" }));
    await waitFor(() => expect(api.calls).toContain("setup-email dave-id"));
    expect(within(await rowOf("carol")).queryByRole("button", { name: /Resend/ })).toBeNull();
  });

  it("AC-3: an Admin gets no action on an Owner or an Admin, and grants Member only", async () => {
    render(<TeamPage api={fakeApi(BOB)} />);
    expect(within(await rowOf("alice")).queryByRole("button")).toBeNull();
    expect(within(await rowOf("bob")).queryByRole("button", { name: "Remove bob" })).toBeNull();
    expect(within(await rowOf("carol")).getByRole("button", { name: "Edit carol" })).toBeTruthy();
    const form = screen.getByRole("form", { name: "Add a person" });
    const roles = within(within(form).getByLabelText("Team role")).getAllByRole("option").map((o) => o.textContent);
    expect(roles).toEqual(["Member"]);
  });

  it("AC-3: an Owner gets no Remove on their own row, and no role choice for themselves", async () => {
    render(<TeamPage api={fakeApi(ALICE)} />);
    const own = await rowOf("alice");
    expect(within(own).queryByRole("button", { name: "Remove alice" })).toBeNull();
    fireEvent.click(within(own).getByRole("button", { name: "Edit alice" }));
    const dialog = screen.getByRole("dialog", { name: "Edit alice" });
    expect(within(dialog).getByLabelText("First name")).toBeTruthy();
    expect(within(dialog).queryByLabelText("Team role")).toBeNull();
  });

  it("0000159 AC-1: an Owner gets no Remove on another Owner", async () => {
    render(<TeamPage api={fakeApi(ALICE, [...PEOPLE, person("otto", "owner")])} />);
    expect(within(await rowOf("otto")).queryByRole("button", { name: "Remove otto" })).toBeNull();
    expect(within(await rowOf("bob")).getByRole("button", { name: "Remove bob" })).toBeTruthy();
  });

  it("0000159 AC-1: an Admin edits their own name, but not their role", async () => {
    render(<TeamPage api={fakeApi(BOB)} />);
    fireEvent.click(within(await rowOf("bob")).getByRole("button", { name: "Edit bob" }));
    const dialog = screen.getByRole("dialog", { name: "Edit bob" });
    expect(within(dialog).queryByLabelText("Team role")).toBeNull();
  });

  it("AC-4: a Member reads that only Owners and Admins manage the team", async () => {
    const api = fakeApi(CAROL);
    render(<TeamPage api={api} />);
    expect(await screen.findByText("Only Owners and Admins manage the team.")).toBeTruthy();
    expect(screen.queryByRole("table")).toBeNull();
    expect(api.list).not.toHaveBeenCalled();
  });

  it("shows a refusal in plain words and keeps the dialog open", async () => {
    const api = fakeApi(ALICE);
    api.update = vi.fn(async () => {
      throw new TeamApiError(403, "not-allowed");
    });
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("carol")).getByRole("button", { name: "Edit carol" }));
    const dialog = screen.getByRole("dialog", { name: "Edit carol" });
    fireEvent.change(within(dialog).getByLabelText("Team role"), { target: { value: "admin" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Your team role doesn't allow that change.");
    expect(screen.getByRole("dialog", { name: "Edit carol" })).toBeTruthy();
  });

  it("Escape closes a dialog and sends nothing", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("carol")).getByRole("button", { name: "Remove carol" }));
    fireEvent.keyDown(screen.getByRole("dialog", { name: "Remove carol" }), { key: "Escape" });
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.calls).toEqual([]);
  });
});

describe("0000161 owner email change on the team page", () => {
  const OTTO = person("otto", "owner");
  const APPLIES_AT = "2026-12-29T10:00:00.000Z";

  function pendingApi(mailSent: boolean) {
    const api = fakeApi(ALICE, [...PEOPLE, OTTO]);
    api.update = vi.fn(async (id: string, patch: PersonPatch) => {
      api.calls.push(`update ${id} ${JSON.stringify(patch)}`);
      return { person: OTTO, mailSent, pendingEmail: { newEmail: "otto@new.test", appliesAt: APPLIES_AT } };
    });
    return api;
  }

  async function changeOttoEmail(): Promise<void> {
    fireEvent.click(within(await rowOf("otto")).getByRole("button", { name: "Edit otto" }));
    const dialog = screen.getByRole("dialog", { name: "Edit otto" });
    fireEvent.change(within(dialog).getByLabelText("Email"), { target: { value: "otto@new.test" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
  }

  it("an Owner edits the name and email of another Owner, with no role control", async () => {
    render(<TeamPage api={fakeApi(ALICE, [...PEOPLE, OTTO])} />);
    fireEvent.click(within(await rowOf("otto")).getByRole("button", { name: "Edit otto" }));
    const dialog = screen.getByRole("dialog", { name: "Edit otto" });
    expect(within(dialog).getByLabelText("First name")).toBeTruthy();
    expect(within(dialog).getByLabelText("Last name")).toBeTruthy();
    expect(within(dialog).getByLabelText("Email")).toBeTruthy();
    expect(within(dialog).queryByLabelText("Team role")).toBeNull();
  });

  it("an Admin gets no Edit on an Owner row", async () => {
    render(<TeamPage api={fakeApi(BOB, [...PEOPLE, OTTO])} />);
    expect(within(await rowOf("otto")).queryByRole("button", { name: "Edit otto" })).toBeNull();
    expect(within(await rowOf("alice")).queryByRole("button", { name: "Edit alice" })).toBeNull();
  });

  it("a row with a pending email change says when it applies", async () => {
    const pending = { ...OTTO, pendingEmail: { newEmail: "otto@new.test", appliesAt: APPLIES_AT } };
    render(<TeamPage api={fakeApi(ALICE, [...PEOPLE, pending])} />);
    expect(
      within(await rowOf("otto")).getByText("Email changes to otto@new.test on 29 December 2026 unless blocked"),
    ).toBeTruthy();
    expect(within(await rowOf("carol")).queryByText(/unless blocked/)).toBeNull();
  });

  it("an Owner row on another Owner offers Edit and the ask buttons together", async () => {
    render(<TeamPage api={fakeApi(ALICE, [...PEOPLE, OTTO])} />);
    const otto = await rowOf("otto");
    expect(within(otto).getByRole("button", { name: "Edit otto" })).toBeTruthy();
    expect(within(otto).getByRole("button", { name: "Ask support to remove otto" })).toBeTruthy();
    expect(within(otto).getByRole("button", { name: "Ask support to change the role of otto" })).toBeTruthy();
    expect(within(otto).queryByRole("button", { name: "Remove otto" })).toBeNull();
  });

  it("a row shows a waiting support request and a pending email change together", async () => {
    const both = {
      ...OTTO,
      pendingRequest: { id: "request-1", kind: "remove-owner" as const },
      pendingEmail: { newEmail: "otto@new.test", appliesAt: APPLIES_AT },
    };
    render(<TeamPage api={fakeApi(ALICE, [...PEOPLE, both])} />);
    const otto = await rowOf("otto");
    expect(within(otto).getByText("Waiting for support")).toBeTruthy();
    expect(within(otto).getByText("Email changes to otto@new.test on 29 December 2026 unless blocked")).toBeTruthy();
  });

  it("after a 202 save, says the old address got a message, and reloads the list", async () => {
    const api = pendingApi(true);
    render(<TeamPage api={api} />);
    await changeOttoEmail();
    await waitFor(() => expect(api.calls).toContain(`update otto-id ${JSON.stringify({ email: "otto@new.test" })}`));
    expect(
      await screen.findByText(
        "We sent a message to otto@example.test. The email changes to otto@new.test on 29 December 2026 unless someone blocks it.",
      ),
    ).toBeTruthy();
    await waitFor(() => expect(api.list).toHaveBeenCalledTimes(2));
  });

  it("after a 202 save, says so when the message to the old address did not go out", async () => {
    render(<TeamPage api={pendingApi(false)} />);
    await changeOttoEmail();
    expect(
      await screen.findByText(
        "The message to otto@example.test did not go out. The email changes to otto@new.test on 29 December 2026 unless someone blocks it.",
      ),
    ).toBeTruthy();
  });
});

describe("0000157 REQ-001 team page wording", () => {
  it("AC-1: no text that people see names the sign-in software", async () => {
    // Code comments may name it, but no string in the page may.
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    for (const file of ["../src/TeamPage.tsx", "../src/BlockEmailChangePage.tsx"]) {
      const source = readFileSync(join(__dirname, file), "utf8");
      const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
      const strings = code.match(/"[^"\n]*"|`[^`]*`|>[^<>{}\n]+</g) ?? [];
      expect(strings.filter((text) => /keycloak/i.test(text))).toEqual([]);
    }
  });
});

describe("0000160 support requests on the team page", () => {
  const OTTO = person("otto", "owner");
  const REASONS = "Otto left the company in November.";

  async function openAsk(api: TeamApi, button: string): Promise<HTMLElement> {
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("otto")).getByRole("button", { name: button }));
    return screen.getByRole("dialog", { name: button });
  }

  it("an Owner sees the ask buttons on another Owner's row only", async () => {
    render(<TeamPage api={fakeApi(ALICE, [...PEOPLE, OTTO])} />);
    const otto = await rowOf("otto");
    expect(within(otto).getByRole("button", { name: "Ask support to remove otto" }).textContent).toBe("Ask support to remove");
    expect(within(otto).getByRole("button", { name: "Ask support to change the role of otto" }).textContent).toBe(
      "Ask support to change role",
    );
    expect(within(await rowOf("alice")).queryByRole("button", { name: /Ask support/ })).toBeNull();
    expect(within(await rowOf("bob")).queryByRole("button", { name: /Ask support/ })).toBeNull();
    expect(within(await rowOf("carol")).queryByRole("button", { name: /Ask support/ })).toBeNull();
  });

  it("an Admin sees no ask buttons on an Owner's row", async () => {
    render(<TeamPage api={fakeApi(BOB, [...PEOPLE, OTTO])} />);
    expect(within(await rowOf("otto")).queryByRole("button")).toBeNull();
  });

  it("a role change sends the reasons and the new role, then reloads the list", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, OTTO]);
    const dialog = await openAsk(api, "Ask support to change the role of otto");
    expect(within(dialog).queryByLabelText("Inheritor")).toBeNull();
    const roles = within(within(dialog).getByLabelText("New team role")).getAllByRole("option").map((o) => o.textContent);
    expect(roles).toEqual(["Admin", "Member"]);
    fireEvent.change(within(dialog).getByLabelText("New team role"), { target: { value: "member" } });
    fireEvent.change(within(dialog).getByLabelText("Reasons"), { target: { value: `  ${REASONS}  ` } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to support" }));
    await waitFor(() =>
      expect(api.calls).toContain(
        `support otto-id ${JSON.stringify({ kind: "change-owner-role", reasons: REASONS, role: "member" })}`,
      ),
    );
    expect(await screen.findByText("Sent your request about otto to support. Support will reply by email.")).toBeTruthy();
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("a removal of an Owner with no boards sends no inheritor", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, OTTO]);
    const dialog = await openAsk(api, "Ask support to remove otto");
    expect(within(dialog).queryByLabelText("Inheritor")).toBeNull();
    expect(within(dialog).queryByLabelText("New team role")).toBeNull();
    fireEvent.change(within(dialog).getByLabelText("Reasons"), { target: { value: REASONS } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to support" }));
    await waitFor(() =>
      expect(api.calls).toContain(`support otto-id ${JSON.stringify({ kind: "remove-owner", reasons: REASONS })}`),
    );
  });

  it("a removal of an Owner who owns boards asks for an inheritor among confirmed Owners and Admins", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, { ...OTTO, boards: 2 }, person("una", "admin", { emailVerified: false })]);
    const dialog = await openAsk(api, "Ask support to remove otto");
    const options = within(within(dialog).getByLabelText("Inheritor")).getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Alice Test (alice)", "Bob Test (bob)"]);
    fireEvent.change(within(dialog).getByLabelText("Inheritor"), { target: { value: "bob-id" } });
    fireEvent.change(within(dialog).getByLabelText("Reasons"), { target: { value: REASONS } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to support" }));
    await waitFor(() =>
      expect(api.calls).toContain(
        `support otto-id ${JSON.stringify({ kind: "remove-owner", reasons: REASONS, inheritor: "bob-id" })}`,
      ),
    );
  });

  it("reasons that are too short show the rule and send nothing", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, OTTO]);
    const dialog = await openAsk(api, "Ask support to remove otto");
    expect(within(dialog).getByText(/Write 10 to 2000 characters/)).toBeTruthy();
    fireEvent.change(within(dialog).getByLabelText("Reasons"), { target: { value: "   short   " } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to support" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("Give reasons of 10 to 2000 characters.");
    expect(api.calls).toEqual([]);
  });

  it("says so when the email to support did not send", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, OTTO]);
    const sent = api.requestSupport;
    api.requestSupport = vi.fn(async (id: string, input: SupportRequestInput) => ({ ...(await sent(id, input)), mailSent: false }));
    const dialog = await openAsk(api, "Ask support to remove otto");
    fireEvent.change(within(dialog).getByLabelText("Reasons"), { target: { value: REASONS } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to support" }));
    expect(
      await screen.findByText(
        "Saved your request about otto, but the email to support did not send. Withdraw it and ask again later.",
      ),
    ).toBeTruthy();
  });

  it("shows a refusal code as a plain message and keeps the dialog open", async () => {
    const api = fakeApi(ALICE, [...PEOPLE, OTTO]);
    api.requestSupport = vi.fn(async () => {
      throw new TeamApiError(409, "request-pending");
    });
    const dialog = await openAsk(api, "Ask support to remove otto");
    fireEvent.change(within(dialog).getByLabelText("Reasons"), { target: { value: REASONS } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Send to support" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe(
      "A request about that person already waits for support.",
    );
    expect(screen.getByRole("dialog", { name: "Ask support to remove otto" })).toBeTruthy();
  });

  it("a waiting request shows its state, hides the ask buttons, and an Owner can withdraw it", async () => {
    const waiting = { ...OTTO, pendingRequest: { id: "request-7", kind: "remove-owner" as const } };
    const api = fakeApi(ALICE, [...PEOPLE, waiting]);
    render(<TeamPage api={api} />);
    const otto = await rowOf("otto");
    expect(within(otto).getByText("Waiting for support")).toBeTruthy();
    expect(within(otto).queryByRole("button", { name: /Ask support/ })).toBeNull();
    fireEvent.click(within(otto).getByRole("button", { name: "Withdraw the request about otto" }));
    await waitFor(() => expect(api.calls).toContain("withdraw request-7"));
    expect(await screen.findByText("Withdrew the request about otto.")).toBeTruthy();
    expect(api.list).toHaveBeenCalledTimes(2);
  });

  it("an Admin sees the waiting state but no withdraw button", async () => {
    const waiting = { ...OTTO, pendingRequest: { id: "request-7", kind: "change-owner-role" as const } };
    render(<TeamPage api={fakeApi(BOB, [...PEOPLE, waiting])} />);
    const otto = await rowOf("otto");
    expect(within(otto).getByText("Waiting for support")).toBeTruthy();
    expect(within(otto).queryByRole("button")).toBeNull();
  });

  it("shows the refusal when someone other than the requester withdraws", async () => {
    const waiting = { ...OTTO, pendingRequest: { id: "request-7", kind: "remove-owner" as const } };
    const api = fakeApi(ALICE, [...PEOPLE, waiting]);
    api.withdrawRequest = vi.fn(async () => {
      throw new TeamApiError(403, "not-allowed");
    });
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("otto")).getByRole("button", { name: "Withdraw the request about otto" }));
    expect((await screen.findByRole("alert")).textContent).toBe("Only the Owner who asked can withdraw the request.");
  });
});
