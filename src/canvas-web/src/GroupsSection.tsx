import { useEffect, useId, useState } from "react";
import "./conversations.css";
import { ConversationApiError, type ChatPerson, type Conversation, type ConversationApi } from "./conversationApi";

/** The longest group name, as the server allows. */
const MAX_NAME = 40;

const ERRORS: Record<string, string> = {
  "name-taken": "This board has a group with that name. Choose another name.",
  "too-many-groups": "This board holds as many groups as it can. Delete one first.",
  "invalid-name": "Give the group a name of 1 to 40 characters.",
  "invalid-members": "Someone in the list no longer has access. Reload the list and try again.",
};

function errorText(error: unknown): string {
  if (error instanceof ConversationApiError && error.code && ERRORS[error.code]) return ERRORS[error.code]!;
  return "The group could not be saved. Try again.";
}

type GroupsSectionProps = {
  api: Pick<ConversationApi, "groups" | "people" | "createGroup" | "updateGroup" | "deleteGroup">;
  /** The owner's own id, so the owner can join their own groups. */
  me?: string | null;
  /** The owner's own name, for the member list. */
  myName?: string;
};

type Draft = { id: string | null; name: string; members: Set<string> };

/**
 * The fixed groups of a board, for its owner (ADR-0216), such as "Facilitators". The owner picks the
 * members from the people with access. The members chat and talk in the group, and nobody else reads it.
 */
export function GroupsSection({ api, me = null, myName = "You" }: GroupsSectionProps) {
  const headingId = useId();
  const formId = useId();
  const [groups, setGroups] = useState<Conversation[] | null>(null);
  const [people, setPeople] = useState<ChatPerson[]>([]);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState<string | null>(null);

  async function load(): Promise<void> {
    try {
      const [found, others] = await Promise.all([api.groups(), api.people()]);
      setGroups(found);
      setPeople(me ? [{ id: me, kind: "human", name: myName }, ...others] : others);
    } catch {
      setError("The groups could not load. Try again in a moment.");
    }
  }

  useEffect(() => {
    void load();
    // The section loads once when the Share panel opens.
  }, [api]);

  async function save(): Promise<void> {
    if (!draft) return;
    setBusy(true);
    setError(null);
    try {
      const members = [...draft.members];
      const saved = draft.id
        ? await api.updateGroup(draft.id, { name: draft.name, members })
        : await api.createGroup(draft.name, members);
      setNotice(draft.id ? `Group ${saved.name} saved` : `Group ${saved.name} made`);
      setDraft(null);
      await load();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  async function remove(group: Conversation): Promise<void> {
    setBusy(true);
    setError(null);
    setConfirming(null);
    try {
      await api.deleteGroup(group.id);
      setNotice(`Group ${group.name} deleted, with its messages`);
      await load();
    } catch (reason) {
      setError(errorText(reason));
    } finally {
      setBusy(false);
    }
  }

  function toggle(id: string): void {
    if (!draft) return;
    const members = new Set(draft.members);
    if (members.has(id)) members.delete(id);
    else members.add(id);
    setDraft({ ...draft, members });
  }

  return (
    <section className="share-agents share-groups" aria-labelledby={headingId} aria-busy={busy}>
      <h3 id={headingId} className="share-heading">
        Groups
      </h3>
      <p className="share-empty">
        Members of a group chat and talk together, and nobody else reads their messages. You can manage a group without being in it.
      </p>
      {error && <p role="alert">{error}</p>}
      <p className="share-notice" aria-live="polite">
        {notice}
      </p>
      {groups && groups.length === 0 && !draft && <p className="share-empty">This board has no group yet.</p>}
      {groups && groups.length > 0 && (
        <ul aria-label="Groups of this board" className="share-list">
          {groups.map((group) => (
            <li key={group.id} className="share-row">
              <span className="share-who">
                <span className="share-name">{group.name}</span>
                <span className="share-email">
                  {group.members.length === 0 ? "No members" : group.members.map((member) => member.name).join(", ")}
                </span>
              </span>
              <span className="share-group-actions">
                <button
                  type="button"
                  className="es-button"
                  disabled={busy}
                  aria-label={`Edit group ${group.name}`}
                  onClick={() => setDraft({ id: group.id, name: group.name, members: new Set(group.members.map((member) => member.id)) })}
                >
                  Edit
                </button>
                <button type="button" className="es-button" disabled={busy} aria-label={`Delete group ${group.name}`} onClick={() => setConfirming(group.id)}>
                  Delete
                </button>
              </span>
              {confirming === group.id && (
                <span className="share-group-confirm" role="group" aria-label={`Delete ${group.name}`}>
                  <span>{`Delete ${group.name} and all its messages? You can't undo this.`}</span>
                  <button type="button" className="es-button" disabled={busy} onClick={() => void remove(group)}>
                    Delete for good
                  </button>
                  <button type="button" className="es-button" disabled={busy} onClick={() => setConfirming(null)}>
                    Keep
                  </button>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      {!draft && (
        <button type="button" className="es-button" disabled={busy || groups === null} onClick={() => setDraft({ id: null, name: "", members: new Set() })}>
          New group
        </button>
      )}
      {draft && (
        <form
          className="share-group-form"
          aria-label={draft.id ? "Edit group" : "New group"}
          onSubmit={(event) => {
            event.preventDefault();
            void save();
          }}
        >
          <label htmlFor={`${formId}-name`}>Group name</label>
          <input
            id={`${formId}-name`}
            value={draft.name}
            maxLength={MAX_NAME}
            onChange={(event) => setDraft({ ...draft, name: event.target.value })}
          />
          <fieldset>
            <legend>Members</legend>
            {people.length === 0 && <p>Nobody else has access yet.</p>}
            {people.map((person) => (
              <label key={person.id} className="share-group-member">
                <input type="checkbox" checked={draft.members.has(person.id)} onChange={() => toggle(person.id)} />
                {person.kind === "agent" ? `${person.name} (agent)` : person.id === me ? `${person.name} (you)` : person.name}
              </label>
            ))}
          </fieldset>
          <div className="share-group-actions">
            <button type="submit" className="es-button" disabled={busy || draft.name.trim() === ""}>
              {draft.id ? "Save group" : "Make group"}
            </button>
            <button type="button" className="es-button" disabled={busy} onClick={() => setDraft(null)}>
              Cancel
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
