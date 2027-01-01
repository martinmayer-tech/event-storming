import type { Logger } from "./index";
import type { MailMessage, Mailer } from "./mailer";
import { isTeamManager, PersonExistsError, type Person, type SetupAction, type TeamDirectory, type TeamRole } from "./team";

/** What happened to the account behind an invited address (ADR-0232). */
export type DeliveryAccount = "existing" | "created" | "none" | "unknown";
/** Whether the invite email went out. `none` means no email was due. */
export type DeliveryMail = "sent" | "failed" | "off" | "none";
/** Why no account exists after the invite, or null. */
export type DeliveryReason = "inviter-cannot-create" | "team-off" | "team-unavailable" | "create-failed" | null;
/** The team state of a new account, as an Owner or Admin chooses it (ADR-0231). */
export type AccountChoice = "guest" | "member";

/** The answer about one invite delivery. */
export interface Delivery {
  account: DeliveryAccount;
  /** `guest` or `member` for a known account. Owners and Admins read as `member`. */
  team: AccountChoice | null;
  mail: DeliveryMail;
  reason: DeliveryReason;
}

/** Who invites: a person by their subject, or an agent token by its name. */
export type Inviter = { kind: "human"; subject: string } | { kind: "agent"; name: string };

export interface InviteDeliveryDeps {
  /** Null when the server has no team directory. It then can't create accounts. */
  directory: TeamDirectory | null;
  /** The sync server's own mail. Without it the board-link email is `off`. */
  mailer?: Mailer;
  /** The canvas web address that board links point at. */
  appUrl: string;
  /** The board name for the email. */
  boardName: (canvasId: string) => Promise<string>;
  log: Logger;
}

export interface InviteToDeliver {
  canvasId: string;
  email: string;
  role: "editor" | "viewer";
  inviter: Inviter;
  /** For a new account only. The caller checked that the inviter may choose it. */
  account?: AccountChoice;
}

/** The most tries for a free user name, the first one included. */
const USERNAME_TRIES = 9;
const MAX_USERNAME_LENGTH = 64;

/**
 * The user name of a new invited account, from the local part of the address (ADR-0232).
 * Characters outside `a-z`, `0-9`, `.`, `_`, and `-` become `-`. Try 2 and later add `-2` and so on.
 */
export function inviteUsername(email: string, attempt = 1): string {
  const local = (email.split("@")[0] ?? "").toLowerCase();
  const cleaned = local.replace(/[^a-z0-9._-]/g, "-").replace(/^[^a-z0-9]+/, "");
  const suffix = attempt > 1 ? `-${attempt}` : "";
  const base = (cleaned || "guest").slice(0, MAX_USERNAME_LENGTH - suffix.length);
  return `${base}${suffix}`;
}

/** The address of a board on the canvas web app. */
export function boardUrl(appUrl: string, canvasId: string): string {
  return `${appUrl.replace(/\/+$/, "")}/c/${encodeURIComponent(canvasId)}`;
}

/** Text fit for one header line: no control character, at most 120 characters. */
function oneLine(text: string): string {
  return Array.from(text.replace(/\p{Cc}+/gu, " ").trim()).slice(0, 120).join("");
}

function personName(person: Person): string {
  return `${person.firstName} ${person.lastName}`.trim() || person.username;
}

/** The board-link email that the sync server sends to an address (ADR-0232). */
export function boardLinkMessage(input: {
  to: string;
  boardName: string;
  url: string;
  inviterName: string | null;
  role: "editor" | "viewer";
  /** False when the server can't tell whether the address has an account. */
  accountKnown: boolean;
}): MailMessage {
  const board = oneLine(input.boardName) || "a board";
  const who = input.inviterName ? oneLine(input.inviterName) : "Someone";
  const as = input.role === "editor" ? "an Editor" : "a Viewer";
  return {
    to: input.to,
    subject: oneLine(`You are invited to the board "${board}" on EventStorming`),
    text: [
      "Hello,",
      "",
      `${who} invited you to the board "${board}" as ${as}.`,
      "",
      "Open the board:",
      input.url,
      "",
      "Sign in with this email address to open it.",
      ...(input.accountKnown
        ? []
        : ["If you have no account yet, ask the person who runs the server to add one for this address."]),
    ].join("\n"),
  };
}

/**
 * The account a new address gets from this inviter (ADR-0231): an Owner or Admin chooses, a Member
 * and an agent create a guest, and a guest or an unknown person creates none.
 */
export function newAccountFor(inviter: Inviter, role: TeamRole | null, choice?: AccountChoice): AccountChoice | null {
  if (inviter.kind === "agent") return "guest";
  if (role !== null && isTeamManager(role)) return choice ?? "guest";
  if (role === "member") return "guest";
  return null;
}

/**
 * Emails the person behind an invite that the store already holds (ADR-0232). A verified account
 * gets the board link. An unverified one gets the set-password email again. A new address gets an
 * account if the inviter may create one. It never throws for a directory or mail failure.
 */
