import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TeamApiError, type NewPerson, type Person, type PersonPatch, type TeamApi } from "../src/teamApi";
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
const CAROL = person("carol", "member");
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
    remove: vi.fn(async (id: string, inheritor: string) => {
      calls.push(`remove ${id} ${inheritor}`);
      return { person: CAROL, boards: 3 };
    }),
    restore: vi.fn(async (id: string) => {
      calls.push(`restore ${id}`);
      return ERIN;
    }),
    sendSetupEmail: vi.fn(async (id: string) => {
      calls.push(`setup-email ${id}`);
      return true;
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

  it("AC-2: removal asks for an inheritor among the other enabled people", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("carol")).getByRole("button", { name: "Remove carol" }));
    const dialog = screen.getByRole("dialog", { name: "Remove carol" });
    expect(within(dialog).getByText(/loses access at once/)).toBeTruthy();
    const options = within(within(dialog).getByLabelText("Inheritor")).getAllByRole("option").map((o) => o.textContent);
    expect(options).toEqual(["Alice Test (alice)", "Bob Test (bob)", "Dave Test (dave)"]);
    fireEvent.change(within(dialog).getByLabelText("Inheritor"), { target: { value: "bob-id" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Remove" }));
    await waitFor(() => expect(api.calls).toContain("remove carol-id bob-id"));
    expect(await screen.findByText("Removed carol. Bob Test (bob) now owns their 3 boards.")).toBeTruthy();
  });

  it("AC-2: restores a removed person and resends the invitation", async () => {
    const api = fakeApi(ALICE);
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("erin")).getByRole("button", { name: "Restore erin" }));
    await waitFor(() => expect(api.calls).toContain("restore erin-id"));
    fireEvent.click(within(await rowOf("dave")).getByRole("button", { name: "Resend invitation to dave" }));
    await waitFor(() => expect(api.calls).toContain("setup-email dave-id"));
    expect(within(await rowOf("carol")).queryByRole("button", { name: /Resend/ })).toBeNull();
  });

  it("AC-3: an Admin gets no action on an Owner or an Admin, and grants Member only", async () => {
    render(<TeamPage api={fakeApi(BOB)} />);
    expect(within(await rowOf("alice")).queryByRole("button")).toBeNull();
    expect(within(await rowOf("bob")).queryByRole("button")).toBeNull();
    expect(within(await rowOf("carol")).getByRole("button", { name: "Edit carol" })).toBeTruthy();
    const form = screen.getByRole("form", { name: "Add a person" });
    const roles = within(within(form).getByLabelText("Team role")).getAllByRole("option").map((o) => o.textContent);
    expect(roles).toEqual(["Member"]);
  });

  it("AC-3: an Owner gets no Remove on their own row", async () => {
    render(<TeamPage api={fakeApi(ALICE)} />);
    const own = await rowOf("alice");
    expect(within(own).getByRole("button", { name: "Edit alice" })).toBeTruthy();
    expect(within(own).queryByRole("button", { name: "Remove alice" })).toBeNull();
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
      throw new TeamApiError(409, "last-owner");
    });
    render(<TeamPage api={api} />);
    fireEvent.click(within(await rowOf("alice")).getByRole("button", { name: "Edit alice" }));
    const dialog = screen.getByRole("dialog", { name: "Edit alice" });
    fireEvent.change(within(dialog).getByLabelText("Team role"), { target: { value: "member" } });
    fireEvent.click(within(dialog).getByRole("button", { name: "Save" }));
    expect((await within(dialog).findByRole("alert")).textContent).toBe("The team needs at least one enabled Owner.");
    expect(screen.getByRole("dialog", { name: "Edit alice" })).toBeTruthy();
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

describe("0000157 REQ-001 team page wording", () => {
  it("AC-1: no text that people see names the sign-in software", async () => {
    // Code comments may name it, but no string in the page may.
    const { readFileSync } = await import("node:fs");
    const { join } = await import("node:path");
    const source = readFileSync(join(__dirname, "../src/TeamPage.tsx"), "utf8");
    const code = source.replace(/\/\*[\s\S]*?\*\//g, "").replace(/^\s*\/\/.*$/gm, "");
    const strings = code.match(/"[^"\n]*"|`[^`]*`|>[^<>{}\n]+</g) ?? [];
    expect(strings.filter((text) => /keycloak/i.test(text))).toEqual([]);
  });
});
