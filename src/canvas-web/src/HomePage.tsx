import { BOARD_TEMPLATES, MAX_CANVAS_NAME_LENGTH, normaliseCanvasName, FORMAT_LABELS } from "@event-storming/board-model";
import { useEffect, useId, useMemo, useRef, useState, type ReactNode } from "react";
import { AppHeader } from "./AppHeader";
import { versionText } from "./appVersion";
import type { CanvasEntry, CanvasListApi } from "./canvasListApi";
import { IconButton } from "./IconButton";
import { KindSwatch } from "./KindSwatch";
import { editableTitleProps, TitleEditor } from "./TitleEditor";
import "./templates.css";
import type { TeamApi } from "./teamApi";

/** The preview draws each kind at a fifth of its size on the board. */
const PREVIEW_SCALE = 0.2;

type Filter = "all" | "mine" | "shared";

const FILTERS: readonly { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "mine", label: "Owned by you" },
  { id: "shared", label: "Shared with you" },
];

const ROLE_LABELS: Record<CanvasEntry["role"], string> = {
  owner: "Owner",
  editor: "Editor",
  viewer: "Viewer",
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** The path that makes a new canvas and opens it. */
export const NEW_CANVAS_PATH = "/new";

/** The templates a new board can start from. New canvas already gives the blank board. */
const OFFERED_TEMPLATES = BOARD_TEMPLATES.filter((template) => template.id !== "blank");

/**
 * Says when a canvas last changed, as the Canvases artboard does: "Edited 2 minutes ago",
 * "Edited yesterday", "Edited last week", and a date after two weeks.
 */
export function editedLabel(changedAt: string, now: Date): string {
  const then = new Date(changedAt);
  const elapsed = Math.max(0, now.getTime() - then.getTime());
  const minutes = Math.floor(elapsed / 60_000);
  if (minutes < 1) return "Edited just now";
  if (minutes < 60) return `Edited ${minutes} ${minutes === 1 ? "minute" : "minutes"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Edited ${hours} ${hours === 1 ? "hour" : "hours"} ago`;
  const days = Math.floor(elapsed / DAY_MS);
  if (days < 2) return "Edited yesterday";
  if (days < 7) return `Edited ${days} days ago`;
  if (days < 14) return "Edited last week";
  return `Edited ${then.toISOString().slice(0, 10)}`;
}

function emptyMessage(filter: Filter, query: string, total: number): ReactNode {
  if (query !== "" && total > 0) return `No canvas matches “${query}”.`;
  if (filter === "shared") return "Nobody has shared a canvas with you yet. When someone does, it shows here.";
  if (filter === "mine") {
    return (
      <>
        You own no canvases yet. Select <strong>New canvas</strong> to start one.
      </>
    );
  }
  return (
    <>
      You have no canvases yet. Select <strong>New canvas</strong> to start one, or ask someone to share theirs.
    </>
  );
}

export interface HomePageProps {
  api: CanvasListApi;
  /** The account controls in the header, such as the user menu. */
  account?: ReactNode;
  /** The clock for the change times. Defaults to the browser clock. */
  now?: () => Date;
  /** Tells whether the person is a board guest, who gets no New canvas button (ADR-0231). */
  teamApi?: Pick<TeamApi, "me">;
}

/** The home page: the canvases the person can open, and a button for a new one (ADR-0181). */
export function HomePage({ api, account, now = () => new Date(), teamApi }: HomePageProps) {
  const [entries, setEntries] = useState<CanvasEntry[] | null>(null);
  const [guest, setGuest] = useState(false);

  useEffect(() => {
    let live = true;
    // A refusal or a server without team features shows the button, and the server decides.
    teamApi?.me().then(
      (person) => {
        if (live) setGuest(person.role === "guest");
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [teamApi]);
  const [failed, setFailed] = useState(false);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [renameFailed, setRenameFailed] = useState(false);

  useEffect(() => {
    let live = true;
    api.list().then(
      (listed) => {
        if (live) setEntries(listed);
      },
      () => {
        if (live) setFailed(true);
      },
    );
    return () => {
      live = false;
    };
  }, [api]);

  useEffect(() => {
    document.title = "Your canvases · Event Storming";
  }, []);

  const shown = useMemo(() => {
    const wanted = query.trim().toLocaleLowerCase();
    return (entries ?? []).filter(
      (entry) =>
        (filter === "all" || (filter === "mine") === (entry.role === "owner")) &&
        (wanted === "" || entry.name.toLocaleLowerCase().includes(wanted)),
    );
  }, [entries, filter, query]);

  /** Shows the new name at once, and puts the old one back if the server refuses it. */
  function rename(canvasId: string, previous: string, next: string): void {
    const put = (name: string) =>
      setEntries((current) => current?.map((item) => (item.canvasId === canvasId ? { ...item, name } : item)) ?? null);
    put(next);
    setRenameFailed(false);
    api.rename(canvasId, next).then(put, () => {
      put(previous);
      setRenameFailed(true);
    });
  }

  const clock = now();
  const count = `${shown.length} ${shown.length === 1 ? "canvas" : "canvases"}`;

  return (
    <div className="app-shell">
      <AppHeader>{account}</AppHeader>
      <main className="app-main home-page">
        <div className="home-top">
          <h1>Your canvases</h1>
          {!guest && (
            <a className="es-button es-button-primary" href={NEW_CANVAS_PATH}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true" focusable="false">
                <path d="M12 5v14M5 12h14" />
              </svg>
              New canvas
            </a>
          )}
        </div>
        {guest && <p className="app-intro">You’re a board guest. You open the canvases that people share with you.</p>}

        {!guest && (
          <section className="home-templates" aria-labelledby="home-templates-heading">
            <h2 id="home-templates-heading">Start from a template</h2>
            <ul className="home-template-list" aria-label="Templates">
              {OFFERED_TEMPLATES.map((template) => (
                <li key={template.id}>
                  <a className="home-template" href={`${NEW_CANVAS_PATH}?template=${encodeURIComponent(template.id)}`}>
                    <span className="home-template-name">{template.name}</span>{" "}
                    <span className="home-template-description">{template.description}</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}

        <div className="home-tools">
          <div role="group" aria-label="Show" className="es-segmented">
            {FILTERS.map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={filter === option.id}
                onClick={() => setFilter(option.id)}
              >
                {option.label}
              </button>
            ))}
          </div>
          <label htmlFor="home-search" className="visually-hidden">
            Search canvases
          </label>
          <input
            id="home-search"
            className="es-input home-search"
            type="search"
            placeholder="Search canvases"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>

        {failed && (
          <p role="alert" className="home-message">
            Your canvases could not load. Reload the page to try again.
          </p>
        )}
        {renameFailed && (
          <p role="alert" className="home-message">
            The canvas name did not change. Try again.
          </p>
        )}
        {!failed && entries === null && (
          <p role="status" className="home-message">
            Loading your canvases
          </p>
        )}
        {entries !== null && (
          <>
            <p role="status" className="visually-hidden">
              {count}
            </p>
            {shown.length === 0 ? (
              <p className="home-message">{emptyMessage(filter, query.trim(), entries.length)}</p>
            ) : (
              <ul className="home-grid" aria-label="Canvases">
                {shown.map((entry) => (
                  <HomeCard key={entry.canvasId} entry={entry} clock={clock} onRename={rename} />
                ))}
              </ul>
            )}
          </>
        )}
      </main>
      {/* The product version and commit of this page (0000213). */}
      <footer className="app-version">{versionText()}</footer>
    </div>
  );
}

const NAME_HELP = `Use 1 to ${MAX_CANVAS_NAME_LENGTH} characters, with no line breaks or control characters.`;

type HomeCardProps = {
  entry: CanvasEntry;
  clock: Date;
  onRename(canvasId: string, previous: string, next: string): void;
};

/**
 * One canvas card (ADR-0181). A press anywhere on the card opens the canvas, except on the name of
 * a canvas the person may rename, which turns into a field in place (ADR-0185). The link covers the
 * card, and the name and the pencil sit above it. A viewer, or a pending invite, gets no rename.
 */
function HomeCard({ entry, clock, onRename }: HomeCardProps) {
  const [editing, setEditing] = useState(false);
  const renameButton = useRef<HTMLButtonElement>(null);
  const focusRename = useRef(false);
  const nameId = useId();
  const metaId = useId();
  const editable = entry.role !== "viewer" && !entry.invited;

  useEffect(() => {
    if (!editing && focusRename.current) {
      focusRename.current = false;
      renameButton.current?.focus();
    }
  }, [editing]);

  return (
    <li className="home-card">
      <a className="home-card-link" href={`/c/${encodeURIComponent(entry.canvasId)}`} aria-labelledby={`${nameId} ${metaId}`}>
        <span className="home-preview" aria-hidden="true">
          {entry.preview.map((kind, index) => (
            <KindSwatch key={index} kind={kind} scale={PREVIEW_SCALE} outlineOpacity={0.35} />
          ))}
        </span>
      </a>
      {/* The link reads the name from here, so it keeps it while the field is open. */}
      <span id={nameId} hidden>
        {entry.name}
      </span>
      <span className="home-card-body">
        <span className="home-card-title">
          {editing ? (
            <TitleEditor
              initial={entry.name}
              formLabel={`Rename ${entry.name}`}
              fieldLabel="Canvas name"
              help={NAME_HELP}
              maxLength={MAX_CANVAS_NAME_LENGTH * 2}
              normalise={normaliseCanvasName}
              onSave={(next) => onRename(entry.canvasId, entry.name, next)}
              onClose={(returnFocus) => {
                focusRename.current = returnFocus;
                setEditing(false);
              }}
              className="home-card-form"
            />
          ) : (
            <span
              {...editableTitleProps({ editable, onEdit: () => setEditing(true) })}
              aria-hidden="true"
            >
              <span className="home-card-name">{entry.name}</span>
            </span>
          )}
          {editable && !editing && (
            <IconButton ref={renameButton} icon="pencil" label={`Rename ${entry.name}`} onClick={() => setEditing(true)} />
          )}
        </span>
        <span className="home-card-meta" id={metaId} aria-hidden="true">
          {/* The spaces keep the words apart in the link's name. The flex layout drops them. */}
          <span className="es-badge es-badge-outline">{ROLE_LABELS[entry.role]}</span>{" "}
          {entry.invited && <span className="es-badge es-badge-accent">Invited</span>}{" "}
          <span className="home-card-when">
            <span className="home-card-format">{FORMAT_LABELS[entry.format]}</span>{" "}
            <span aria-hidden="true">·</span>{" "}
            <time dateTime={entry.changedAt}>{editedLabel(entry.changedAt, clock)}</time>
          </span>
        </span>
      </span>
    </li>
  );
}