export async function deliverInvite(deps: InviteDeliveryDeps, invite: InviteToDeliver): Promise<Delivery> {
  const delivery = await deliver(deps, invite);
  deps.log({
    event: "invite-delivered",
    canvasId: invite.canvasId,
    inviter: invite.inviter.kind,
    account: delivery.account,
    team: delivery.team,
    mail: delivery.mail,
    reason: delivery.reason,
  });
  return delivery;
}

async function deliver(deps: InviteDeliveryDeps, invite: InviteToDeliver): Promise<Delivery> {
  const { directory } = deps;
  const url = boardUrl(deps.appUrl, invite.canvasId);

  async function sendLink(inviterName: string | null, accountKnown: boolean): Promise<DeliveryMail> {
    if (!deps.mailer) return "off";
    const message = boardLinkMessage({
      to: invite.email,
      boardName: await deps.boardName(invite.canvasId),
      url,
      inviterName,
      role: invite.role,
      accountKnown,
    });
    return (await deps.mailer.send(message)) ? "sent" : "failed";
  }

  if (!directory) {
    const name = invite.inviter.kind === "agent" ? invite.inviter.name : null;
    return { account: "unknown", team: null, mail: await sendLink(name, false), reason: "team-off" };
  }

  let person: Person | null;
  let role: TeamRole | null;
  let inviterName: string | null;
  try {
    person = await directory.findByEmail(invite.email);
    const found = invite.inviter.kind === "human" ? await directory.get(invite.inviter.subject) : null;
    role = found?.role ?? null;
    inviterName = invite.inviter.kind === "agent" ? invite.inviter.name : found ? personName(found) : null;
  } catch {
    deps.log({ event: "invite-directory-error", canvasId: invite.canvasId });
    return { account: "unknown", team: null, mail: "none", reason: "team-unavailable" };
  }

  if (person) {
    const team: AccountChoice = person.role === "guest" ? "guest" : "member";
    // A removed person gets no email. An Owner or Admin sees them on the Team page.
    if (!person.enabled) return { account: "existing", team, mail: "none", reason: null };
    if (person.emailVerified) return { account: "existing", team, mail: await sendLink(inviterName, true), reason: null };
    // A person who never gave a name finishes on the set-up page of the app (ADR-0233).
    if (!person.firstName) await markSetup(directory, person.id, deps.log);
    const sent = await safeSetup(directory, person.id, SETUP_ACTIONS, url);
    return { account: "existing", team, mail: sent ? "sent" : "failed", reason: null };
  }

  const kind = newAccountFor(invite.inviter, role, invite.account);
  if (!kind) return { account: "none", team: null, mail: "none", reason: "inviter-cannot-create" };

  const id = await createAccount(directory, invite.email, kind);
  if (!id) {
    deps.log({ event: "invite-account-failed", canvasId: invite.canvasId });
    return { account: "none", team: null, mail: "none", reason: "create-failed" };
  }
  await markSetup(directory, id, deps.log);
  const sent = await safeSetup(directory, id, SETUP_ACTIONS, url);
  return { account: "created", team: kind, mail: sent ? "sent" : "failed", reason: null };
}

/** Keycloak proves the address and sets the password. The app's set-up page asks the rest (ADR-0233). */
const SETUP_ACTIONS: SetupAction[] = ["VERIFY_EMAIL", "UPDATE_PASSWORD"];

/**
 * Gives the account the realm role `account-setup`. A live realm without the role refuses it. The
 * invite still goes out, and the person lands on the board with the derived name until `team-setup.sh` runs.
 */
async function markSetup(directory: TeamDirectory, id: string, log: (event: Record<string, unknown>) => void): Promise<void> {
  try {
    await directory.setSetupPending(id, true);
  } catch {
    log({ event: "account-setup-role-missing", target: id });
  }
}

async function safeSetup(directory: TeamDirectory, id: string, actions: SetupAction[], url: string): Promise<boolean> {
  try {
    return await directory.sendSetupEmail(id, actions, url);
  } catch {
    return false;
  }
}

/**
 * Creates the account with its team role, and returns its id or null. A guest whose role could
 * not be set is deleted again, so a failure never leaves a team Member behind (ADR-0231).
 */
async function createAccount(directory: TeamDirectory, email: string, kind: AccountChoice): Promise<string | null> {
  let id: string | null = null;
  for (let attempt = 1; attempt <= USERNAME_TRIES && id === null; attempt += 1) {
    try {
      id = await directory.create({ username: inviteUsername(email, attempt), email, firstName: "", lastName: "" });
    } catch (error) {
      if (!(error instanceof PersonExistsError)) return null;
      // The address itself may have arrived meanwhile. Then the invite waits for that person.
      try {
        if (await directory.findByEmail(email)) return null;
      } catch {
        return null;
      }
    }
  }
  if (id === null) return null;
  if (kind === "member") return id;
  try {
    await directory.setRole(id, "guest");
    return id;
  } catch {
    try {
      await directory.delete(id);
    } catch {
      // The delete failed too. The log names the failure, and an Owner removes the account.
    }
    return null;
  }
}
