/**
 * The Workshop dock button and its panel (ADR-0191). The panel holds the facilitator controls, the
 * vote controls, the walk-through progress, the people, and the wrap-up check of ADR-0193. Each section lives in a file of its own.
 */
import { memo, useId, useState } from "react";
import { FacilitatorControls } from "./FacilitatorControls";
import { PeopleSection } from "./PeopleSection";
import { ProgressSection } from "./ProgressSection";
import { SidePanel } from "./SidePanel";
import { usePanelFocus } from "./usePanelFocus";
import { VoteControls } from "./VoteControls";
import { WrapUpSection } from "./WrapUpSection";
import type { WorkshopSectionProps } from "./workshopSection";

export const WorkshopPanel = memo(function WorkshopPanel(props: WorkshopSectionProps) {
  const panelId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const focus = usePanelFocus(open, () => setOpen(false));
  return (
    <div className="workshop">
      <button
        ref={focus.toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Workshop
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
          <section id={panelId} aria-labelledby={headingId} className="workshop-panel" onKeyDown={focus.handleKeyDown}>
            <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
              Workshop
            </h2>
            <FacilitatorControls {...props} />
            <VoteControls {...props} />
            <ProgressSection {...props} />
            <PeopleSection {...props} />
            <WrapUpSection {...props} />
          </section>
        </SidePanel>
      )}
    </div>
  );
});
