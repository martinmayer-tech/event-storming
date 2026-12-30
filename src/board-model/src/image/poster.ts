/**
 * The PDF poster of a board (ADR-0208). It plans the pages of one poster sheet or of tiled pages, and
 * writes each page as an SVG in millimetres from the shared board renderer, so a printed board looks as
 * the app and the server image draw it. The app turns the pages into one PDF. This module needs no DOM.
 */
import { STICKY_KINDS, type Sticky, type StickyKind } from "../index";
import { PIVOTAL_DASH, PIVOTAL_DASH_GAP, PIVOTAL_LINE_COLOUR, type Box } from "./boardLook";
import {
  DEFAULT_IMAGE_INCLUDE,
  buildBoardScene,
  imageArea,
  stickyBox,
  xmlText,
  type BoardImageInput,
  type ImageArea,
  type ImageInclude,
  type ImageMeasures,
} from "./boardSvg";
import { PIVOTAL_STYLE, STICKY_STYLES, STICKY_TEXT_COLOUR, outlinePoints, type StickyStyle } from "./stickyStyles";

/** The paper sizes in millimetres, portrait. A poster takes A0 to A3, and tiles take A4 or Letter. */
export const PAPER_SIZES = {
  A0: { width: 841, height: 1189 },
  A1: { width: 594, height: 841 },
  A2: { width: 420, height: 594 },
  A3: { width: 297, height: 420 },
  A4: { width: 210, height: 297 },
  Letter: { width: 215.9, height: 279.4 },
} as const;
export type PaperName = keyof typeof PAPER_SIZES;
export const POSTER_PAPERS = ["A0", "A1", "A2", "A3"] as const satisfies readonly PaperName[];
export const TILE_PAPERS = ["A4", "Letter"] as const satisfies readonly PaperName[];

export type PosterLayout = "poster" | "tiles";
export type PaperOrientation = "landscape" | "portrait";

/** The print sizes of tiled pages, in percent. At 100 percent one canvas pixel prints as one CSS pixel, 1/96 inch. */
export const TILE_SCALES = [50, 75, 100] as const;
export const DEFAULT_TILE_SCALE = 75;
/** Millimetres per canvas pixel at 100 percent. */
export const MM_PER_PIXEL = 25.4 / 96;

/** The white edge of every page, which most printers need. */
export const PAGE_MARGIN_MM = 10;
/** The strip that two neighbouring tiles share, so the pages line up when people join them. */
export const TILE_OVERLAP_MM = 10;
/** The most pages a tiled poster may take, past which it asks for a smaller scale or area. */
export const MAX_POSTER_PAGES = 100;
/** Sticky text that prints below this height in millimetres reads poorly, so the dialog warns. */
export const MIN_READABLE_TEXT_MM = 2;
/** The font every page names. The app embeds it in the PDF, so the text stays real, searchable text. */
export const POSTER_FONT = "Inter";
/** The sticky text size that the text height refers to, in canvas pixels. */
const STICKY_TEXT_PX = 14;

const MARK_COLOUR = "#8a9099";
/** The footer text starts this far in from the margin, clear of the crop marks. */
const FOOTER_INSET_MM = 6;
const PAPER_COLOUR = "#ffffff";

export type PosterOptions = {
  layout: PosterLayout;
  paper: PaperName;
  orientation: PaperOrientation;
  /** The print size of tiled pages, in percent. A poster ignores it and fits the area to its sheet. */
  scale?: number;
  /** Adds a first page with the board name, format, date, legend, and an overview. Defaults to true. */
  cover?: boolean;
  area?: ImageArea;
  include?: Partial<ImageInclude>;
  /** The format label the cover shows, such as "Big Picture". */
  formatLabel?: string;
  exportedAt?: Date;
};

/** One board page of a poster: its place in the grid and the canvas part it prints. */
export type PosterTile = { column: number; row: number; box: Box };

