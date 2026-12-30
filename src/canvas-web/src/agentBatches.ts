import {
  CONNECTORS_ROOT,
  FRAMES_ROOT,
  LANES_ROOT,
  STICKIES_ROOT,
  listAgentBatches,
  type AgentBatchInfo,
} from "@event-storming/board-model";
import { useEffect, useState } from "react";
import type * as Y from "yjs";

function count(value: number, one: string, many: string): string {
  return value === 1 ? `1 ${one}` : `${value} ${many}`;
}

function joined(parts: string[]): string {
  if (parts.length <= 2) return parts.join(" and ");
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
}

/** What a batch added, such as "3 stickies, 2 lanes, and 6 connectors" (ADR-0197). */
export function batchSummary(info: Pick<AgentBatchInfo, "stickies" | "lanes" | "frames" | "connectors">): string {
  return joined(
    [
      info.stickies > 0 ? count(info.stickies, "sticky", "stickies") : "",
      info.lanes > 0 ? count(info.lanes, "lane", "lanes") : "",
      info.frames > 0 ? count(info.frames, "frame", "frames") : "",
      info.connectors > 0 ? count(info.connectors, "connector", "connectors") : "",
    ].filter(Boolean),
  );
}

/** What a batch moved, such as "21 stickies and 2 lanes" (ADR-0202). Empty when it moved nothing. */
export function movedSummary(info: Pick<AgentBatchInfo, "moved">): string {
  const moved = info.moved ?? { stickies: 0, lanes: 0, frames: 0 };
  return joined(
    [
      moved.stickies > 0 ? count(moved.stickies, "sticky", "stickies") : "",
      moved.lanes > 0 ? count(moved.lanes, "lane", "lanes") : "",
      moved.frames > 0 ? count(moved.frames, "frame", "frames") : "",
    ].filter(Boolean),
  );
}

/**
 * The row and label words of a batch (ADR-0197, ADR-0202). `action` follows the author's name, as in
 * "added 3 stickies and moved 2 lanes". `phrase` names the batch in the Show and Undo labels.
 */
export function batchWords(info: AgentBatchInfo): { action: string; phrase: string; addedOnly: boolean } {
  const added = batchSummary(info);
  const moved = movedSummary(info);
  if (moved === "") return { action: `added ${added}`, phrase: added, addedOnly: true };
  if (added === "") return { action: `moved ${moved}`, phrase: `${moved} moved`, addedOnly: false };
  return { action: `added ${added} and moved ${moved}`, phrase: `${added} added and ${moved} moved`, addedOnly: false };
}

/** The agent batches on the board, newest first. They follow every change to the four object roots. */
export function useAgentBatches(doc: Y.Doc): AgentBatchInfo[] {
  const [batches, setBatches] = useState(() => listAgentBatches(doc));
  useEffect(() => {
    const roots = [STICKIES_ROOT, LANES_ROOT, FRAMES_ROOT, CONNECTORS_ROOT].map((root) => doc.getMap(root));
    const refresh = () => setBatches(listAgentBatches(doc));
    refresh();
    for (const root of roots) root.observeDeep(refresh);
    return () => {
      for (const root of roots) root.unobserveDeep(refresh);
    };
  }, [doc]);
  return batches;
}
