import type pg from "pg";
import type { Logger } from "./index";
import { errorCode } from "./storageError";

export type Role = "owner" | "editor" | "viewer";
export type InviteRole = Exclude<Role, "owner">;

/** The verified identity of a caller, taken from the access token. */
export interface AccessUser {
  subject: string;
  email?: string;
  emailVerified: boolean;
}

export interface Member {
  subject: string;
  /** Lower case. Null when the token carried no verified email. */
  email: string | null;
  role: Role;
  addedAt: Date;
}

export interface Invite {
  /** Lower case. */
  email: string;
  role: InviteRole;
  /** The subject of the owner who sent the invite. */
  invitedBy: string;
  invitedAt: Date;
}

export interface CanvasAccess {
  /** Ordered by the time they joined. */
  members: Member[];
  /** Ordered by the time they were sent. */
  invites: Invite[];
}

export type PutInviteResult =
  /** The invite was created, or its role updated. */
  | { outcome: "invited" }
  /** The email belongs to a member, whose role changed. Close that member's connections. */
  | { outcome: "role-changed"; subject: string }
  /** The email belongs to a member who already holds the role. Nothing changed (ADR-0084). */
  | { outcome: "unchanged"; subject: string }
  /** The email belongs to the owner. Nothing changed. */
  | { outcome: "is-owner" }
  /** A new-only invite met a member or an invite with that email. Nothing changed (ADR-0170). */
  | { outcome: "already-shared" }
  /** No such canvas. Nothing changed. */
  | { outcome: "not-found" };

export type RemoveMemberResult = "removed" | "is-owner" | "not-found";

export interface PutInviteOptions {
  /** Creates an invite only for an email that no member or invite holds. Editors invite so (ADR-0170). */
  onlyNew?: boolean;
}

/** The person who takes over the boards of a removed person (ADR-0169). */
export interface Heir {
  subject: string;
  /** Lower case and verified, or null. */
  email: string | null;
}

/** The boards that a handover touched. */
export interface HandOverResult {
  /** The boards the removed person owned. The heir owns them now. */
  owned: string[];
  /** The boards the removed person had joined. They left them. */
  left: string[];
}

/** A canvas the caller can open, with their role on it (ADR-0181). */
export interface OpenableCanvas {
  canvasId: string;
  role: Role;
  /** When the canvas was claimed. */
  createdAt: Date;
  /** True for a pending invite to the caller's verified email. Opening the canvas accepts it. */
  invited: boolean;
}

/** The most canvases that one list holds, newest first (ADR-0181). */
export const MAX_LISTED_CANVASES = 1000;

/** The most canvases one person may own (ADR-0151). Canvases that others share do not count. */
export const MAX_OWNED_CANVASES = 500;

/** Signals a claim by a person who owns the most canvases allowed. Nothing changed. */
export class CanvasLimitError extends Error {
  constructor() {
    super("canvas limit reached");
    this.name = "CanvasLimitError";
  }
}