export type PosterPlan = {
  layout: PosterLayout;
  paper: { name: PaperName; width: number; height: number };
  orientation: PaperOrientation;
  /** Millimetres per canvas pixel. */
  scale: number;
  /** The canvas area the board pages print, as the image export finds it. */
  area: Box;
  columns: number;
  rows: number;
  tiles: PosterTile[];
  cover: boolean;
  /** Every page of the PDF, the cover included. */
  pageCount: number;
  /** The printed height of plain sticky text, in millimetres. */
  textHeight: number;
  /** The printable rectangle of a board page, in millimetres. */
  print: Box;
};

export type PosterPage = { label: string; svg: string };

export type PosterDocument = {
  plan: PosterPlan;
  title: string;
  exportedAt: string;
  /** The sticky kinds the printed area holds, in legend order. */
  kinds: StickyKind[];
  pages: PosterPage[];
};

/** Rounds to three decimals, so a page reads the same on every machine. */
function n(value: number): string {
  return String(Math.round(value * 1000) / 1000);
}

/** The paper of a choice, turned to the orientation. */
export function paperSize(name: PaperName, orientation: PaperOrientation): { width: number; height: number } {
  const { width, height } = PAPER_SIZES[name];
  const long = Math.max(width, height);
  const short = Math.min(width, height);
  return orientation === "landscape" ? { width: long, height: short } : { width: short, height: long };
}

/** The footer text size of a page. It grows with the paper, so an A0 footer still reads from a step away. */
function footerSize(paper: { width: number; height: number }): number {
  return Math.max(3, Math.min(paper.width, paper.height) * 0.012);
}

/** The printable rectangle of a board page: inside the margins, above the footer. */
function printBox(paper: { width: number; height: number }): Box {
  const footer = footerSize(paper) * 2.2;
  return {
    x: PAGE_MARGIN_MM,
    y: PAGE_MARGIN_MM,
    width: paper.width - PAGE_MARGIN_MM * 2,
    height: paper.height - PAGE_MARGIN_MM * 2 - footer,
  };
}

/** How many tiles of a side cover a length, when neighbours share an overlap. */
function tileCount(length: number, tile: number, step: number): number {
  return length <= tile ? 1 : 1 + Math.ceil((length - tile) / step - 1e-9);
}

/**
 * Plans a poster: the paper, the print scale, and the canvas part of each board page. Throws
 * ImageAreaError for an area the board does not hold, as the image export does.
 */
export function planPoster(input: BoardImageInput, options: PosterOptions): PosterPlan {
  const include = { ...DEFAULT_IMAGE_INCLUDE, ...options.include };
  const { box: area } = imageArea(input, options.area ?? { kind: "board" }, include);
  const paper = { name: options.paper, ...paperSize(options.paper, options.orientation) };
  const print = printBox(paper);
  const cover = options.cover !== false;
  let scale: number;
  const tiles: PosterTile[] = [];
  let columns = 1;
  let rows = 1;
  if (options.layout === "poster") {
    scale = Math.min(print.width / area.width, print.height / area.height);
    // The area sits in the middle of the printable rectangle.
    const width = print.width / scale;
    const height = print.height / scale;
    tiles.push({ column: 0, row: 0, box: { x: area.x - (width - area.width) / 2, y: area.y - (height - area.height) / 2, width, height } });
  } else {
    scale = (MM_PER_PIXEL * (options.scale ?? DEFAULT_TILE_SCALE)) / 100;
    const tileWidth = print.width / scale;
    const tileHeight = print.height / scale;
    const stepX = (print.width - TILE_OVERLAP_MM) / scale;
    const stepY = (print.height - TILE_OVERLAP_MM) / scale;
    columns = tileCount(area.width, tileWidth, stepX);
    rows = tileCount(area.height, tileHeight, stepY);
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        tiles.push({ column, row, box: { x: area.x + column * stepX, y: area.y + row * stepY, width: tileWidth, height: tileHeight } });
      }
    }
  }
  return {
    layout: options.layout,
    paper,
    orientation: options.orientation,
    scale,
    area,
    columns,
    rows,
    tiles,
    cover,
    pageCount: columns * rows + (cover ? 1 : 0),
    textHeight: STICKY_TEXT_PX * scale,
    print,
  };
}

