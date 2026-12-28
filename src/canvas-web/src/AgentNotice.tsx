import type { AgentBatchInfo } from "@event-storming/board-model";
import { useEffect, useRef, useState } from "react";
import { batchSummary } from "./agentBatches";
import "./agent-batch.css";

/** How long the notice stays before it goes, with no click. */
export const AGENT_NOTICE_MS = 5000;
/**
 * A batch older than this when it reaches the page came with the board, as on the first sync after the
 * page opened. It shows no notice.
 */
const NEW_BATCH_WINDOW_MS = 2 * 60_000;

type AgentNoticeProps = {
  batches: readonly AgentBatchInfo[];
  /** The display name of an author subject such as `agent:{tokenId}`, or null when the page does not know it. */
  nameOf(author: string | undefined): string | null;
  /** Tells a screen reader the notice through the page's polite live region. */
  announce(message: string): void;
};

/**
 * A short notice that an agent changed the board (ADR-0197). It shows when a batch the page has not seen
 * arrives, and it fades with no click. It holds no control and never takes focus. Batches already on the
 * board when the page opens show no notice.
 */
export function AgentNotice({ batches, nameOf, announce }: AgentNoticeProps) {
  const seen = useRef<Set<string> | null>(null);
  const [notice, setNotice] = useState<{ batch: string; text: string } | null>(null);
  const nameRef = useRef(nameOf);
  nameRef.current = nameOf;
  const announceRef = useRef(announce);
  announceRef.current = announce;

  useEffect(() => {
    if (seen.current === null) {
      seen.current = new Set(batches.map((info) => info.batch));
      return;
    }
    const known = seen.current;
    // The list runs newest first, so the first unseen batch is the newest.
    const fresh = batches.filter((info) => !known.has(info.batch));
    for (const info of fresh) known.add(info.batch);
    const newest = fresh.find((info) => Date.now() - info.newest < NEW_BATCH_WINDOW_MS);
    if (!newest) return;
    const text = `${nameRef.current(newest.author) ?? "An agent"} added ${batchSummary(newest)}`;
    setNotice({ batch: newest.batch, text });
    announceRef.current(text);
  }, [batches]);

  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(() => setNotice(null), AGENT_NOTICE_MS);
    return () => clearTimeout(timer);
  }, [notice]);

  if (notice === null) return null;
  return (
    <div key={notice.batch} className="agent-notice board-float">
      <p className="agent-notice-text">{notice.text}</p>
    </div>
  );
}
