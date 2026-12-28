/** The props every section of the Workshop panel takes (ADR-0191). */
import type { Sticky } from "@event-storming/board-model";
import type * as Y from "yjs";
import type { SelfInfo } from "./session";
import type { WorkshopData } from "./workshopStore";

/** The follow-me state of this page: whom it follows, and the person's own choice to stop. */
export type FollowState = {
  /** The narrator's display name while follow-me runs and this page is not the narrator, or null. */
  narratorName: string | null;
  /** True while this page follows the narrator. */
  following: boolean;
  /** Stops following on this page only. */
  stop(): void;
  /** Follows the narrator again. */
  resume(): void;
};

export type WorkshopSectionProps = {
  doc: Y.Doc;
  data: WorkshopData;
  /** Who this page is. Null until the server's self message arrives. */
  self: SelfInfo | null;
  stickies: readonly Sticky[];
  /** True for a viewer, who changes nothing. */
  readOnly: boolean;
  /** Writes a line to the page's polite live region. */
  announce(message: string): void;
  follow: FollowState;
  /** Whether this page shows author names on stickies, a choice of each person. */
  showAuthors: boolean;
  onShowAuthors(show: boolean): void;
};

/** True for the owner, who runs the workshop. */
export function isFacilitator(self: SelfInfo | null): boolean {
  return self?.role === "owner";
}
