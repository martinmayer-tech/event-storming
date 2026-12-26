import type { AccessStore } from "./access";
import type { AgentTokenStore } from "./agentTokens";
import { ApiError } from "./api";
import type { Logger } from "./index";
import type { Mailer } from "./mailer";
import type { SupportRequest, SupportRequestStore } from "./supportRequests";
import { carryOutRemoval, mayInherit, personLabel, type Person, type TeamDirectory } from "./team";

/** Signals a request that support can't decide as asked. The code says why. Nothing changed. */
export class SupportError extends Error {
  constructor(readonly code: string) {
    super(code);
    this.name = "SupportError";
  }
}

export interface SupportDeps {
  store: SupportRequestStore;
  directory: TeamDirectory;
  accessStore: AccessStore;
  agentTokens: AgentTokenStore;
  mailer?: Mailer;
  log: Logger;
}

/** The actor that support decisions name in the log. */
const SUPPORT_ACTOR = "support";

/** The email that tells the person who asked how support decided (0000160). */
export function decisionMail(request: SupportRequest, target: Person | null): { subject: string; text: string } {
  const about = target ? personLabel(target) : request.target;
  const what = request.kind === "remove-owner" ? `remove ${about}` : `change the role of ${about} to ${request.role}`;
  const outcome = request.status === "approved" ? "approved" : "declined";
  const done =
    request.status === "approved"
      ? request.kind === "remove-owner"
        ? "The person is no longer in the team."
        : `The person is now ${request.role === "admin" ? "an Admin" : "a Member"}.`
      : "Nothing changed.";
  const lines = [
    `Support ${outcome} your request to ${what}.`,
    done,
    ...(request.note ? ["", "Note from support:", request.note] : []),
    "",
    `Request: ${request.id}`,
  ];
  return { subject: `Support ${outcome} your request`, text: lines.join("\n") };
}

async function pending(store: SupportRequestStore, id: string): Promise<SupportRequest> {
  const request = await store.get(id);
  if (!request) throw new SupportError("request-not-found");
  if (request.status !== "pending") throw new SupportError("request-decided");
  return request;
}

/** Carries out the change a request asks for, through the same steps as the team API. */
async function carryOut(deps: SupportDeps, request: SupportRequest): Promise<Person> {
  const { directory } = deps;
  const target = await directory.get(request.target);
  if (!target?.enabled) throw new SupportError("person-not-found");
  if (target.role !== "owner") throw new SupportError("not-an-owner");
  // The team keeps at least one other Owner.
  const owners = (await directory.list()).filter((p) => p.enabled && p.role === "owner" && p.id !== target.id);
  if (owners.length === 0) throw new SupportError("last-owner");

  if (request.kind === "change-owner-role") {
    if (!request.role) throw new SupportError("invalid-role");
    await directory.setRole(target.id, request.role);
    deps.log({ event: "person-updated", actor: SUPPORT_ACTOR, target: target.id, roleChanged: true, emailChanged: false });
    return target;
  }
  const inheritor = request.inheritor === null ? null : await directory.get(request.inheritor);
  if (request.inheritor !== null && !mayInherit(inheritor, target)) throw new SupportError("invalid-inheritor");
  try {
    await carryOutRemoval(
      { directory, accessStore: deps.accessStore, agentTokens: deps.agentTokens, log: deps.log },
      SUPPORT_ACTOR,
      target,
      inheritor,
    );
  } catch (error) {
    if (error instanceof ApiError) throw new SupportError(error.code);
    throw error;
  }
  return target;
}

/**
 * Approves or declines a pending request and emails the person who asked (0000160). Approval
 * carries out the change first, so a change that fails leaves the request pending.
 */
export async function decideSupportRequest(
  deps: SupportDeps,
  id: string,
  decision: "approve" | "decline",
  note: string | null,
): Promise<{ request: SupportRequest; mailSent: boolean }> {
  const request = await pending(deps.store, id);
  const target =
    decision === "approve" ? await carryOut(deps, request) : await deps.directory.get(request.target);
  const decided = await deps.store.decide(id, decision === "approve" ? "approved" : "declined", note);
  if (decided === "not-found") throw new SupportError("request-not-found");
  if (decided === "decided") throw new SupportError("request-decided");
  const requester = await deps.directory.get(decided.requester);
  const mail = decisionMail(decided, target);
  const mailSent = requester?.email && deps.mailer ? await deps.mailer.send({ to: requester.email, ...mail }) : false;
  deps.log({ event: "support-request-decided", request: id, status: decided.status, mailSent });
  return { request: decided, mailSent };
}
