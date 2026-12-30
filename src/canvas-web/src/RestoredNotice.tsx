import { useEffect, useRef, useState } from "react";
import { RESTORED_NOTICE, takeRestored } from "./restoreEpoch";

type RestoredNoticeProps = {
  canvasId: string;
  /** Tells a screen reader the notice through the page's polite live region. */
  announce(message: string): void;
};

/**
 * The notice after the page reloaded for a restore (ADR-0214). The session sets a flag in
 * sessionStorage before the reload, and the next load reads it once. The notice stays until the
 * person dismisses it, because they may have lost edits.
 */
export function RestoredNotice({ canvasId, announce }: RestoredNoticeProps) {
  const [shown, setShown] = useState(() => takeRestored(canvasId));
  const announceRef = useRef(announce);
  announceRef.current = announce;

  useEffect(() => {
    if (shown) announceRef.current(RESTORED_NOTICE);
    // Announce once, on the load that read the flag.
  }, []);

  if (!shown) return null;
  return (
    <div className="restored-notice board-notice board-float" data-testid="restored-notice">
      <p className="restored-notice-text">{RESTORED_NOTICE}</p>
      <button type="button" className="restored-notice-close" onClick={() => setShown(false)}>
        Dismiss
      </button>
    </div>
  );
}