const numbers = new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 });

/** Why a plan cannot print well: too many pages refuses, and tiny text warns. Null when it prints well. */
export function posterProblem(plan: PosterPlan): { refuse: boolean; message: string } | null {
  if (plan.tiles.length > MAX_POSTER_PAGES) {
    return {
      refuse: true,
      message: `This poster would take ${plan.tiles.length} pages. The limit is ${MAX_POSTER_PAGES}. Choose a smaller print size or area.`,
    };
  }
  if (plan.textHeight < MIN_READABLE_TEXT_MM) {
    return {
      refuse: false,
      message: `Sticky text prints about ${numbers.format(plan.textHeight)} mm high, which is hard to read. Choose larger paper or tiled pages.`,
    };
  }
  return null;
}

/** The sticky kinds an area holds, in legend order, and whether a pivotal event shows. */
function kindsIn(input: BoardImageInput, area: Box, only: ReadonlySet<string> | null): { kinds: StickyKind[]; pivotal: boolean } {
  const found = new Set<StickyKind>();
  let pivotal = false;
  const inside = (sticky: Sticky) => {
    const box = stickyBox(sticky);
    return box.x <= area.x + area.width && box.x + box.width >= area.x && box.y <= area.y + area.height && box.y + box.height >= area.y;
  };
  for (const sticky of input.stickies) {
    if ((only !== null && !only.has(sticky.id)) || !inside(sticky)) continue;
    if (sticky.kind === "domain-event" && sticky.pivotal === true) pivotal = true;
    else found.add(sticky.kind);
  }
  return { kinds: STICKY_KINDS.filter((kind) => found.has(kind)), pivotal };
}

/** Names every text with the embedded font, so the PDF writer draws real text in Inter. */
function inPosterFont(markup: string): string {
  return markup.replace(/font-family="[^"]*"/g, `font-family="${POSTER_FONT}"`);
}

/** One line of page text at a baseline. Extra attributes may name their own fill. */
function text(x: number, y: number, size: number, content: string, extra = ""): string {
  const fill = extra.includes(" fill=") ? "" : ` fill="${STICKY_TEXT_COLOUR}"`;
  return `<text x="${n(x)}" y="${n(y)}" font-family="${POSTER_FONT}" font-size="${n(size)}"${fill}${extra}>${xmlText(content)}</text>`;
}

function pageOpen(paper: { width: number; height: number }, title: string, defs: string): string {
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" width="${n(paper.width)}mm" height="${n(paper.height)}mm" viewBox="0 0 ${n(paper.width)} ${n(paper.height)}">` +
    `<title>${xmlText(title)}</title>` +
    `<defs>${defs}</defs>` +
    `<rect width="${n(paper.width)}" height="${n(paper.height)}" fill="${PAPER_COLOUR}"/>`
  );
}

/** The board drawn into a rectangle of the page: scaled, moved, and clipped to it. */
function boardInto(body: string, from: Box, into: Box, scale: number, clipId: string): string {
  return (
    `<g clip-path="url(#${clipId})"><g transform="translate(${n(into.x)} ${n(into.y)}) scale(${n(scale)}) translate(${n(-from.x)} ${n(-from.y)})">` +
    `${inPosterFont(body)}</g></g>`
  );
}

function clipRect(id: string, box: Box): string {
  return `<clipPath id="${id}"><rect x="${n(box.x)}" y="${n(box.y)}" width="${n(box.width)}" height="${n(box.height)}"/></clipPath>`;
}

/** The footer of a page: what the page shows on the left, and its page number on the right. */
function footer(paper: { width: number; height: number }, left: string, right: string): string {
  const size = footerSize(paper);
  const baseline = paper.height - PAGE_MARGIN_MM - size * 0.6;
  return (
    text(PAGE_MARGIN_MM + FOOTER_INSET_MM, baseline, size, left, ` fill-opacity="0.8"`) +
    text(paper.width - PAGE_MARGIN_MM - FOOTER_INSET_MM, baseline, size, right, ` text-anchor="end" fill-opacity="0.8"`)
  );
}

