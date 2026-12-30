/**
 * The Export PDF dialog of the board menu (ADR-0208). A person picks one poster sheet or tiled pages,
 * the paper, the orientation, the print size of tiles, the area, the parts, and a cover page. The
 * dialog shows the page count and the printed text height before the export.
 */
import {
  DEFAULT_IMAGE_INCLUDE,
  DEFAULT_TILE_SCALE,
  ImageAreaError,
  POSTER_PAPERS,
  TILE_PAPERS,
  TILE_SCALES,
  planPoster,
  posterProblem,
  type ImageInclude,
  type PaperName,
  type PaperOrientation,
  type PosterLayout,
  type PosterPlan,
} from "@event-storming/board-model/image";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { AreaField, PartsField, areaOf, dialogKeys, downloadBlob, useDialogFocus, type ExportSource } from "./ExportImageDialog";
import { exportBoardPdf, type LoadFonts } from "./boardPdfExport";

export type ExportPdfDialogProps = {
  source: ExportSource;
  /** The format label the cover shows, such as "Big Picture". */
  formatLabel: string;
  onClose: () => void;
  /** Replaces the font loader, as a test does. */
  loadFonts?: LoadFonts;
  /** Replaces the PDF writer, as a test does. */
  exportPdf?: typeof exportBoardPdf;
  /** Saves the file. Defaults to a download link. */
  save?: (blob: Blob, fileName: string) => void;
};

const numbers = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

/** The page count line, such as "13 pages: a cover and 12 A4 pages, 6 across and 2 down". */
export function pagesLine(plan: PosterPlan): string {
  const total = `${plan.pageCount} ${plan.pageCount === 1 ? "page" : "pages"}`;
  const cover = plan.cover ? "a cover and " : "";
  const board =
    plan.layout === "poster"
      ? `one ${plan.paper.name} poster sheet`
      : `${plan.tiles.length} ${plan.paper.name} ${plan.tiles.length === 1 ? "page" : "pages"}, ${plan.columns} across and ${plan.rows} down`;
  return `${total}: ${cover}${board}. Sticky text prints about ${numbers.format(plan.textHeight)} mm high.`;
}

export function ExportPdfDialog({ source, formatLabel, onClose, loadFonts, exportPdf = exportBoardPdf, save = downloadBlob }: ExportPdfDialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [layout, setLayout] = useState<PosterLayout>("tiles");
  const [posterPaper, setPosterPaper] = useState<PaperName>("A1");
  const [tilePaper, setTilePaper] = useState<PaperName>("A4");
  const [orientation, setOrientation] = useState<PaperOrientation>("landscape");
  const [scale, setScale] = useState<number>(DEFAULT_TILE_SCALE);
  const [choice, setChoice] = useState(source.selection.length > 0 ? "selection" : "board");
  const [include, setInclude] = useState<ImageInclude>(DEFAULT_IMAGE_INCLUDE);
  const [cover, setCover] = useState(true);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  useDialogFocus(box);

  const paper = layout === "poster" ? posterPaper : tilePaper;
  const area = useMemo(() => areaOf(choice, source), [choice, source]);
  const options = { layout, paper, orientation, scale, cover, area, include, formatLabel };
  const plan = useMemo(() => {
    try {
      return planPoster(source.input, { layout, paper, orientation, scale, cover, area, include });
    } catch {
      return null;
    }
  }, [source, layout, paper, orientation, scale, cover, area, include]);
  const problem = plan ? posterProblem(plan) : { refuse: true, message: "That part of the board is gone. Choose another area." };

  async function runExport(): Promise<void> {
    setError(null);
    setBusy(0);
    try {
      const poster = await exportPdf(source.input, options, loadFonts, setBusy);
      save(poster.blob, poster.fileName);
      onClose();
    } catch (failure) {
      setBusy(null);
      setError(failure instanceof ImageAreaError ? "That part of the board is gone. Choose another area." : "The export did not finish. Try again.");
    }
  }

  const papers: readonly PaperName[] = layout === "poster" ? POSTER_PAPERS : TILE_PAPERS;
  return (
    <>
      <div className="es-scrim" aria-hidden="true" />
      <div
        ref={box}
        className="es-dialog export-image-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onKeyDown={(event: KeyboardEvent<HTMLDivElement>) => dialogKeys(event, box.current, busy === null ? onClose : null)}
      >
        <h2 id={titleId}>Export PDF</h2>
        <fieldset className="es-choices export-image-row">
          <legend>Layout</legend>
          <label className="es-choice">
            <input type="radio" name="pdf-layout" checked={layout === "tiles"} onChange={() => setLayout("tiles")} />
            Tiled pages
          </label>
          <label className="es-choice">
            <input type="radio" name="pdf-layout" checked={layout === "poster"} onChange={() => setLayout("poster")} />
            One poster sheet
          </label>
        </fieldset>
        <div className="es-field">
          <label htmlFor={`${titleId}-paper`}>Paper</label>
          <select
            id={`${titleId}-paper`}
            className="es-select"
            value={paper}
            onChange={(event) => (layout === "poster" ? setPosterPaper : setTilePaper)(event.target.value as PaperName)}
          >
            {papers.map((name) => (
              <option key={name} value={name}>
                {name}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="es-choices export-image-row">
          <legend>Orientation</legend>
          {(["landscape", "portrait"] as const).map((option) => (
            <label key={option} className="es-choice">
              <input type="radio" name="pdf-orientation" checked={orientation === option} onChange={() => setOrientation(option)} />
              {option === "landscape" ? "Landscape" : "Portrait"}
            </label>
          ))}
        </fieldset>
        {layout === "tiles" && (
          <fieldset className="es-choices export-image-row">
            <legend>Print size</legend>
            {TILE_SCALES.map((option) => (
              <label key={option} className="es-choice">
                <input type="radio" name="pdf-scale" checked={scale === option} onChange={() => setScale(option)} />
                {option}%
              </label>
            ))}
          </fieldset>
        )}
        <AreaField id={`${titleId}-area`} source={source} value={choice} onChange={setChoice} />
        <PartsField include={include} onChange={setInclude} />
        <label className="export-image-part">
          <input type="checkbox" checked={cover} onChange={(event) => setCover(event.target.checked)} />
          Cover page with the name, format, date, and legend
        </label>
        <p className="es-help" data-testid="export-pdf-pages">
          {plan ? pagesLine(plan) : "No pages"}
        </p>
        {problem && <p className="es-warning-note">{problem.message}</p>}
        {error && (
          <p role="alert" className="es-error">
            {error}
          </p>
        )}
        <p role="status" className="visually-hidden">
          {busy === null ? "" : `Exporting, ${Math.round(busy * 100)} percent`}
        </p>
        <div className="es-dialog-actions">
          <button type="button" className="es-button es-button-secondary" disabled={busy !== null} onClick={onClose}>
            Cancel
          </button>
          <button
            type="button"
            className="es-button es-button-primary"
            disabled={busy !== null || problem?.refuse === true}
            onClick={() => void runExport()}
          >
            {busy === null ? "Export" : `Exporting ${Math.round(busy * 100)}%`}
          </button>
        </div>
      </div>
    </>
  );
}
