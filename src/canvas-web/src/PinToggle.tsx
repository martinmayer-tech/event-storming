/** The interest pin toggle of a sticky's edit menu (ADR-0191). */
import { togglePin, type Sticky } from "@event-storming/board-model";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import type { SelfInfo } from "./session";
import type { WorkshopData } from "./workshopStore";

/**
 * Pins the person's interest on the selected sticky, or removes the pin. A viewer, or a page that
 * does not yet know who it is, sees no toggle.
 */
export function PinToggle(props: { doc: Y.Doc; sticky: Sticky; self: SelfInfo | null; data: WorkshopData; announce(message: string): void }) {
  const { doc, sticky, self, data, announce } = props;
  if (!self || self.role === "viewer") return null;
  const pinned = (data.pins.get(self.id) ?? []).includes(sticky.id);
  const name = sticky.text.trim() || "this sticky";
  return (
    <IconButton
      icon="pin"
      label="Pin my interest"
      aria-pressed={pinned}
      className={pinned ? "pin-toggle pin-toggle-on" : "pin-toggle"}
      onClick={() => {
        const now = togglePin(doc, self.id, sticky.id);
        announce(now ? `Pinned your interest on ${name}` : `Removed your pin from ${name}`);
      }}
    />
  );
}
