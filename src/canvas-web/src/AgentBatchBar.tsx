import { keepBatch, undoBatch, type Sticky } from "@event-storming/board-model";
import { useMemo } from "react";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import "./agent-batch.css";

/** One pending agent batch: its id, the agent that wrote it, and its stickies in list order. */
export type PendingBatch = { batch: string; author: string | undefined; stickies: Sticky[]; newest: number };

/** The pending batches of a sticky list, newest first (ADR-0194). */
export function pendingBatches(stickies: readonly Sticky[]): PendingBatch[] {
  const byId = new Map<string, PendingBatch>();
  for (const sticky of stickies) {
    if (sticky.batch === undefined) continue;
    const entry = byId.get(sticky.batch);
    if (entry) {
      entry.stickies.push(sticky);
      entry.newest = Math.max(entry.newest, sticky.createdAt);
    } else {
      byId.set(sticky.batch, { batch: sticky.batch, author: sticky.author, stickies: [sticky], newest: sticky.createdAt });
    }
  }
  return Array.from(byId.values()).sort((a, b) => b.newest - a.newest);
}

function stickyCount(count: number): string {
  return count === 1 ? "1 sticky" : `${count} stickies`;
}

type AgentBatchBarProps = {
  doc: Y.Doc;
  stickies: readonly Sticky[];
  /** The display name of an author subject such as `agent:{tokenId}`, or null when the page does not know it. */
  nameOf(author: string | undefined): string | null;
  /**
   * True for an owner or an editor. A viewer sees each row's text without Keep or Undo, so the whole
   * board knows an agent's changes wait for review (ADR-0194).
   */
  canEdit: boolean;
  /** Runs the Undo write as one step of the page's own undo, so the page can bring the batch back. */
  runUndo(ids: readonly string[], write: () => void): void;
  /** Frames the batch's stickies in view. */
  onShow(stickies: readonly Sticky[]): void;
  /** Tells a screen reader the result through the page's polite live region. */
  announce(message: string): void;
};

/**
 * The bar that lets a person keep or undo an agent's batch of stickies as one step (ADR-0194). It shows
 * one row per pending batch, newest first. Keep clears the batch mark and Undo deletes the batch, each in
 * one Yjs transaction.
 */
export function AgentBatchBar({ doc, stickies, nameOf, canEdit, runUndo, onShow, announce }: AgentBatchBarProps) {
  const batches = useMemo(() => pendingBatches(stickies), [stickies]);
  if (batches.length === 0) return null;
  return (
    <section aria-label="Agent changes" className="agent-batch-bar board-float">
      <ul className="agent-batch-list">
        {batches.map((entry) => {
          const name = nameOf(entry.author) ?? "An agent";
          const count = stickyCount(entry.stickies.length);
          const source = `${count} from ${nameOf(entry.author) ?? "an agent"}`;
          const ids = entry.stickies.map((sticky) => sticky.id);
          return (
            <li key={entry.batch} className="agent-batch-row">
              <p className="agent-batch-text">
                {name} added {count}
              </p>
              <IconButton icon="fit" label={`Show ${source}`} onClick={() => onShow(entry.stickies)} />
              {canEdit && (
                <>
                  <button
                    type="button"
                    className="es-button es-button-small es-button-primary"
                    aria-label={`Keep ${source}`}
                    onClick={() => {
                      keepBatch(doc, entry.batch);
                      announce(`Kept ${source}`);
                    }}
                  >
                    Keep
                  </button>
                  <button
                    type="button"
                    className="es-button es-button-small es-button-secondary"
                    aria-label={`Undo ${source}`}
                    onClick={() => {
                      runUndo(ids, () => {
                        undoBatch(doc, entry.batch);
                      });
                      announce(`Removed ${source}`);
                    }}
                  >
                    Undo
                  </button>
                </>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
