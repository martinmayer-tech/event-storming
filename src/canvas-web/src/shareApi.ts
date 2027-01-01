import type { BearerSource } from "./auth";
import type { ExpiryChoiceId } from "./tokenExpiry";
import type { ServerTokenStatus } from "./TokenRenewal";

/** Client for the sharing API (ADR-0015, src/sync-server/docs/openapi.yaml). */
export type MemberRole = "owner" | "editor" | "viewer";
export type InviteRole = "editor" | "viewer";
/** The team state of a new account, which a team Owner or Admin chooses (ADR-0231). */
export type AccountChoice = "guest" | "member";

/** What the server did about an invite after it stored it (ADR-0232). */
export interface InviteDelivery {
  account: "existing" | "created" | "none" | "unknown";
  team: AccountChoice | null;
  mail: "sent" | "failed" | "off" | "none";
  reason: "inviter-cannot-create" | "team-off" | "team-unavailable" | "create-failed" | null;
}

/** The answer to an invite. An older server sends no delivery. */
export type InviteAnswer = { kind: "invite"; delivery?: InviteDelivery } | { kind: "member" };

export interface CanvasAccessList {
  canvasId: string;
  /** The caller's own role. */
  role: MemberRole;
  /** `team` is `guest` for a board guest. An older server sends none (ADR-0231). */
  members: { subject: string; email: string | null; role: MemberRole; team?: AccountChoice | null }[];
  invites: { email: string; role: InviteRole; invitedAt: string }[];
}

/** An active or recently expired agent token of the canvas (ADR-0019, ADR-0211). The list never holds the secret. */
export interface AgentToken {
  id: string;
  name: string;
  role: InviteRole;
  /** The OIDC subject of the owner who issued the token. */
  createdBy: string;
  createdAt: string;
  expiresAt: string;
  /** Active or expired. An older server sends none, and the page reads the expiry instead. */
  status?: ServerTokenStatus;
}

/** The body of an agent token issue. With no expiry field the server gives 7 days (ADR-0197). */
export interface AgentTokenRequest {
  name: string;
  role: InviteRole;
  /** A named choice such as "7d". The forms send this. */
  expiresIn?: ExpiryChoiceId;
  /** Kept for older callers. Send at most one expiry field. */
  expiresInDays?: number;
}

/** A new agent token. Only this response holds the secret `token`. */
export interface IssuedAgentToken extends AgentToken {
  token: string;
}

/** A team token that works on the board (ADR-0195). Only the team page changes it. */
export interface BoardTeamToken {
  id: string;
  name: string;
  role: InviteRole;
  createdAt: string;
  expiresAt: string;
  status?: ServerTokenStatus;
}

export interface ShareApi {
  listAccess(): Promise<CanvasAccessList>;
  /** `account` applies to an address with no account, and only a team Owner or Admin sends `member`. */
  putInvite(email: string, role: InviteRole, account?: AccountChoice): Promise<InviteAnswer | void>;
  /** Sends the email of a pending invite again (ADR-0232). A client without it shows no button. */
  resendInvite?(email: string, account?: AccountChoice): Promise<InviteDelivery>;
  deleteInvite(email: string): Promise<void>;
  removeMember(subject: string): Promise<void>;
  listAgentTokens(): Promise<AgentToken[]>;
  issueAgentToken(request: AgentTokenRequest): Promise<IssuedAgentToken>;
  revokeAgentToken(tokenId: string): Promise<void>;
  /** Gives a token a new secret and a new expiry, and regenerates an expired one (ADR-0211). */
  rotateAgentToken(tokenId: string, expiresIn: ExpiryChoiceId): Promise<IssuedAgentToken>;
  /** Gives a token a new name, and keeps its secret (ADR-0215). */
  renameAgentToken(tokenId: string, name: string): Promise<AgentToken>;
  /** The team tokens that work on the board. A client without it shows no team token list. */
  listTeamTokens?(): Promise<BoardTeamToken[]>;
}

export class ShareApiError extends Error {
  /**
   * @param status The HTTP status of the refusal.
   * @param code The `error` field of the response body, such as `token-limit`, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The server refused the change (${status}).`);
    this.name = "ShareApiError";
  }
}

/** Reads the `error` code of a refusal body. A body of any other shape gives no code. */
async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (typeof body === "object" && body !== null && "error" in body && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // An empty or non-JSON body carries no code.
  }
  return undefined;
}

/** Turns the sync WebSocket URL into the HTTP base of the same server. */
export function apiBaseFromSyncUrl(syncUrl: string): string {
  const url = new URL(syncUrl);
  url.protocol = url.protocol === "wss:" ? "https:" : "http:";
  url.pathname = "";
  return url.origin;
}

export function createShareApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): ShareApi {
  const canvasPath = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}`;

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${await getToken()}` });
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
    }
    const response = await doFetch(`${canvasPath}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      throw new ShareApiError(response.status, await errorCode(response));
    }
    return response;
  }

  return {
    async listAccess() {
      const response = await call("GET", "/members");
      return (await response.json()) as CanvasAccessList;
    },
    async putInvite(email, role, account) {
      const response = await call("PUT", `/invites/${encodeURIComponent(email)}`, {
        role,
        ...(account === undefined ? {} : { account }),
      });
      return (await response.json()) as InviteAnswer;
    },
    async resendInvite(email, account) {
      const response = await call("POST", `/invites/${encodeURIComponent(email)}/email`, account === undefined ? {} : { account });
      return ((await response.json()) as { delivery: InviteDelivery }).delivery;
    },
    async deleteInvite(email) {
      await call("DELETE", `/invites/${encodeURIComponent(email)}`);
    },
    async removeMember(subject) {
      await call("DELETE", `/members/${encodeURIComponent(subject)}`);
    },
    async listAgentTokens() {
      const response = await call("GET", "/agent-tokens");
      return (await response.json()) as AgentToken[];
    },
    async issueAgentToken({ name, role, expiresIn, expiresInDays }) {
      const body: AgentTokenRequest = {
        name,
        role,
        ...(expiresIn === undefined ? {} : { expiresIn }),
        ...(expiresInDays === undefined ? {} : { expiresInDays }),
      };
      const response = await call("POST", "/agent-tokens", body);
      return (await response.json()) as IssuedAgentToken;
    },
    async revokeAgentToken(tokenId) {
      await call("DELETE", `/agent-tokens/${encodeURIComponent(tokenId)}`);
    },
    async rotateAgentToken(tokenId, expiresIn) {
      const response = await call("POST", `/agent-tokens/${encodeURIComponent(tokenId)}/rotate`, { expiresIn });
      return (await response.json()) as IssuedAgentToken;
    },
    async renameAgentToken(tokenId, name) {
      const response = await call("PATCH", `/agent-tokens/${encodeURIComponent(tokenId)}`, { name });
      return (await response.json()) as AgentToken;
    },
    async listTeamTokens() {
      const response = await call("GET", "/team-tokens");
      return ((await response.json()) as { tokens: BoardTeamToken[] }).tokens;
    },
  };
}
