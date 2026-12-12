/** Client for the canvas history route (ADR-0023, src/sync-server/docs/openapi.yaml). */
import type { BearerSource } from "./auth";
import { isStickyKind, type StickyKind } from "@event-storming/board-model";

export type ActorKind = "human" | "agent";
export type HistoryAction = "add" | "update" | "delete";

/** The actor of a history entry. The name comes from a verified token, never from an email. */
export interface HistoryActor {
  kind: ActorKind;
  id: string;
  name: string;
}

/** One change to one sticky. Its excerpt holds text that other people or agents wrote. */
export interface HistoryEntry {
  id: string;
  at: string;
  actor: HistoryActor;
  action: HistoryAction;
  stickyId: string;
  stickyKind: StickyKind;
  excerpt: string;
}

/** One page of history entries, newest first. `next` is the cursor of the older page. */
export interface HistoryPage {
  entries: HistoryEntry[];
  next: string | null;
}

export interface HistoryQuery {
  before?: string;
  limit?: number;
}

export interface HistoryApi {
  listHistory(query?: HistoryQuery): Promise<HistoryPage>;
}

/** The page size of the history panel (REQ-002). */
export const HISTORY_PAGE_SIZE = 50;

const ENTRY_ID = /^[0-9]{1,19}$/;
const ACTIONS: readonly HistoryAction[] = ["add", "update", "delete"];

export class HistoryApiError extends Error {
  /**
   * @param status The HTTP status of the refusal, or 0 for a response of a bad shape.
   * @param code The `error` field of the response body, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The history read failed (${status}).`);
    this.name = "HistoryApiError";
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Counts code points, as the server does, so a name of emoji fits its 64-character limit. */
export function codePointLength(value: string): number {
  return Array.from(value).length;
}

function isText(value: unknown, maxLength = Infinity): value is string {
  return typeof value === "string" && value.length > 0 && codePointLength(value) <= maxLength;
}

export function isActorKind(value: unknown): value is ActorKind {
  return value === "human" || value === "agent";
}

/** Checks a history entry from the route or the push against the `HistoryEntry` schema. */
export function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!isRecord(value) || !isRecord(value.actor)) {
    return false;
  }
  const { id, at, actor, action, stickyId, stickyKind, excerpt } = value;
  return (
    typeof id === "string" &&
    ENTRY_ID.test(id) &&
    typeof at === "string" &&
    !Number.isNaN(Date.parse(at)) &&
    isActorKind(actor.kind) &&
    isText(actor.id) &&
    isText(actor.name, 64) &&
    ACTIONS.some((known) => known === action) &&
    typeof stickyId === "string" &&
    isStickyKind(stickyKind) &&
    typeof excerpt === "string" &&
    codePointLength(excerpt) <= 80
  );
}

function isHistoryPage(value: unknown): value is HistoryPage {
  if (!isRecord(value) || !Array.isArray(value.entries)) {
    return false;
  }
  const { next } = value;
  const validNext = next === null || (typeof next === "string" && ENTRY_ID.test(next));
  return validNext && value.entries.every(isHistoryEntry);
}

/** Reads the `error` code of a refusal body. A body of any other shape gives no code. */
async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") {
      return body.error;
    }
  } catch {
    // An empty or non-JSON body carries no code.
  }
  return undefined;
}

/** Builds the history client. It calls the route with the bearer token, as `shareApi.ts` does. */
export function createHistoryApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): HistoryApi {
  const historyPath = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/history`;

  return {
    async listHistory({ before, limit = HISTORY_PAGE_SIZE } = {}) {
      const params = new URLSearchParams();
      if (before !== undefined) {
        params.set("before", before);
      }
      params.set("limit", String(limit));
      const response = await doFetch(`${historyPath}?${params.toString()}`, {
        method: "GET",
        headers: new Headers({ Authorization: `Bearer ${await getToken()}` }),
      });
      if (!response.ok) {
        throw new HistoryApiError(response.status, await errorCode(response));
      }
      const body: unknown = await response.json();
      if (!isHistoryPage(body)) {
        throw new HistoryApiError(0, "bad-shape");
      }
      return body;
    },
  };
}