/** Short corner marks just outside the printable rectangle, for trimming and lining up. */
function cropMarks(print: Box): string {
  const length = 4;
  const gap = 1;
  const right = print.x + print.width;
  const bottom = print.y + print.height;
  const lines: string[] = [];
  for (const x of [print.x, right]) {
    for (const y of [print.y, bottom]) {
      const outX = x === print.x ? -1 : 1;
      const outY = y === print.y ? -1 : 1;
      lines.push(`M${n(x + outX * gap)} ${n(y)}h${n(outX * length)}`, `M${n(x)} ${n(y + outY * gap)}v${n(outY * length)}`);
    }
  }
  return `<path class="crop-marks" d="${lines.join("")}" fill="none" stroke="${MARK_COLOUR}" stroke-width="0.2"/>`;
}

/**
 * The overlap marks of a tile. A dashed line marks the edge of the strip that the page to the left or
 * above also prints, with a note on how to join the two.
 */
function overlapMarks(tile: PosterTile, plan: PosterPlan, pageOf: (column: number, row: number) => number): string {
  const { print } = plan;
  const size = footerSize(plan.paper) * 0.85;
  const dash = `stroke="${MARK_COLOUR}" stroke-width="0.3" stroke-dasharray="2 1.5" fill="none"`;
  const parts: string[] = [];
  if (tile.column > 0) {
    const x = print.x + TILE_OVERLAP_MM;
    parts.push(`<path class="overlap-mark" d="M${n(x)} ${n(print.y)}V${n(print.y + print.height)}" ${dash}/>`);
    parts.push(text(x + 1, print.y - 2, size, `Cut here and lay over page ${pageOf(tile.column - 1, tile.row)}`, ` fill-opacity="0.8"`));
  }
  if (tile.row > 0) {
    const y = print.y + TILE_OVERLAP_MM;
    parts.push(`<path class="overlap-mark" d="M${n(print.x)} ${n(y)}H${n(print.x + print.width)}" ${dash}/>`);
    const x = print.x - 2;
    const at = y + 1;
    parts.push(
      `<g transform="translate(${n(x)} ${n(at)}) rotate(90)">${text(0, 0, size, `Cut here and lay over page ${pageOf(tile.column, tile.row - 1)}`, ` fill-opacity="0.8"`)}</g>`,
    );
  }
  return parts.join("");
}

/** A small drawing of one sticky style for the legend, fitted into a square of `side` millimetres. */
function swatch(style: StickyStyle, x: number, y: number, side: number): string {
  if (style.bare) {
    return text(x, y + side * 0.7, side * 0.55, "Abc", ` font-weight="700"`);
  }
  const turned = style.rotation !== 0;
  // A turned square reaches its diagonal, so it shrinks to fit the same box.
  const reach = turned ? Math.hypot(style.width, style.height) : Math.max(style.width, style.height);
  const scale = side / reach;
  const width = style.width * scale;
  const height = style.height * scale;
  const cx = x + side / 2;
  const cy = y + side / 2;
  const points = outlinePoints(style);
  const flat: string[] = [];
  for (let index = 0; index < points.length; index += 2) flat.push(`${n((points[index] ?? 0) * scale)},${n((points[index + 1] ?? 0) * scale)}`);
  const turn = turned ? ` rotate(${n(style.rotation)})` : "";
  return (
    `<g transform="translate(${n(cx)} ${n(cy)})${turn} translate(${n(-width / 2)} ${n(-height / 2)})">` +
    `<polygon points="${flat.join(" ")}" fill="${style.fill}" stroke="${style.edge ?? STICKY_TEXT_COLOUR}" stroke-opacity="${style.edge ? 1 : 0.35}" stroke-width="0.25"/></g>`
  );
}

const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

/** Shrinks a font size until the text fits a width, by the text measure of the fit rule. */
function fitSize(content: string, size: number, width: number, measure: ImageMeasures["bold"]): number {
  const wide = measure(content, size);
  return wide <= width ? size : Math.max(size * 0.3, (size * width) / wide);
}

