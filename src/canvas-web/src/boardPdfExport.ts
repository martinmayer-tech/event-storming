/**
 * The app's PDF poster (ADR-0208). board-model writes each page as an SVG from the shared renderer.
 * jsPDF and svg2pdf.js turn the pages into one PDF, with Inter embedded, so the text stays real text
 * that people can search and copy. Both libraries load only when a person exports, so the board page
 * never downloads them.
 */
import {
  fontMetrics,
  measureWith,
  posterDocument,
  type BoardImageInput,
  type ImageMeasures,
  type PosterDocument,
  type PosterOptions,
} from "@event-storming/board-model/image";
import interBold from "@expo-google-fonts/inter/700Bold/Inter_700Bold.ttf?url";
import interMedium from "@expo-google-fonts/inter/500Medium/Inter_500Medium.ttf?url";
import interRegular from "@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf?url";
import interSemiBold from "@expo-google-fonts/inter/600SemiBold/Inter_600SemiBold.ttf?url";
import { imageFileName } from "./boardImageExport";

/** One embedded font: its bytes and the style name svg2pdf.js asks jsPDF for at its weight. */
export type PosterFont = { file: string; style: string; bytes: Uint8Array };

/** The Inter weights the board draws: plain text, author names, pill counts, and bold labels. */
const FONT_FILES = [
  { url: interRegular, file: "Inter-Regular.ttf", style: "normal" },
  { url: interMedium, file: "Inter-Medium.ttf", style: "500normal" },
  { url: interSemiBold, file: "Inter-SemiBold.ttf", style: "600normal" },
  { url: interBold, file: "Inter-Bold.ttf", style: "bold" },
] as const;

/** Loads the font files from the app's own origin, as the page's `connect-src 'self'` allows. */
export type LoadFonts = () => Promise<PosterFont[]>;

export const loadFontsFromApp: LoadFonts = async () =>
  Promise.all(
    FONT_FILES.map(async ({ url, file, style }) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("The poster font did not load.");
      return { file, style, bytes: new Uint8Array(await response.arrayBuffer()) };
    }),
  );

let fonts: Promise<PosterFont[]> | null = null;

/** The fonts, loaded once. A failed load clears the promise, so the next export tries again. */
function posterFonts(load: LoadFonts): Promise<PosterFont[]> {
  fonts ??= load().catch((error: unknown) => {
    fonts = null;
    throw error;
  });
  return fonts;
}

/** The text measures of the poster: Inter, the font the PDF embeds, so sticky text fits as it prints. */
export function posterMeasures(loaded: readonly PosterFont[]): ImageMeasures {
  const regular = loaded.find((font) => font.style === "normal");
  const bold = loaded.find((font) => font.style === "bold");
  if (!regular || !bold) throw new Error("The poster font did not load.");
  return { plain: measureWith(fontMetrics(regular.bytes)), bold: measureWith(fontMetrics(bold.bytes)) };
}

function base64(bytes: Uint8Array): string {
  let binary = "";
  for (let index = 0; index < bytes.length; index += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(index, index + 0x8000));
  }
  return btoa(binary);
}

/** Gives the page a turn between pages, so a long poster never stops it answering. */
const nextTurn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Writes the pages of a poster into one PDF. `onProgress` hears the share of pages done. */
export async function pdfFromPoster(poster: PosterDocument, loaded: readonly PosterFont[], onProgress?: (done: number) => void): Promise<Blob> {
  const [{ jsPDF }, { svg2pdf }] = await Promise.all([import("jspdf"), import("svg2pdf.js")]);
  const { width, height } = poster.plan.paper;
  const orientation = width > height ? "landscape" : "portrait";
  const pdf = new jsPDF({ unit: "mm", format: [width, height], orientation, compress: true, putOnlyUsedFonts: true });
  for (const font of loaded) {
    pdf.addFileToVFS(font.file, base64(font.bytes));
    pdf.addFont(font.file, "Inter", font.style, undefined, "Identity-H");
  }
  pdf.setFont("Inter", "normal");
  pdf.setDocumentProperties({ title: poster.title, subject: "Event Storming board poster", creator: "Event Storming" });
  pdf.setCreationDate(new Date(poster.exportedAt));
  const parser = new DOMParser();
  for (const [index, page] of poster.pages.entries()) {
    if (index > 0) pdf.addPage([width, height], orientation);
    const element = parser.parseFromString(page.svg, "image/svg+xml").documentElement;
    await svg2pdf(element, pdf, { x: 0, y: 0, width, height });
    onProgress?.((index + 1) / poster.pages.length);
    await nextTurn();
  }
  return pdf.output("blob");
}

/** A PDF file name from the board name, as the image export makes one. */
export function posterFileName(name: string | undefined): string {
  return imageFileName(name, "svg").replace(/\.svg$/, ".pdf");
}

export type ExportedPoster = { blob: Blob; fileName: string; pages: number };

/** Exports a board area as a PDF poster. Throws ImageAreaError for a lost area, as the image export does. */
export async function exportBoardPdf(
  input: BoardImageInput,
  options: PosterOptions,
  load: LoadFonts = loadFontsFromApp,
  onProgress?: (done: number) => void,
): Promise<ExportedPoster> {
  const loaded = await posterFonts(load);
  const poster = posterDocument(input, { ...options, measures: posterMeasures(loaded) });
  const blob = await pdfFromPoster(poster, loaded, onProgress);
  return { blob, fileName: posterFileName(input.name), pages: poster.pages.length };
}

/** Forgets the loaded fonts, so a test starts fresh. */
export function resetPosterFonts(): void {
  fonts = null;
}
