/**
 * The Export image dialog of the board menu (ADR-0203). A person picks PNG or SVG, the area, the scale,
 * the background, and the parts to draw. The dialog shows the pixel size before the export, and a
 * picture past the caps shows why and exports nothing.
 */
import {
  DEFAULT_IMAGE_INCLUDE,
  ImageAreaError,
  imageArea,
  imageSize,
  type BoardImageInput,
  type ImageArea,
  type ImageBackground,
  type ImageInclude,
} from "@event-storming/board-model/image";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { EXPORT_URL_LIFETIME_MS } from "./CanvasJsonControls";
import { ImageTooLargeError, exportBoardImage, sizeProblem, type ExportFormat, type Rasterise } from "./boardImageExport";
import type { ViewRect } from "./viewport";

/** What the dialog draws from: the board, the selected sticky ids, and the canvas rectangle on screen. */
export type ExportSource = {
  input: BoardImageInput;
  selection: readonly string[];
  view: ViewRect | null;
};

export type ExportImageDialogProps = {
  source: ExportSource;
  onClose: () => void;
  /** Replaces the browser rasteriser, as a test does. */
  rasterise?: Rasterise;
  /** Saves the file. Defaults to a download link. */
  save?: (blob: Blob, fileName: string) => void;
};

const TABBABLE = "a[href], button:not([disabled]), input:not([disabled]), select:not([disabled])";
const SCALES = [1, 2, 4] as const;
const PARTS: { key: keyof ImageInclude; label: string }[] = [
  { key: "lanes", label: "Lanes" },
  { key: "frames", label: "Frames" },
  { key: "connectors", label: "Connectors" },
  { key: "pivotal", label: "Pivotal lines" },
  { key: "authors", label: "Author names" },
  { key: "grid", label: "Grid" },
];
const numbers = new Intl.NumberFormat("en-GB");

/** Starts a download of a file, as the JSON export does (ADR-0063). */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), EXPORT_URL_LIFETIME_MS);
}

/** Reads the area choice, such as `frame:{id}`, into an image area. */
function areaOf(choice: string, source: ExportSource): ImageArea {
  if (choice === "view" && source.view) return { kind: "rect", ...source.view };
  if (choice === "selection") return { kind: "stickies", ids: source.selection };
  if (choice.startsWith("frame:")) return { kind: "frame", id: choice.slice(6) };
  if (choice.startsWith("lane:")) return { kind: "lane", id: choice.slice(5) };
  return { kind: "board" };
}

export function ExportImageDialog({ source, onClose, rasterise, save = downloadBlob }: ExportImageDialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const [format, setFormat] = useState<ExportFormat>("png");
  const [choice, setChoice] = useState(source.selection.length > 0 ? "selection" : "board");
  const [scale, setScale] = useState<(typeof SCALES)[number]>(2);
  const [background, setBackground] = useState<ImageBackground>("plain");
  const [include, setInclude] = useState<ImageInclude>(DEFAULT_IMAGE_INCLUDE);
  const [busy, setBusy] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    box.current?.querySelector<HTMLElement>("input, select, button")?.focus();
    return () => {
      if (opener?.isConnected && opener !== document.body) opener.focus();
    };
  }, []);

  const area = useMemo(() => areaOf(choice, source), [choice, source]);
  const size = useMemo(() => {
    try {
      return imageSize(imageArea(source.input, area, include).box, scale);
    } catch {
      return null;
    }
  }, [source, area, include, scale]);
  const problem = size ? sizeProblem(size.width, size.height) : "That part of the board is gone. Choose another area.";

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    if (event.key === "Escape") {
      event.stopPropagation();
      if (busy === null) onClose();
      return;
    }
    if (event.key !== "Tab" || !box.current) return;
    const items = Array.from(box.current.querySelectorAll<HTMLElement>(TABBABLE));
    const first = items[0];
    const last = items[items.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  async function runExport(): Promise<void> {
    setError(null);
    setBusy(0);
    try {
      const image = await exportBoardImage(source.input, { format, area, include, background, scale }, rasterise, setBusy);
      save(image.blob, image.fileName);
      onClose();
    } catch (failure) {
      setBusy(null);
      if (failure instanceof ImageTooLargeError) setError(failure.message);
      else if (failure instanceof ImageAreaError) setError("That part of the board is gone. Choose another area.");
      else setError(failure instanceof Error && failure.message.includes("SVG instead") ? failure.message : "The export did not finish. Try again.");
    }
  }

  const frames = source.input.frames ?? [];
  const lanes = source.input.lanes ?? [];
  return (
    <>
      <div className="es-scrim" aria-hidden="true" />
      <div ref={box} className="es-dialog export-image-dialog" role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={handleKeyDown}>
        <h2 id={titleId}>Export image</h2>
        <fieldset className="es-choices export-image-row">
          <legend>Format</legend>
          {(["png", "svg"] as const).map((option) => (
            <label key={option} className="es-choice">
              <input type="radio" name="export-format" checked={format === option} onChange={() => setFormat(option)} />
              {option.toUpperCase()}
            </label>
          ))}
        </fieldset>
        <div className="es-field">
          <label htmlFor={`${titleId}-area`}>Area</label>
          <select id={`${titleId}-area`} className="es-select" value={choice} onChange={(event) => setChoice(event.target.value)}>
            <option value="board">Whole board</option>
            {source.view && <option value="view">Current view</option>}
            {source.selection.length > 0 && (
              <option value="selection">
                Selected stickies ({source.selection.length})
              </option>
            )}
            {frames.map((frame) => (
              <option key={frame.id} value={`frame:${frame.id}`}>
                Frame: {frame.name}
              </option>
            ))}
            {lanes.map((lane) => (
              <option key={lane.id} value={`lane:${lane.id}`}>
                Lane: {lane.name}
              </option>
            ))}
          </select>
        </div>
        <fieldset className="es-choices export-image-row">
          <legend>Scale</legend>
          {SCALES.map((option) => (
            <label key={option} className="es-choice">
              <input type="radio" name="export-scale" checked={scale === option} onChange={() => setScale(option)} />
              {option}x
            </label>
          ))}
        </fieldset>
        <fieldset className="es-choices export-image-row">
          <legend>Background</legend>
          <label className="es-choice">
            <input type="radio" name="export-background" checked={background === "plain"} onChange={() => setBackground("plain")} />
            Plain
          </label>
          <label className="es-choice">
            <input type="radio" name="export-background" checked={background === "transparent"} onChange={() => setBackground("transparent")} />
            Transparent
          </label>
        </fieldset>
        <fieldset className="es-choices export-image-parts">
          <legend>Include</legend>
          {PARTS.map((part) => (
            <label key={part.key} className="export-image-part">
              <input
                type="checkbox"
                checked={include[part.key]}
                onChange={(event) => setInclude({ ...include, [part.key]: event.target.checked })}
              />
              {part.label}
            </label>
          ))}
        </fieldset>
        <p className="es-help" data-testid="export-image-size">
          {size ? `${numbers.format(size.width)} × ${numbers.format(size.height)} pixels` : "No picture"}
        </p>
        {problem && <p className="es-warning-note">{problem}</p>}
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
          <button type="button" className="es-button es-button-primary" disabled={busy !== null || problem !== null} onClick={() => void runExport()}>
            {busy === null ? "Export" : `Exporting ${Math.round(busy * 100)}%`}
          </button>
        </div>
      </div>
    </>
  );
}
