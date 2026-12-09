/** Client for the sharing API (ADR-0015, plan/current/openapi-spec.yaml). */
export type MemberRole = "owner" | "editor" | "viewer";
export type InviteRole = "editor" | "viewer";

export interface CanvasAccessList {
  canvasId: string;
  /** The caller's own role. */
  role: MemberRole;
  members: { subject: string; email: string | null; role: MemberRole }[];
  invites: { email: string; role: InviteRole; invitedAt: string }[];
}

export interface ShareApi {
  listAccess(): Promise<CanvasAccessList>;
  putInvite(email: string, role: InviteRole): Promise<void>;
  deleteInvite(email: string): Promise<void>;
  removeMember(subject: string): Promise<void>;
}

export class ShareApiError extends Error {
  constructor(readonly status: number) {
    super(`The server refused the change (${status}).`);
    this.name = "ShareApiError";
  }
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
  getToken: () => string,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): ShareApi {
  const canvasPath = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}`;

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${getToken()}` });
    if (body !== undefined) {
      headers.set("Content-Type", "application/json");
    }
    const response = await doFetch(`${canvasPath}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (!response.ok) {
      throw new ShareApiError(response.status);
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
  };
}
