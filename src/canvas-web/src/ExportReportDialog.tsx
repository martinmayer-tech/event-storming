/**
 * The Export report dialog of the board menu (ADR-0208). A person saves the wrap-up report as Markdown,
 * with a picture of the board inside it, or every sticky as CSV for a spreadsheet or a tracker.
 */
import { buildBoardReport, reportCsv, reportMarkdown } from "@event-storming/board-model";
import { imageArea, DEFAULT_IMAGE_INCLUDE, type BoardImageInput } from "@event-storming/board-model/image";
import { useId, useRef, useState, type KeyboardEvent } from "react";
import type * as Y from "yjs";
import { dialogKeys, downloadBlob, useDialogFocus } from "./ExportImageDialog";
import { exportBoardImage, imageFileName } from "./boardImageExport";

export type ReportFormat = "markdown" | "csv";

/** The longest side of the board picture in a report, in pixels, so the file stays a few megabytes. */
export const REPORT_IMAGE_SIDE = 3000;

/** Makes the board picture of a report, as a data URL, so the Markdown stays one file. A test passes its own. */
export type MakeReportImage = (input: BoardImageInput) => Promise<string>;

export const reportImageFromBoard: MakeReportImage = async (input) => {
  const area = imageArea(input, { kind: "board" }, DEFAULT_IMAGE_INCLUDE).box;
  const scale = Math.min(1, REPORT_IMAGE_SIDE / Math.max(area.width, area.height));
  const image = await exportBoardImage(input, { format: "png", scale });
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("The board picture did not finish."));
    reader.readAsDataURL(image.blob);
  });
};

/** Builds the report file of a board: Markdown, or CSV with a byte order mark so spreadsheets read UTF-8. */
export async function exportBoardReport(
  doc: Y.Doc,
  options: { format: ReportFormat; image: boolean; input: BoardImageInput },
  makeImage: MakeReportImage = reportImageFromBoard,
): Promise<{ blob: Blob; fileName: string }> {
  const report = buildBoardReport(doc);
  const base = imageFileName(report.name, "svg").replace(/\.svg$/, "");
  if (options.format === "csv") {
    return { blob: new Blob([`\uFEFF${reportCsv(report)}`], { type: "text/csv;charset=utf-8" }), fileName: `${base}-stickies.csv` };
  }
  const image = options.image ? { src: await makeImage(options.input), alt: report.name } : undefined;
  return { blob: new Blob([reportMarkdown(report, { image })], { type: "text/markdown;charset=utf-8" }), fileName: `${base}-report.md` };
}

export type ExportReportDialogProps = {
  doc: Y.Doc;
  input: BoardImageInput;
  onClose: () => void;
  makeImage?: MakeReportImage;
  save?: (blob: Blob, fileName: string) => void;
};

export function ExportReportDialog({ doc, input, onClose, makeImage, save = downloadBlob }: ExportReportDialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [format, setFormat] = useState<ReportFormat>("markdown");
  const [image, setImage] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useDialogFocus(box);

  async function runExport(): Promise<void> {
    setError(null);
    setBusy(true);
    try {
      const file = await exportBoardReport(doc, { format, image, input }, makeImage);
      save(file.blob, file.fileName);
      onClose();
    } catch {
      setBusy(false);
      setError("The export did not finish. Try again.");
    }
  }

  return (
    <>
      <div className="es-scrim" aria-hidden="true" />
      <div
        ref={box}
        className="es-dialog export-image-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => dialogKeys(event, box.current, busy ? null : onClose)}
      >
        <h2 id={titleId}>Export report</h2>
        <fieldset className="es-choices">
          <legend>Format</legend>
          <label className="es-choice">
            <input type="radio" name="report-format" checked={format === "markdown"} onChange={() => setFormat("markdown")} />
            Markdown report
          </label>
          <label className="es-choice">
            <input type="radio" name="report-format" checked={format === "csv"} onChange={() => setFormat("csv")} />
            CSV of every sticky
          </label>
        </fieldset>
        {format === "markdown" ? (
          <>
            <label className="export-image-part">
              <input type="checkbox" checked={image} onChange={(event) => setImage(event.target.checked)} />
              Include a picture of the board
            </label>
            <p className="es-help">
              The report lists the timeline by lane, the pivotal events and the phases between them, the hotspots and opportunities with their
              events, the vote results, the reactions, and the glossary. It also shows the format guide and the wrap-up check.
            </p>
          </>
        ) : (
          <p className="es-help">
            One row per sticky, with its kind, text, note, lane, frame, author, event, flags, votes, and reactions. Spreadsheets and trackers
            read it.
          </p>
        )}
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        <p role="status" className="visually-hidden">
          {busy ? "Exporting the report" : ""}
        </p>
        <div className="es-dialog-actions">
          <button type="button" className="es-button es-button-secondary" disabled={busy} onClick={onClose}>
            Cancel
          </button>
          <button type="button" className="es-button es-button-primary" disabled={busy} onClick={() => void runExport()}>
            {busy ? "Exporting" : "Export"}
          </button>
        </div>
      </div>
    </>
  );
}
