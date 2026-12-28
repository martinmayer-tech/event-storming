import { MAX_CANVAS_NAME_LENGTH, normaliseObjectName, type Frame, type Lane } from "@event-storming/board-model";
import { memo, useId, useState } from "react";
import { IconButton } from "./IconButton";
import { SidePanel } from "./SidePanel";
import { TitleEditor } from "./TitleEditor";
import { usePanelFocus } from "./usePanelFocus";

type StructurePanelProps = {
  lanes: readonly Lane[];
  frames: readonly Frame[];
  readOnly: boolean;
  onRenameLane(id: string, name: string): void;
  onRenameFrame(id: string, name: string): void;
  onGoToLane(lane: Lane): void;
  onGoToFrame(frame: Frame): void;
  onDeleteLane(id: string): void;
  onDeleteFrame(id: string): void;
  /** Places the board on a clean grid as one undo step (ADR-0197). Without it the panel offers no Tidy up. */
  onTidyUp?(): void;
};

type Row = { id: string; name: string; kind: "lane" | "frame" };

const HELP = `Use 1 to ${MAX_CANVAS_NAME_LENGTH} characters, with no line break.`;

/**
 * A dock button that opens the lanes and frames of the board (ADR-0190). Each row renames its entry in
 * place, centres the view on it, or deletes it. An editor's Tidy up lines up the whole board (ADR-0197). A viewer
 * reads the lists and jumps, and changes nothing.
 */
export const StructurePanel = memo(function StructurePanel(props: StructurePanelProps) {
  const { lanes, frames, readOnly } = props;
  const panelId = useId();
  const headingId = useId();
  const [open, setOpen] = useState(false);
  const [renaming, setRenaming] = useState<string | null>(null);
  const focus = usePanelFocus(open, () => setOpen(false));

  function renderRows(rows: readonly Row[], label: string, empty: string) {
    return (
      <>
        <h3>{label}</h3>
        {rows.length === 0 && <p>{empty}</p>}
        <ul aria-label={label} className="structure-list">
          {rows.map((row) => (
            <li key={row.id}>
              {renaming === row.id ? (
                <TitleEditor
                  initial={row.name}
                  formLabel={`Rename ${row.kind}`}
                  fieldLabel={row.kind === "lane" ? "Lane name" : "Frame name"}
                  help={HELP}
                  maxLength={MAX_CANVAS_NAME_LENGTH * 2}
                  normalise={normaliseObjectName}
                  onSave={(name) => (row.kind === "lane" ? props.onRenameLane(row.id, name) : props.onRenameFrame(row.id, name))}
                  onClose={() => setRenaming(null)}
                />
              ) : (
                <span className="structure-name">{row.name}</span>
              )}
              <IconButton
                icon="fit"
                label={`Go to ${row.kind} ${row.name}`}
                onClick={() => {
                  if (row.kind === "lane") {
                    const lane = lanes.find((entry) => entry.id === row.id);
                    if (lane) props.onGoToLane(lane);
                  } else {
                    const frame = frames.find((entry) => entry.id === row.id);
                    if (frame) props.onGoToFrame(frame);
                  }
                }}
              />
              {!readOnly && (
                <>
                  <IconButton icon="pencil" label={`Rename ${row.kind} ${row.name}`} onClick={() => setRenaming(row.id)} />
                  <IconButton
                    icon="bin"
                    tone="danger"
                    label={`Delete ${row.kind} ${row.name}`}
                    onClick={() => (row.kind === "lane" ? props.onDeleteLane(row.id) : props.onDeleteFrame(row.id))}
                  />
                </>
              )}
            </li>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className="structure">
      <button
        ref={focus.toggle}
        type="button"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((value) => !value)}
      >
        Structure
      </button>
      {open && (
        <SidePanel onClose={focus.dismiss}>
          <section id={panelId} aria-labelledby={headingId} className="structure-panel" onKeyDown={focus.handleKeyDown}>
            <h2 id={headingId} ref={focus.heading} tabIndex={-1}>
              Structure
            </h2>
            {!readOnly && props.onTidyUp && (
              <p className="structure-tidy">
                <button type="button" onClick={props.onTidyUp}>
                  Tidy up
                </button>
                <span>Lines up events, lanes, and frames on a grid. Undo puts them back.</span>
              </p>
            )}
            {renderRows(
              lanes.map((lane) => ({ id: lane.id, name: lane.name, kind: "lane" as const })),
              "Lanes",
              "No lanes yet. Add one from the tool rail.",
            )}
            {renderRows(
              frames.map((frame) => ({ id: frame.id, name: frame.name, kind: "frame" as const })),
              "Frames",
              "No frames yet. Add one from the tool rail.",
            )}
          </section>
        </SidePanel>
      )}
    </div>
  );
});
