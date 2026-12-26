import { randomUUID } from "node:crypto";
import type pg from "pg";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

/** What an Owner asks support to do about another Owner (0000160). */
export type SupportRequestKind = "remove-owner" | "change-owner-role";
export type SupportRequestStatus = "pending" | "approved" | "declined";

/** The shortest and longest reasons a request may give, after trimming. */
export const REASONS_MIN = 10;
export const REASONS_MAX = 2000;

/** A request to support. Support approves or declines it with the support script. */
export interface SupportRequest {
  id: string;
  kind: SupportRequestKind;
  /** The subject of the Owner who asked. */
  requester: string;
  /** The subject of the Owner the request is about. */
  target: string;
  /** The new role, for a role change only. */
  role: "admin" | "member" | null;
  /** The person who takes over the target's boards, for a removal of someone who owns boards. */
  inheritor: string | null;
  reasons: string;
  status: SupportRequestStatus;
  createdAt: Date;
  decidedAt: Date | null;
  note: string | null;
}

export interface NewSupportRequest {
  kind: SupportRequestKind;
  requester: string;
  target: string;
  role: "admin" | "member" | null;
  inheritor: string | null;
  reasons: string;
}

export type WithdrawResult = "withdrawn" | "not-found" | "not-allowed" | "decided";

/** Support requests. The sync server owns this data (0000160). */
export interface SupportRequestStore {
  /** Returns "request-pending" when a pending request about the target exists. Nothing changed then. */
  create: (input: NewSupportRequest) => Promise<SupportRequest | "request-pending">;
  get: (id: string) => Promise<SupportRequest | null>;
  /** Oldest first. Without a status, every request. */
  list: (status?: SupportRequestStatus) => Promise<SupportRequest[]>;
  /** Deletes a pending request, but only for the person who made it. */
  withdraw: (id: string, requester: string) => Promise<WithdrawResult>;
  /** Marks a pending request approved or declined. Returns "decided" when it was not pending. */
  decide: (
    id: string,
    status: Exclude<SupportRequestStatus, "pending">,
    note: string | null,
  ) => Promise<SupportRequest | "not-found" | "decided">;
}

export interface SupportRequestStoreOptions {
  log: Logger;
}

/** Keeps support requests in memory, for `SYNC_STORAGE=memory`. Same rules as the PostgreSQL store. */
export function createMemorySupportRequestStore(): SupportRequestStore {
  const requests = new Map<string, SupportRequest>();
  const copy = (request: SupportRequest): SupportRequest => ({ ...request });

  return {
    async create(input) {
      const pending = [...requests.values()].some((r) => r.target === input.target && r.status === "pending");
      if (pending) return "request-pending";
      const request: SupportRequest = {
        id: randomUUID(),
        ...input,
        status: "pending",
        createdAt: new Date(),
        decidedAt: null,
        note: null,
      };
      requests.set(request.id, request);
      return copy(request);
    },
    async get(id) {
      const request = requests.get(id);
      return request ? copy(request) : null;
    },
    async list(status) {
      return [...requests.values()].filter((r) => status === undefined || r.status === status).map(copy);
    },
    async withdraw(id, requester) {
      const request = requests.get(id);
      if (!request) return "not-found";
      if (request.requester !== requester) return "not-allowed";
      if (request.status !== "pending") return "decided";
      requests.delete(id);
      return "withdrawn";
    },
    async decide(id, status, note) {
      const request = requests.get(id);
      if (!request) return "not-found";
      if (request.status !== "pending") return "decided";
      Object.assign(request, { status, note, decidedAt: new Date() });
      return copy(request);
    },
  };
}

interface Row {
  id: string;
  kind: SupportRequestKind;
  requester_subject: string;
  target_subject: string;
  new_role: "admin" | "member" | null;
  inheritor_subject: string | null;
  reasons: string;
  status: SupportRequestStatus;
  created_at: Date;
  decided_at: Date | null;
  decision_note: string | null;
}

function fromRow(row: Row): SupportRequest {
  return {
    id: row.id,
    kind: row.kind,
    requester: row.requester_subject,
    target: row.target_subject,
    role: row.new_role,
    inheritor: row.inheritor_subject,
    reasons: row.reasons,
    status: row.status,
    createdAt: row.created_at,
    decidedAt: row.decided_at,
    note: row.decision_note,
  };
}

const COLUMNS =
  "id, kind, requester_subject, target_subject, new_role, inheritor_subject, reasons, status, created_at, decided_at, decision_note";

export interface PostgresSupportRequestStoreOptions extends SupportRequestStoreOptions {
  pool: pg.Pool;
}

/** Keeps support requests in the `support_requests` table (M-009). */
export function createPostgresSupportRequestStore(options: PostgresSupportRequestStoreOptions): SupportRequestStore {
  const { pool, log } = options;

  async function query(text: string, values: unknown[]): Promise<pg.QueryResult<Row>> {
    try {
      return await pool.query<Row>(text, values);
    } catch (error) {
      log({ event: "storage-error", canvasId: "support", code: errorCode(error) });
      throw error;
    }
  }

  const store: SupportRequestStore = {
    async create(input) {
      // The partial unique index keeps one pending request per target, also under a race.
      const result = await query(
        `insert into support_requests (id, kind, requester_subject, target_subject, new_role, inheritor_subject, reasons)
         values ($1, $2, $3, $4, $5, $6, $7)
         on conflict (target_subject) where status = 'pending' do nothing
         returning ${COLUMNS}`,
        [randomUUID(), input.kind, input.requester, input.target, input.role, input.inheritor, input.reasons],
      );
      const row = result.rows[0];
      return row ? fromRow(row) : "request-pending";
    },
    async get(id) {
      const result = await query(`select ${COLUMNS} from support_requests where id = $1`, [id]);
      const row = result.rows[0];
      return row ? fromRow(row) : null;
    },
    async list(status) {
      const result = await query(
        `select ${COLUMNS} from support_requests where $1::text is null or status = $1 order by created_at, id`,
        [status ?? null],
      );
      return result.rows.map(fromRow);
    },
    async withdraw(id, requester) {
      const result = await query(
        `with found as (select ${COLUMNS} from support_requests where id = $1),
         gone as (delete from support_requests where id = $1 and requester_subject = $2 and status = 'pending' returning id)
         select found.*, (select count(*) from gone)::int as deleted from found`,
        [id, requester],
      );
      const row = result.rows[0] as (Row & { deleted: number }) | undefined;
      if (!row) return "not-found";
      if (row.deleted === 1) return "withdrawn";
      return row.requester_subject !== requester ? "not-allowed" : "decided";
    },
    async decide(id, status, note) {
      const updated = await query(
        `update support_requests set status = $2, decision_note = $3, decided_at = now()
         where id = $1 and status = 'pending' returning ${COLUMNS}`,
        [id, status, note],
      );
      const row = updated.rows[0];
      if (row) return fromRow(row);
      return (await store.get(id)) ? "decided" : "not-found";
    },
  };
  return store;
}