/** The first page: the board name, the format and date, what the pages hold, the legend, and an overview. */
function coverPage(
  plan: PosterPlan,
  options: PosterOptions & { measures: ImageMeasures },
  title: string,
  exportedAt: Date,
  legend: { kinds: StickyKind[]; pivotal: boolean },
  overviewBody: string,
  defs: string,
): string {
  const paper = plan.paper;
  const left = PAGE_MARGIN_MM;
  const width = paper.width - PAGE_MARGIN_MM * 2;
  const unit = Math.min(paper.width, paper.height) / 210;
  const parts: string[] = [];
  let y = PAGE_MARGIN_MM;
  const titleSize = fitSize(title, 12 * unit, width, options.measures.bold);
  y += titleSize;
  parts.push(text(left, y, titleSize, title, ` font-weight="700"`));
  const facts = [options.formatLabel, `Exported ${dates.format(exportedAt)}`].filter((part): part is string => Boolean(part)).join(" · ");
  y += 6 * unit;
  parts.push(text(left, y, 4 * unit, facts));
  const pages =
    plan.layout === "poster"
      ? `One ${plan.paper.name} poster sheet after this cover.`
      : `${plan.tiles.length} ${plan.paper.name} pages after this cover, ${plan.columns} across and ${plan.rows} down, at ${options.scale ?? DEFAULT_TILE_SCALE} percent. Neighbouring pages share a ${TILE_OVERLAP_MM} mm strip.`;
  y += 5.5 * unit;
  parts.push(text(left, y, 3.4 * unit, pages, ` fill-opacity="0.8"`));

  // The legend: one swatch and name per sticky kind the pages show.
  const entries: { draw: (x: number, top: number, side: number) => string; name: string }[] = legend.kinds.map((kind) => ({
    draw: (x, top, side) => swatch(STICKY_STYLES[kind], x, top, side),
    name: STICKY_STYLES[kind].name,
  }));
  if (legend.pivotal) {
    entries.unshift({ draw: (x, top, side) => swatch(PIVOTAL_STYLE, x, top, side), name: PIVOTAL_STYLE.name });
    if (options.include?.pivotal !== false) {
      entries.splice(1, 0, {
        draw: (x, top, side) =>
          `<path d="M${n(x + side / 2)} ${n(top)}V${n(top + side)}" stroke="${PIVOTAL_LINE_COLOUR}" stroke-width="${n(side * 0.06)}" stroke-dasharray="${n((side * PIVOTAL_DASH) / 60)} ${n((side * PIVOTAL_DASH_GAP) / 60)}"/>`,
        name: "Pivotal boundary",
      });
    }
  }
  y += 10 * unit;
  parts.push(text(left, y, 4.6 * unit, entries.length === 0 ? "No stickies on these pages" : "Legend", ` font-weight="700"`));
  const side = 9 * unit;
  const columnWidth = 52 * unit;
  const perRow = Math.max(1, Math.floor(width / columnWidth));
  y += 3 * unit;
  entries.forEach((entry, index) => {
    const x = left + (index % perRow) * columnWidth;
    const top = y + Math.floor(index / perRow) * (side + 3 * unit);
    parts.push(entry.draw(x, top, side), text(x + side + 2.5 * unit, top + side * 0.62, 3.6 * unit, entry.name));
  });
  y += Math.ceil(entries.length / perRow) * (side + 3 * unit) + 4 * unit;

  // The overview: the whole printed area, with the page grid of a tiled poster over it.
  const footerTop = paper.height - PAGE_MARGIN_MM - footerSize(paper) * 2.2;
  const room: Box = { x: left, y, width, height: footerTop - y - 2 * unit };
  if (room.height > 20 * unit) {
    const area = plan.area;
    const scale = Math.min(room.width / area.width, room.height / area.height);
    const into: Box = { x: left, y, width: area.width * scale, height: area.height * scale };
    parts.push(
      `<rect x="${n(into.x)}" y="${n(into.y)}" width="${n(into.width)}" height="${n(into.height)}" fill="none" stroke="${MARK_COLOUR}" stroke-width="0.3"/>`,
      boardInto(overviewBody, area, into, scale, "es-cover-clip"),
    );
    defs += clipRect("es-cover-clip", into);
    if (plan.layout === "tiles") {
      const label = Math.max(2.5 * unit, Math.min(10 * unit, (Math.min(plan.tiles[0]!.box.width, plan.tiles[0]!.box.height) * scale) / 3));
      plan.tiles.forEach((tile, index) => {
        const x = into.x + (tile.box.x - area.x) * scale;
        const top = into.y + (tile.box.y - area.y) * scale;
        const w = Math.min(tile.box.width * scale, into.x + into.width - x);
        const h = Math.min(tile.box.height * scale, into.y + into.height - top);
        parts.push(
          `<rect class="page-map" x="${n(x)}" y="${n(top)}" width="${n(w)}" height="${n(h)}" fill="none" stroke="#0969da" stroke-opacity="0.7" stroke-width="0.35"/>`,
          text(x + w / 2, top + h / 2 + label * 0.35, label, String(index + 2), ` text-anchor="middle" font-weight="700" fill="#0969da" fill-opacity="0.75"`),
        );
      });
    }
  }
  parts.push(footer(paper, `${title} · Cover and legend`, `Page 1 of ${plan.pageCount}`));
  return pageOpen(paper, `${title}, cover`, defs) + parts.join("") + `</svg>`;
}

