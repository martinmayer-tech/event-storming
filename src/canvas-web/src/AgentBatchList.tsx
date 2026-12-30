import type { AgentBatchInfo } from "@event-storming/board-model";
import { useId } from "react";
import { batchWords } from "./agentBatches";
import { IconButton } from "./IconButton";
import "./agent-batch.css";

type AgentBatchListProps = {
  batches: readonly AgentBatchInfo[];
  /** The display name of an author subject such as `agent:{tokenId}`, or null when the page does not know it. */
  nameOf(author: string | undefined): string | null;
  /** True for an owner or an editor. A viewer sees each row and Show, with no Undo. */
  canEdit: boolean;
  /** Frames the batch's stickies in view. */
  onShow(info: AgentBatchInfo): void;
  /** Removes the whole batch, and puts back what it moved, as one step of the page's own undo. */
  onUndo(info: AgentBatchInfo, label: string): void;
};

/** The agent batches of the History panel, newest first, each with Show and Undo (ADR-0197, ADR-0202). */
export function AgentBatchList({ batches, nameOf, canEdit, onShow, onUndo }: AgentBatchListProps) {
  const headingId = useId();
  if (batches.length === 0) return null;
  return (
    <section className="agent-batches" aria-labelledby={headingId}>
      <h3 id={headingId} className="agent-batches-heading">
        Agent batches
      </h3>
      <ul aria-labelledby={headingId} className="agent-batch-list">
        {batches.map((info) => {
          const name = nameOf(info.author) ?? "An agent";
          const words = batchWords(info);
          const source = `${words.phrase} from ${nameOf(info.author) ?? "an agent"}`;
          return (
            <li key={info.batch} className="agent-batch-row">
              <p className="agent-batch-text">
                {name} {words.action}
              </p>
              {info.stickyIds.length > 0 && <IconButton icon="fit" label={`Show ${source}`} onClick={() => onShow(info)} />}
              {canEdit && (
                <button
                  type="button"
                  className="es-button es-button-small es-button-secondary"
                  aria-label={`Undo ${source}`}
                  onClick={() => onUndo(info, source)}
                >
                  Undo
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
