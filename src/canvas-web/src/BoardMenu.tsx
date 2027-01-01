import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import type * as Y from "yjs";
import { versionText } from "./appVersion";
import type { AuthSession } from "./auth";
import { useCanvasJson } from "./CanvasJsonControls";
import { FORMAT_LABELS, formatOf } from "@event-storming/board-model";
import { ExportImageDialog, type ExportSource } from "./ExportImageDialog";
import { ExportPdfDialog } from "./ExportPdfDialog";
import { ExportReportDialog } from "./ExportReportDialog";
import type { TeamApi, TeamRole } from "./teamApi";

export interface BoardMenuProps {
  doc: Y.Doc;
  canvasId: string;
  /** A viewer exports but never imports. */
  readOnly: boolean;
  /** The signed-in person. Without it the menu offers the canvas file only. */
  session?: AuthSession;
  /** Asks for the caller's team role. Owners and Admins get a Team link (ADR-0171). */
  teamApi?: TeamApi;
  /** False on a refused board, whose canvas the person cannot read, so the menu has no canvas file. */
  canvasFile?: boolean;
  /**
   * Reads the board, the selection, and the view for Export image (ADR-0203), Export PDF, and Export report
   * (ADR-0208). Without it the menu offers none of them.
   */
  imageSource?: () => ExportSource;
}

const ROLE_LABELS: Record<TeamRole, string> = { owner: "Owner", admin: "Admin", member: "Member", guest: "Board guest" };

/** Up to two letters of the username for the round menu button. */
function initials(username: string): string {
  const parts = username.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const letters = parts.length > 1 ? `${parts[0]![0]}${parts[1]![0]}` : username.slice(0, 2);
  return letters.toUpperCase() || "?";
}

/**
 * The user menu of the board top bar (ADR-0183): Your account, Team for Owners and Admins, Export JSON,
 * Export image (ADR-0203), Export PDF and Export report (ADR-0208), Import JSON for editors, and Sign out. It is a disclosure of links and buttons. Escape or a click
 * outside closes it, and focus goes back to its button.
 */
export function BoardMenu({ doc, canvasId, readOnly, session, teamApi, canvasFile = true, imageSource }: BoardMenuProps) {
  const [exporting, setExporting] = useState<{ kind: "image" | "pdf" | "report"; source: ExportSource } | null>(null);
  const [open, setOpen] = useState(false);
  const [role, setRole] = useState<TeamRole | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [failed, setFailed] = useState(false);
  const json = useCanvasJson({ doc, canvasId, readOnly });
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const popupId = useId();

  useEffect(() => {
    if (!teamApi) return;
    let live = true;
    // A refusal or a server without team features shows no role and no Team link.
    teamApi.me().then(
      (me) => {
        if (live) setRole(me.role);
      },
      () => undefined,
    );
    return () => {
      live = false;
    };
  }, [teamApi]);

  // A press outside the menu closes it and leaves focus where the press put it.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    return () => document.removeEventListener("pointerdown", onPointerDown);
  }, [open]);

  function close(): void {
    setOpen(false);
    trigger.current?.focus();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape" && open) {
      event.preventDefault();
      event.stopPropagation();
      close();
    }
  }

  // A failed sign-out shows an alert and enables the button for a retry (ADR-0062).
  async function signOut(): Promise<void> {
    if (!session) return;
    setSigningOut(true);
    setFailed(false);
    try {
      await session.signOut();
    } catch {
      setFailed(true);
      setSigningOut(false);
    }
  }

  const manager = role === "owner" || role === "admin";
  const username = session?.username ?? "";
  return (
    <div ref={root} className="board-menu" data-testid="user-menu" onKeyDown={handleKeyDown}>
      <button
        ref={trigger}
        type="button"
        className="board-menu-button"
        aria-expanded={open}
        aria-controls={open ? popupId : undefined}
        onClick={() => setOpen((shown) => !shown)}
      >
        <span aria-hidden="true">{initials(username)}</span>
        <span className="visually-hidden">Your menu{username ? `, ${username}` : ""}</span>
      </button>
      {open && (
        <div id={popupId} className="board-menu-popup">
          {session && (
            <div className="board-menu-who">
              <span className="board-menu-name">{username}</span>
              {role && <span className="board-menu-role">{ROLE_LABELS[role]}</span>}
            </div>
          )}
          {session && (
            <nav aria-label="Account" className="board-menu-group">
              <a href="/account">Your account</a>
              {manager && <a href="/team">Team</a>}
            </nav>
          )}
          {canvasFile && (
            <div role="group" aria-label="Canvas file" className="board-menu-group board-menu-files">
              <button
                type="button"
                onClick={() => {
                  json.exportJson();
                  close();
                }}
              >
                Export JSON
              </button>
              {imageSource && (
                <button
                  type="button"
                  onClick={() => {
                    setExporting({ kind: "image", source: imageSource() });
                    close();
                  }}
                >
                  Export image
                </button>
              )}
              {imageSource && (
                <button
                  type="button"
                  onClick={() => {
                    setExporting({ kind: "pdf", source: imageSource() });
                    close();
                  }}
                >
                  Export PDF
                </button>
              )}
              {imageSource && (
                <button
                  type="button"
                  onClick={() => {
                    setExporting({ kind: "report", source: imageSource() });
                    close();
                  }}
                >
                  Export report
                </button>
              )}
              {!readOnly && (
                <button
                  type="button"
                  onClick={() => {
                    json.chooseFile();
                    close();
                  }}
                >
                  Import JSON
                </button>
              )}
            </div>
          )}
          {session && (
            <div className="board-menu-group">
              <button type="button" disabled={signingOut} onClick={() => void signOut()}>
                {signingOut ? "Signing out" : "Sign out"}
              </button>
            </div>
          )}
          {/* The product version and commit of this page, one click from every board (0000213). */}
          <p className="board-menu-version">{versionText()}</p>
        </div>
      )}
      {json.input}
      {exporting?.kind === "image" && <ExportImageDialog source={exporting.source} onClose={() => setExporting(null)} />}
      {exporting?.kind === "pdf" && (
        <ExportPdfDialog source={exporting.source} formatLabel={FORMAT_LABELS[formatOf(doc)]} onClose={() => setExporting(null)} />
      )}
      {exporting?.kind === "report" && <ExportReportDialog doc={doc} input={exporting.source.input} onClose={() => setExporting(null)} />}
      <div className="board-menu-messages">
        {json.messages}
        {failed && (
          <p role="alert" className="user-menu-message">
            Sign-out did not finish. Try again.
          </p>
        )}
      </div>
    </div>
  );
}