/** Canvas ownership, membership, and invites. The sync server owns this data (ADR-0014). */
export interface AccessStore {
  /**
   * Returns the caller's role on the canvas, or null for a non-member.
   * Claims an unclaimed canvas for the caller as owner. Turns a pending invite into membership
   * when the caller's verified email matches it.
   * Rejects with a CanvasLimitError when a claim would pass the owner cap.
   */
  resolveRole: (canvasId: string, user: AccessUser) => Promise<Role | null>;
  canvasExists: (canvasId: string) => Promise<boolean>;
  listAccess: (canvasId: string) => Promise<CanvasAccess>;
  /** Invites an email, or changes the role of the member with that email. Never touches the owner. */
  putInvite: (
    canvasId: string,
    email: string,
    role: InviteRole,
    invitedBy: string,
    options?: PutInviteOptions,
  ) => Promise<PutInviteResult>;
  /** Returns false when no such invite existed. */
  deleteInvite: (canvasId: string, email: string) => Promise<boolean>;
  /** Refuses to remove the owner. */
  removeMember: (canvasId: string, subject: string) => Promise<RemoveMemberResult>;
  /**
   * Gives every board that `from` owns to the heir, and takes `from` off every other board.
   * The heir's own role on a handed board turns into owner. The owner cap does not apply.
   * With no heir, `from` leaves the boards they joined and keeps the boards they own, which
   * `owned` lists (0000159). The caller checks `ownedBoards` first.
   */
  handOver: (from: string, heir: Heir | null) => Promise<HandOverResult>;
  /** How many boards the person owns (0000159). */
  ownedBoards: (subject: string) => Promise<number>;
  /**
   * The canvases the person can open: those they belong to, then pending invites to their
   * verified email. At most MAX_LISTED_CANVASES, newest claim first. Reads only (ADR-0181).
   */
  canvasesOf: (user: AccessUser) => Promise<OpenableCanvas[]>;
  /**
   * Deletes a board that `subject` claimed, while they own it, no one else belongs to it, it holds no
   * invite, and nothing is saved for it. Returns true when the board went. The board creation of a
   * team token uses it when the token record fails after the claim (ADR-0195).
   */
  releaseClaim: (canvasId: string, subject: string) => Promise<boolean>;
}

export interface AccessStoreOptions {
  log: Logger;
  /** Defaults to MAX_OWNED_CANVASES. */
  maxOwnedCanvases?: number;
}

/** The longest email that `canvas_members.email` holds. */
const MAX_EMAIL_LENGTH = 254;

/**
 * The email kept on a member row: only a verified address of at most 254 characters in lower case.
 * The check runs after lower-casing, since a few characters, such as U+0130, grow (ADR-0099).
 */
function verifiedEmail(user: AccessUser): string | null {
  if (!user.emailVerified || !user.email) return null;
  const email = user.email.toLowerCase();
  // The database counts code points, so the check does too (ADR-0124).
  return Array.from(email).length > MAX_EMAIL_LENGTH ? null : email;
}

interface MemoryCanvas {
  members: Map<string, Member>;
  invites: Map<string, Invite>;
}

