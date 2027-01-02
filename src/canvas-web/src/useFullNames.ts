import { useEffect, useState } from "react";
import type { SelfInfo } from "./session";
import type { PeerSource } from "./livePeers";

const NO_NAMES: ReadonlyMap<string, string> = new Map();

/** The full names this page knows, by subject: its own and those of the peers on the board. */
export function fullNamesOf(peers: Iterable<{ user: { id: string; fullName?: string } }>, self: Pick<SelfInfo, "id" | "fullName"> | null): Map<string, string> {
  const names = new Map<string, string>();
  for (const { user } of peers) if (user.fullName) names.set(user.id, user.fullName);
  if (self?.fullName) names.set(self.id, self.fullName);
  return names;
}

/**
 * The full names for the avatar tooltip (ADR-0239). The server stamps each on the awareness of a
 * person, so the page knows the full names of the people on the board now. The page renders again
 * only when a name comes or goes, never on a cursor move.
 */
export function useFullNames(session: PeerSource, self: SelfInfo | null): ReadonlyMap<string, string> {
  const [names, setNames] = useState<ReadonlyMap<string, string>>(NO_NAMES);
  useEffect(() => {
    let key = "";
    const read = () => {
      const next = fullNamesOf(session.peers?.().values() ?? [], self);
      const nextKey = [...next].sort(([a], [b]) => (a < b ? -1 : 1)).map(([id, name]) => `${id}\u0000${name}`).join("\u0001");
      if (nextKey === key) return;
      key = nextKey;
      setNames(next.size === 0 ? NO_NAMES : next);
    };
    const stop = session.onPeers?.(read);
    read();
    return () => stop?.();
  }, [session, self]);
  return names;
}
