import type { BearerSource } from "./auth";
/** Client for the sharing API (ADR-0015, src/sync-server/docs/openapi.yaml). */
export type MemberRole = "owner" | "editor" | "viewer";
export type InviteRole = "editor" | "viewer";

export interface CanvasAccessList {
  canvasId: string;
  /** The caller's own role. */
  role: MemberRole;
  members: { subject: string; email: string | null; role: MemberRole }[];
  invites: { email: string; role: InviteRole; invitedAt: string }[];
}

/** An active agent token of the canvas (ADR-0019). The list never holds the secret. */
export interface AgentToken {
  id: string;
  name: string;
  role: InviteRole;
  /** The OIDC subject of the owner who issued the token. */
  createdBy: string;
  createdAt: string;
  expiresAt: string;
}

/** The body of an agent token issue. The server defaults `expiresInDays` to 90. */
export interface AgentTokenRequest {
  name: string;
  role: InviteRole;
  expiresInDays?: number;
}

/** A new agent token. Only this response holds the secret `token`. */
export interface IssuedAgentToken extends AgentToken {
  token: string;
}

export interface ShareApi {
  listAccess(): Promise<CanvasAccessList>;
  putInvite(email: string, role: InviteRole): Promise<void>;
  deleteInvite(email: string): Promise<void>;
  removeMember(subject: string): Promise<void>;
  listAgentTokens(): Promise<AgentToken[]>;
  issueAgentToken(request: AgentTokenRequest): Promise<IssuedAgentToken>;
  revokeAgentToken(tokenId: string): Promise<void>;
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
    async putInvite(email, role) {
      await call("PUT", `/invites/${encodeURIComponent(email)}`, { role });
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
    async issueAgentToken({ name, role, expiresInDays }) {
      const body: AgentTokenRequest = expiresInDays === undefined ? { name, role } : { name, role, expiresInDays };
      const response = await call("POST", "/agent-tokens", body);
      return (await response.json()) as IssuedAgentToken;
    },
    async revokeAgentToken(tokenId) {
      await call("DELETE", `/agent-tokens/${encodeURIComponent(tokenId)}`);
    },
  };
}
