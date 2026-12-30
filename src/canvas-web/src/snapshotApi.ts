/** Client for the board snapshot routes (ADR-0210, src/sync-server/docs/openapi.yaml). */
import { FORMATS, isWorkshopStep, type Format, type WorkshopStep } from "@event-storming/board-model";
import type { BearerSource } from "./auth";
import { codePointLength } from "./historyApi";

/** A saved snapshot as the routes list it. Its name and the saver's name are text that people or agents wrote. */
export interface Snapshot {
  id: string;
  name: string;
  step: WorkshopStep | null;
  format: Format;
  automatic: boolean;
  createdAt: string;
  createdBy: { kind: "human" | "agent"; name: string };
  stickies: number;
  bytes: number;
  /** True when this person may delete it: the owner, or the editor who saved it. */
  canDelete: boolean;
}

export interface SnapshotApi {
  list(): Promise<Snapshot[]>;
  /** Saves the board as it stands. Without a name, the server names it after the workshop step. */
  save(name?: string): Promise<Snapshot>;
  remove(id: string): Promise<void>;
  /** The stored Yjs state, which the page reads with the live board's readers. */
  state(id: string): Promise<Uint8Array>;
}

export class SnapshotApiError extends Error {
  /**
   * @param status The HTTP status of the refusal, or 0 for a response of a bad shape.
   * @param code The `error` field of the response body, when the server sent one.
   */
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`The snapshot request failed (${status}).`);
    this.name = "SnapshotApiError";
  }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isName(value: unknown, max: number): value is string {
  return typeof value === "string" && value.length > 0 && codePointLength(value) <= max;
}

/** Checks a snapshot from a route or a push against the `BoardSnapshot` schema. A push holds no `canDelete`. */
export function isSnapshot(value: unknown, push = false): value is Snapshot {
  if (!isRecord(value) || !isRecord(value.createdBy)) return false;
  const { id, name, step, format, automatic, createdAt, createdBy, stickies, bytes, canDelete } = value;
  return (
    typeof id === "string" &&
    UUID.test(id) &&
    isName(name, 80) &&
    (step === null || isWorkshopStep(step)) &&
    (FORMATS as readonly unknown[]).includes(format) &&
    typeof automatic === "boolean" &&
    typeof createdAt === "string" &&
    !Number.isNaN(Date.parse(createdAt)) &&
    (createdBy.kind === "human" || createdBy.kind === "agent") &&
    isName(createdBy.name, 64) &&
    Number.isInteger(stickies) &&
    Number.isInteger(bytes) &&
    (push ? canDelete === undefined : typeof canDelete === "boolean")
  );
}

/** Keeps only the schema's fields, so no stray field reaches the page. */
export function cleanSnapshot(snapshot: Snapshot): Snapshot {
  const { id, name, step, format, automatic, createdAt, createdBy, stickies, bytes, canDelete } = snapshot;
  return { id, name, step, format, automatic, createdAt, createdBy: { kind: createdBy.kind, name: createdBy.name }, stickies, bytes, canDelete: canDelete === true };
}

async function errorCode(response: Response): Promise<string | undefined> {
  try {
    const body: unknown = await response.json();
    if (isRecord(body) && typeof body.error === "string") return body.error;
  } catch {
    // An empty or non-JSON body carries no code.
  }
  return undefined;
}

/** Builds the snapshot client. It calls the routes with the bearer token, as `historyApi.ts` does. */
export function createSnapshotApi(
  baseUrl: string,
  canvasId: string,
  getToken: BearerSource,
  doFetch: typeof fetch = (input, init) => fetch(input, init),
): SnapshotApi {
  const root = `${baseUrl}/api/v1/canvases/${encodeURIComponent(canvasId)}/snapshots`;

  async function call(method: string, path: string, body?: unknown): Promise<Response> {
    const headers = new Headers({ Authorization: `Bearer ${await getToken()}` });
    if (body !== undefined) headers.set("Content-Type", "application/json");
    const response = await doFetch(`${root}${path}`, { method, headers, ...(body === undefined ? {} : { body: JSON.stringify(body) }) });
    if (!response.ok) throw new SnapshotApiError(response.status, await errorCode(response));
    return response;
  }

  function idPath(id: string): string {
    if (!UUID.test(id)) throw new SnapshotApiError(0, "bad-id");
    return `/${id}`;
  }

  return {
    async list() {
      const body: unknown = await (await call("GET", "")).json();
      if (!isRecord(body) || !Array.isArray(body.snapshots) || !body.snapshots.every((entry) => isSnapshot(entry))) {
        throw new SnapshotApiError(0, "bad-shape");
      }
      return (body.snapshots as Snapshot[]).map(cleanSnapshot);
    },
    async save(name) {
      const body: unknown = await (await call("POST", "", name === undefined ? {} : { name })).json();
      if (!isSnapshot(body)) throw new SnapshotApiError(0, "bad-shape");
      return cleanSnapshot(body);
    },
    async remove(id) {
      await call("DELETE", idPath(id));
    },
    async state(id) {
      const response = await call("GET", `${idPath(id)}/state`);
      return new Uint8Array(await response.arrayBuffer());
    },
  };
}
