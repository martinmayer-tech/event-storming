import type { Phase, StickyKind } from "@event-storming/board-model";
import type { BearerSource } from "./auth";

/** A canvas the person can open, as `GET /api/v1/canvases` lists it (ADR-0181). */
export interface CanvasEntry {
  canvasId: string;
  name: string;
  role: "owner" | "editor" | "viewer";
  phase: Phase;
  /** ISO 8601. */
  changedAt: string;
  /** Up to six sticky kinds, from left to right on the board. */
  preview: StickyKind[];
  /** True for a pending invite, which the first visit accepts. */
  invited: boolean;
}

export interface CanvasListApi {
  list(): Promise<CanvasEntry[]>;
  /** Renames a canvas through `PUT /api/v1/canvases/{canvasId}/name`, and returns the stored name (ADR-0185). */
  rename(canvasId: string, name: string): Promise<string>;
}

/** A refused list or rename call. `status` is the HTTP status. */
export class CanvasListError extends Error {
  constructor(readonly status: number) {
    super(`canvas list failed with ${status}`);
    this.name = "CanvasListError";
  }
}

/** Client for the list of the person's canvases (src/sync-server/docs/openapi.yaml). */
export function createCanvasListApi(
  baseUrl: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): CanvasListApi {
  return {
    async list() {
      const response = await doFetch(`${baseUrl}/api/v1/canvases`, {
        headers: { Authorization: `Bearer ${await getToken()}` },
      });
      if (!response.ok) throw new CanvasListError(response.status);
      return ((await response.json()) as { canvases: CanvasEntry[] }).canvases;
    },
    async rename(canvasId, name) {
      const response = await doFetch(`${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/name`, {
        method: "PUT",
        headers: { Authorization: `Bearer ${await getToken()}`, "Content-Type": "application/json" },
        body: JSON.stringify({ name }),
      });
      if (!response.ok) throw new CanvasListError(response.status);
      return ((await response.json()) as { name: string }).name;
    },
  };
}
