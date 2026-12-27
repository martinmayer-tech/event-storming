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
}

/** A refused list call. `status` is the HTTP status. */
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
  };
}
