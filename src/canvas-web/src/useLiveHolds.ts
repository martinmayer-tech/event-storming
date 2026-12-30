import { useEffect, useState } from "react";
import type { SelfInfo } from "./session";
import { PEER_SWEEP_MS, holdsKey, remoteHolds, type OwnEdit, type PeerSource, type RemoteHold } from "./livePeers";

const NO_HOLDS: ReadonlyMap<string, RemoteHold> = new Map();

/** The part of a session the holds read. */
export interface HoldSource extends PeerSource {
  ownEdit?(): OwnEdit | null;
}

/**
 * The stickies that other people hold, by lower-case id (ADR-0209). The page renders again only when
 * a hold starts, ends, or changes hands, never on a cursor move. A sweep once a second ends a lock
 * whose page went quiet.
 */
export function useLiveHolds(session: HoldSource, self: SelfInfo | null): ReadonlyMap<string, RemoteHold> {
  const [holds, setHolds] = useState<ReadonlyMap<string, RemoteHold>>(NO_HOLDS);
  useEffect(() => {
    if (!session.onPeers || !session.peers) return;
    let key = "";
    const user = { id: self?.id ?? "", name: self?.name ?? "" };
    const read = () => {
      const next = remoteHolds(session.peers?.().values() ?? [], session.ownEdit?.() ?? null, Date.now(), user);
      const nextKey = holdsKey(next);
      if (nextKey === key) return;
      key = nextKey;
      setHolds(next.size === 0 ? NO_HOLDS : next);
    };
    const stop = session.onPeers(read);
    const sweep = setInterval(read, PEER_SWEEP_MS);
    read();
    return () => {
      stop();
      clearInterval(sweep);
    };
  }, [session, self?.id, self?.name]);
  return holds;
}
