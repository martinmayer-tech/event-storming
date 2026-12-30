import type { BearerSource } from "./auth";
/** Client for the tutorial progress routes (ADR-0045, src/sync-server/docs/openapi.yaml). */

export interface TutorialProgressApi {
  /** The caller's stored record, unchecked, or null when the server holds none. */
  load(): Promise<unknown>;
  /** Replaces the caller's stored record. */
  save(record: unknown): Promise<void>;
}

export class TutorialProgressApiError extends Error {
  /** @param status The HTTP status of the refusal, or 0 for a body that is not JSON. */
  constructor(readonly status: number) {
    super(`The tutorial progress call failed (${status}).`);
    this.name = "TutorialProgressApiError";
  }
}

/** Builds the progress client. It calls the route with the bearer token, as `historyApi.ts` does. */
export function createTutorialProgressApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): TutorialProgressApi {
  const path = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/tutorial-progress`;
  return {
    async load() {
      const response = await doFetch(path, {
        method: "GET",
        headers: new Headers({ Authorization: `Bearer ${await getToken()}` }),
      });
      if (response.status === 204) return null;
      if (!response.ok) throw new TutorialProgressApiError(response.status);
      try {
        return (await response.json()) as unknown;
      } catch {
        throw new TutorialProgressApiError(0);
      }
    },
    async save(record) {
      const response = await doFetch(path, {
        method: "PUT",
        headers: new Headers({ Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" }),
        body: JSON.stringify(record),
      });
      if (!response.ok) throw new TutorialProgressApiError(response.status);
    },
  };
}