/** Keeps access data in memory, for `SYNC_STORAGE=memory`. Same rules as the PostgreSQL store. */
export function createMemoryAccessStore(options: AccessStoreOptions): AccessStore {
  const { log, maxOwnedCanvases = MAX_OWNED_CANVASES } = options;
  const canvases = new Map<string, MemoryCanvas>();
  const createdAt = new Map<string, Date>();

  function memberByEmail(canvas: MemoryCanvas, email: string): Member | undefined {
    return [...canvas.members.values()].find((member) => member.email === email);
  }

  return {
    async resolveRole(canvasId, user) {
      const canvas = canvases.get(canvasId);
      const email = verifiedEmail(user);
      if (!canvas) {
        const owned = [...canvases.values()].filter((held) => held.members.get(user.subject)?.role === "owner");
        if (owned.length >= maxOwnedCanvases) throw new CanvasLimitError();
        const member: Member = { subject: user.subject, email, role: "owner", addedAt: new Date() };
        canvases.set(canvasId, {
          members: new Map([[user.subject, member]]),
          invites: new Map(),
        });
        createdAt.set(canvasId, member.addedAt);
        log({ event: "canvas-claimed", canvasId, subject: user.subject });
        return "owner";
      }
      const member = canvas.members.get(user.subject);
      if (member) {
        // The row takes the latest verified email, so the owner match in putInvite holds (ADR-0085).
        if (email && member.email !== email) member.email = email;
        return member.role;
      }
      const invite = email ? canvas.invites.get(email) : undefined;
      if (!email || !invite) return null;
      canvas.invites.delete(email);
      canvas.members.set(user.subject, {
        subject: user.subject,
        email,
        role: invite.role,
        addedAt: new Date(),
      });
      log({ event: "invite-accepted", canvasId, subject: user.subject, role: invite.role });
      return invite.role;
    },
    async canvasExists(canvasId) {
      return canvases.has(canvasId);
    },
    async releaseClaim(canvasId, subject) {
      const canvas = canvases.get(canvasId);
      if (!canvas || canvas.invites.size > 0 || canvas.members.size !== 1) return false;
      if (canvas.members.get(subject)?.role !== "owner") return false;
      canvases.delete(canvasId);
      createdAt.delete(canvasId);
      log({ event: "canvas-released", canvasId, subject });
      return true;
    },
    async listAccess(canvasId) {
      const canvas = canvases.get(canvasId);
      return {
        members: [...(canvas?.members.values() ?? [])].map((m) => ({ ...m })),
        invites: [...(canvas?.invites.values() ?? [])].map((i) => ({ ...i })),
      };
    },
    async putInvite(canvasId, rawEmail, role, invitedBy, options = {}) {
      const canvas = canvases.get(canvasId);
      if (!canvas) return { outcome: "not-found" };
      const email = rawEmail.toLowerCase();
      const member = memberByEmail(canvas, email);
      if (member?.role === "owner") return { outcome: "is-owner" };
      if (options.onlyNew && (member || canvas.invites.has(email))) return { outcome: "already-shared" };
      if (member?.role === role) return { outcome: "unchanged", subject: member.subject };
      if (member) {
        member.role = role;
        return { outcome: "role-changed", subject: member.subject };
      }
      // A re-invite moves to the end, as PostgreSQL orders by invited_at (ADR-0110).
      canvas.invites.delete(email);
      canvas.invites.set(email, { email, role, invitedBy, invitedAt: new Date() });
      return { outcome: "invited" };
    },
    async deleteInvite(canvasId, email) {
      return canvases.get(canvasId)?.invites.delete(email.toLowerCase()) ?? false;
    },
    async removeMember(canvasId, subject) {
      const canvas = canvases.get(canvasId);
      const member = canvas?.members.get(subject);
      if (!canvas || !member) return "not-found";
      if (member.role === "owner") return "is-owner";
      canvas.members.delete(subject);
      return "removed";
    },
    async handOver(from, heir) {
      const result: HandOverResult = { owned: [], left: [] };
      for (const [canvasId, canvas] of canvases) {
        const member = canvas.members.get(from);
        if (!member) continue;
        if (member.role === "owner" && !heir) {
          result.owned.push(canvasId);
          continue;
        }
        canvas.members.delete(from);
        if (member.role !== "owner" || !heir) {
          result.left.push(canvasId);
          continue;
        }
        canvas.members.set(heir.subject, {
          subject: heir.subject,
          email: heir.email ?? canvas.members.get(heir.subject)?.email ?? null,
          role: "owner",
          addedAt: canvas.members.get(heir.subject)?.addedAt ?? new Date(),
        });
        result.owned.push(canvasId);
      }
      log({ event: "boards-handed-over", from, to: heir?.subject ?? null, boards: result.owned.length });
      return result;
    },
    async ownedBoards(subject) {
      return [...canvases.values()].filter((canvas) => canvas.members.get(subject)?.role === "owner").length;
    },
    async canvasesOf(user) {
      const email = verifiedEmail(user);
      const found: OpenableCanvas[] = [];
      for (const [canvasId, canvas] of canvases) {
        const member = canvas.members.get(user.subject);
        const invite = email ? canvas.invites.get(email) : undefined;
        const role = member?.role ?? invite?.role;
        if (!role) continue;
        found.push({ canvasId, role, createdAt: createdAt.get(canvasId) ?? new Date(0), invited: !member });
      }
      return found
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime() || a.canvasId.localeCompare(b.canvasId))
        .slice(0, MAX_LISTED_CANVASES);
    },
  };
}

export interface PostgresAccessStoreOptions extends AccessStoreOptions {
  pool: pg.Pool;
}

