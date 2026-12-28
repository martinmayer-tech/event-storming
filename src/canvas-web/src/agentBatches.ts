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

/** What a batch added, such as "3 stickies, 2 lanes, and 6 connectors" (ADR-0197). */
export function batchSummary(info: Pick<AgentBatchInfo, "stickies" | "lanes" | "frames" | "connectors">): string {
  const parts = [
    info.stickies > 0 ? count(info.stickies, "sticky", "stickies") : "",
    info.lanes > 0 ? count(info.lanes, "lane", "lanes") : "",
    info.frames > 0 ? count(info.frames, "frame", "frames") : "",
    info.connectors > 0 ? count(info.connectors, "connector", "connectors") : "",
  ].filter(Boolean);
  if (parts.length <= 2) return parts.join(" and ");
  return `${parts.slice(0, -1).join(", ")}, and ${parts.at(-1)}`;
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