/**
 * Writes every page of a poster as an SVG in millimetres: the cover first, when asked, then the board
 * pages row by row. Each board page draws only what reaches into its part of the board.
 */
export function posterDocument(input: BoardImageInput, options: PosterOptions & { measures: ImageMeasures }): PosterDocument {
  const plan = planPoster(input, options);
  const include = { ...DEFAULT_IMAGE_INCLUDE, ...options.include };
  const exportedAt = options.exportedAt ?? new Date();
  const title = input.name?.trim() || "Board";
  const area = options.area ?? { kind: "board" as const };
  const { only } = imageArea(input, area, include);
  const legend = kindsIn(input, plan.area, only);
  // A PDF has no blur, and paper is white, so the pages draw no shadows and no board colour (ADR-0208).
  const sceneOf = (within: Box) =>
    buildBoardScene(input, {
      area,
      include,
      measures: options.measures,
      background: "transparent",
      shadows: false,
      reactionGlyphs: "drawn",
      exportedAt,
      within,
    });
  const pages: PosterPage[] = [];
  const firstBoardPage = plan.cover ? 2 : 1;
  const pageOf = (column: number, row: number) => firstBoardPage + row * plan.columns + column;
  if (plan.cover) {
    const overview = sceneOf(plan.area);
    pages.push({ label: "Cover", svg: coverPage(plan, options, title, exportedAt, legend, overview.body, overview.defs) });
  }
  plan.tiles.forEach((tile) => {
    const scene = sceneOf(tile.box);
    const page = pageOf(tile.column, tile.row);
    const defs = scene.defs + clipRect("es-page-clip", plan.print);
    const where =
      plan.layout === "poster"
        ? [options.formatLabel, dates.format(exportedAt)].filter(Boolean).join(" · ")
        : `Row ${tile.row + 1} of ${plan.rows}, column ${tile.column + 1} of ${plan.columns}`;
    const marks = plan.layout === "tiles" ? cropMarks(plan.print) + overlapMarks(tile, plan, pageOf) : "";
    pages.push({
      label: plan.layout === "poster" ? "Poster" : `Page ${page}`,
      svg:
        pageOpen(plan.paper, `${title}, page ${page}`, defs) +
        boardInto(scene.body, tile.box, plan.print, plan.scale, "es-page-clip") +
        marks +
        footer(plan.paper, `${title} · ${where}`, `Page ${page} of ${plan.pageCount}`) +
        `</svg>`,
    });
  });
  return { plan, title, exportedAt: exportedAt.toISOString(), kinds: legend.kinds, pages };
}