/** Keeps access data in the `canvases`, `canvas_members` and `canvas_invites` tables (M-004). */
export function createPostgresAccessStore(options: PostgresAccessStoreOptions): AccessStore {
  const { pool, log, maxOwnedCanvases = MAX_OWNED_CANVASES } = options;

  /** Runs `work` in one transaction. Logs the error code, never the message, on failure. */
  async function transaction<T>(
    canvasId: string,
    work: (client: pg.PoolClient) => Promise<T>,
  ): Promise<T> {
    let client: pg.PoolClient | undefined;
    try {
      client = await pool.connect();
      await client.query("begin");
      const result = await work(client);
      await client.query("commit");
      return result;
    } catch (error) {
      await client?.query("rollback").catch(() => undefined);
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    } finally {
      client?.release();
    }
  }

  async function query<T extends pg.QueryResultRow>(
    canvasId: string,
    text: string,
    values: unknown[],
  ): Promise<pg.QueryResult<T>> {
    try {
      return await pool.query<T>(text, values);
    } catch (error) {
      log({ event: "storage-error", canvasId, code: errorCode(error) });
      throw error;
    }
  }

  return {
    async resolveRole(canvasId, user) {
      const email = verifiedEmail(user);
      const member = await query<{ role: Role; email: string | null }>(
        canvasId,
        "select role, email from canvas_members where canvas_id = $1 and subject = $2",
        [canvasId, user.subject],
      );
      const found = member.rows[0];
      if (found) {
        // The row takes the latest verified email, so the owner match in putInvite holds (ADR-0085).
        if (email && found.email !== email) {
          await query(
            canvasId,
            "update canvas_members set email = $3 where canvas_id = $1 and subject = $2",
            [canvasId, user.subject, email],
          );
        }
        return found.role;
      }

      const outcome = await transaction(canvasId, async (client) => {
        const exists = async (): Promise<boolean> =>
          (await client.query("select 1 from canvases where canvas_id = $1", [canvasId])).rowCount === 1;
        const open = !(await exists());
        // One person's claims run one at a time, so two at once cannot both pass the cap.
        if (open) await client.query("select pg_advisory_xact_lock(hashtextextended($1, 0))", [`claim:${user.subject}`]);
        // The insert that wins the canvases row decides a race between first openers.
        const claimed = await client.query(
          `insert into canvases (canvas_id, owner_subject)
           select $1, $2 where $3 and (select count(*) from canvases where owner_subject = $2) < $4
           on conflict (canvas_id) do nothing`,
          [canvasId, user.subject, open, maxOwnedCanvases],
        );
        if (claimed.rowCount === 1) {
          await client.query(
            `insert into canvas_members (canvas_id, subject, email, role)
             values ($1, $2, $3, 'owner')`,
            [canvasId, user.subject, email],
          );
          return { role: "owner" as Role, claimed: true, existing: false };
        }
        const memberRole = async (): Promise<Role | undefined> => {
          const row = await client.query<{ role: Role }>(
            "select role from canvas_members where canvas_id = $1 and subject = $2",
            [canvasId, user.subject],
          );
          return row.rows[0]?.role;
        };
        // A lost claim waited for the winner's commit, so a fresh read sees its member row.
        // The same user on two connections thus gets owner on both.
        const claimedRole = await memberRole();
        if (claimedRole) return { role: claimedRole, claimed: false, existing: true };
        if (open && !(await exists())) return "canvas-limit";
        if (!email) return null;
        // Deleting the invite first makes two connections of one user accept it only once.
        const invite = await client.query<{ role: InviteRole }>(
          "delete from canvas_invites where canvas_id = $1 and email = $2 returning role",
          [canvasId, email],
        );
        const role = invite.rows[0]?.role;
        if (!role) {
          // A concurrent connection of this user may have accepted the invite meanwhile.
          const acceptedRole = await memberRole();
          return acceptedRole ? { role: acceptedRole, claimed: false, existing: true } : null;
        }
        const added = await client.query<{ role: Role }>(
          `insert into canvas_members (canvas_id, subject, email, role) values ($1, $2, $3, $4)
           on conflict (canvas_id, subject) do update set role = canvas_members.role
           returning role`,
          [canvasId, user.subject, email, role],
        );
        return { role: added.rows[0]?.role ?? role, claimed: false, existing: false };
      });

      if (outcome === "canvas-limit") throw new CanvasLimitError();
      if (!outcome) return null;
      if (outcome.existing) return outcome.role;
      if (outcome.claimed) {
        log({ event: "canvas-claimed", canvasId, subject: user.subject });
      } else {
        log({ event: "invite-accepted", canvasId, subject: user.subject, role: outcome.role });
      }
      return outcome.role;
    },
    async releaseClaim(canvasId, subject) {
      // One statement checks and deletes, so a join or a save meanwhile keeps the board.
      // The member and invite rows go with the board row by cascade.
      const result = await query(
        canvasId,
        `delete from canvases c
         where c.canvas_id = $1 and c.owner_subject = $2
           and not exists (select 1 from canvas_members m where m.canvas_id = $1 and m.subject <> $2)
           and not exists (select 1 from canvas_invites i where i.canvas_id = $1)
           and not exists (select 1 from canvas_documents d where d.canvas_id = $1)`,
        [canvasId, subject],
      );
      if (result.rowCount !== 1) return false;
      log({ event: "canvas-released", canvasId, subject });
      return true;
    },
    async canvasExists(canvasId) {
      const result = await query(canvasId, "select 1 from canvases where canvas_id = $1", [
        canvasId,
      ]);
      return result.rowCount === 1;
    },
    async listAccess(canvasId) {
      const members = await query<{
        subject: string;
        email: string | null;
        role: Role;
        added_at: Date;
      }>(
        canvasId,
        `select subject, email, role, added_at from canvas_members
         where canvas_id = $1 order by added_at, subject`,
        [canvasId],
      );
      const invites = await query<{
        email: string;
        role: InviteRole;
        invited_by: string;
        invited_at: Date;
      }>(
        canvasId,
        `select email, role, invited_by, invited_at from canvas_invites
         where canvas_id = $1 order by invited_at, email`,
        [canvasId],
      );
      return {
        members: members.rows.map((row) => ({
          subject: row.subject,
          email: row.email,
          role: row.role,
          addedAt: row.added_at,
        })),
        invites: invites.rows.map((row) => ({
          email: row.email,
          role: row.role,
          invitedBy: row.invited_by,
          invitedAt: row.invited_at,
        })),
      };
    },
    async putInvite(canvasId, rawEmail, role, invitedBy, options = {}) {
      const email = rawEmail.toLowerCase();
      return transaction<PutInviteResult>(canvasId, async (client) => {
        // Lock the canvas row so a concurrent claim or removal cannot interleave.
        const canvas = await client.query(
          "select 1 from canvases where canvas_id = $1 for update",
          [canvasId],
        );
        if (canvas.rowCount !== 1) return { outcome: "not-found" };
        const member = await client.query<{ subject: string; role: Role }>(
          "select subject, role from canvas_members where canvas_id = $1 and email = $2",
          [canvasId, email],
        );
        const found = member.rows[0];
        if (found?.role === "owner") return { outcome: "is-owner" };
        if (options.onlyNew) {
          // The canvas row lock above keeps a concurrent invite from slipping in between.
          const invited = await client.query(
            "select 1 from canvas_invites where canvas_id = $1 and email = $2",
            [canvasId, email],
          );
          if (found || invited.rowCount === 1) return { outcome: "already-shared" };
        }
        if (found?.role === role) return { outcome: "unchanged", subject: found.subject };
        if (found) {
          await client.query(
            "update canvas_members set role = $3 where canvas_id = $1 and subject = $2",
            [canvasId, found.subject, role],
          );
          return { outcome: "role-changed", subject: found.subject };
        }
        await client.query(
          `insert into canvas_invites (canvas_id, email, role, invited_by) values ($1, $2, $3, $4)
           on conflict (canvas_id, email)
           do update set role = excluded.role, invited_by = excluded.invited_by,
                         invited_at = now()`,
          [canvasId, email, role, invitedBy],
        );
        return { outcome: "invited" };
      });
    },
    async deleteInvite(canvasId, email) {
      const result = await query(
        canvasId,
        "delete from canvas_invites where canvas_id = $1 and email = $2",
        [canvasId, email.toLowerCase()],
      );
      return result.rowCount === 1;
    },
    async removeMember(canvasId, subject) {
      const result = await query<{ role: Role }>(
        canvasId,
        `with target as (
           select role from canvas_members where canvas_id = $1 and subject = $2
         ), removed as (
           delete from canvas_members where canvas_id = $1 and subject = $2 and role <> 'owner'
           returning role
         )
         select role from target`,
        [canvasId, subject],
      );
      const role = result.rows[0]?.role;
      if (!role) return "not-found";
      return role === "owner" ? "is-owner" : "removed";
    },
    async handOver(from, heir) {
      const result = await transaction<HandOverResult>("team", async (client) => {
        const rows = await client.query<{ canvas_id: string; role: Role }>(
          "select canvas_id, role from canvas_members where subject = $1 order by canvas_id for update",
          [from],
        );
        const owned = rows.rows.filter((row) => row.role === "owner").map((row) => row.canvas_id);
        const left = rows.rows.filter((row) => row.role !== "owner").map((row) => row.canvas_id);
        if (!heir) {
          // With no heir, the person keeps the boards they own and leaves the rest (0000159).
          await client.query("delete from canvas_members where subject = $1 and role <> 'owner'", [from]);
          return { owned, left };
        }
        if (owned.length > 0) {
          // The heir's old row would clash with the owner row that moves to them.
          await client.query(
            "delete from canvas_members where canvas_id = any($1) and subject = $2",
            [owned, heir.subject],
          );
          await client.query(
            `update canvas_members set subject = $2, email = $3, added_at = now()
             where canvas_id = any($1) and subject = $4`,
            [owned, heir.subject, heir.email, from],
          );
          await client.query("update canvases set owner_subject = $2 where canvas_id = any($1)", [
            owned,
            heir.subject,
          ]);
        }
        await client.query("delete from canvas_members where subject = $1", [from]);
        return { owned, left };
      });
      log({ event: "boards-handed-over", from, to: heir?.subject ?? null, boards: result.owned.length });
      return result;
    },
    async ownedBoards(subject) {
      const result = await query<{ count: string }>(
        "team",
        "select count(*) from canvas_members where subject = $1 and role = 'owner'",
        [subject],
      );
      return Number(result.rows[0]?.count ?? 0);
    },
    async canvasesOf(user) {
      const result = await query<{ canvas_id: string; role: Role; created_at: Date; invited: boolean }>(
        "list",
        `select canvas_id, role, created_at, invited from (
           select m.canvas_id, m.role, c.created_at, false as invited
           from canvas_members m join canvases c on c.canvas_id = m.canvas_id
           where m.subject = $1
           union all
           select i.canvas_id, i.role, c.created_at, true as invited
           from canvas_invites i join canvases c on c.canvas_id = i.canvas_id
           where $2::text is not null and i.email = $2
             and not exists (
               select 1 from canvas_members held where held.canvas_id = i.canvas_id and held.subject = $1
             )
         ) openable
         order by created_at desc, canvas_id
         limit $3`,
        [user.subject, verifiedEmail(user), MAX_LISTED_CANVASES],
      );
      return result.rows.map((row) => ({
        canvasId: row.canvas_id,
        role: row.role,
        createdAt: row.created_at,
        invited: row.invited,
      }));
    },
  };
}
