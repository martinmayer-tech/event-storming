import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { describe, expect, it } from "vitest";
import type { Sticky } from "../src/index";
import {
  ImageAreaError,
  MAX_POSTER_PAGES,
  MM_PER_PIXEL,
  PAGE_MARGIN_MM,
  POSTER_FONT,
  TILE_OVERLAP_MM,
  approximateMeasure,
  buildBoardScene,
  fontMetrics,
  measureWith,
  paperSize,
  planPoster,
  posterDocument,
  posterProblem,
  type BoardImageInput,
} from "../src/image";

const measures = { plain: approximateMeasure, bold: approximateMeasure };
const at = new Date("2026-12-30T10:00:00.000Z");

function sticky(id: string, kind: Sticky["kind"], text: string, x: number, y: number, extra: Partial<Sticky> = {}): Sticky {
  return { id, kind, text, x, y, createdAt: 1, ...extra };
}

/** A long timeline: 40 events 200 px apart, with a pivotal event, a hotspot, and a lane. */
function timeline(): BoardImageInput {
  const stickies: Sticky[] = [];
  for (let index = 0; index < 40; index += 1) {
    stickies.push(sticky(`e${index}`, "domain-event", `Event ${index}`, index * 200, 0, index === 20 ? { pivotal: true } : {}));
  }
  stickies.push(sticky("h1", "hotspot", "Who signs off refunds?", 1000, 200));
  stickies.push(sticky("a1", "actor", "Clerk", 3000, 220, { author: "agent:t1" }));
  return {
    name: "Returns <flow>",
    stickies,
    lanes: [{ id: "l1", name: "Customer", y: -40, height: 400, createdAt: 1 }],
    authorNames: new Map([["agent:t1", "Planner bot"]]),
  };
}

describe("poster plan (ADR-0208)", () => {
  it("turns each paper to its orientation", () => {
    expect(paperSize("A0", "portrait")).toEqual({ width: 841, height: 1189 });
    expect(paperSize("A3", "landscape")).toEqual({ width: 420, height: 297 });
    expect(paperSize("Letter", "landscape")).toEqual({ width: 279.4, height: 215.9 });
  });

  it("fits the whole area on one poster sheet, with a cover", () => {
    const plan = planPoster(timeline(), { layout: "poster", paper: "A1", orientation: "landscape" });
    expect(plan.tiles).toHaveLength(1);
    expect(plan.pageCount).toBe(2);
    // The area fits the printable width, the tighter side of a wide timeline.
    expect(plan.area.width * plan.scale).toBeCloseTo(plan.print.width, 5);
    expect(plan.area.height * plan.scale).toBeLessThanOrEqual(plan.print.height);
    expect(plan.print.x).toBe(PAGE_MARGIN_MM);
  });

  it("tiles a long timeline across pages that share an overlap", () => {
    const plan = planPoster(timeline(), { layout: "tiles", paper: "A4", orientation: "landscape", scale: 100, cover: false });
    expect(plan.scale).toBeCloseTo(MM_PER_PIXEL, 6);
    expect(plan.rows).toBe(1);
    expect(plan.columns).toBeGreaterThan(5);
    expect(plan.pageCount).toBe(plan.columns);
    const [first, second] = plan.tiles;
    // The second tile starts one printable width less the overlap after the first.
    expect((second!.box.x - first!.box.x) * plan.scale).toBeCloseTo(plan.print.width - TILE_OVERLAP_MM, 5);
    // The last tile reaches the end of the area.
    const last = plan.tiles.at(-1)!;
    expect(last.box.x + last.box.width).toBeGreaterThanOrEqual(plan.area.x + plan.area.width);
  });

  it("refuses past the page limit and warns about tiny text", () => {
    const wide: BoardImageInput = { stickies: [sticky("a", "domain-event", "A", 0, 0), sticky("b", "domain-event", "B", 200_000, 0)] };
    const many = planPoster(wide, { layout: "tiles", paper: "A4", orientation: "landscape", scale: 100 });
    expect(many.tiles.length).toBeGreaterThan(MAX_POSTER_PAGES);
    expect(posterProblem(many)).toMatchObject({ refuse: true });
    const tiny = planPoster(wide, { layout: "poster", paper: "A3", orientation: "landscape" });
    expect(posterProblem(tiny)).toMatchObject({ refuse: false, message: expect.stringContaining("hard to read") });
    expect(posterProblem(planPoster(timeline(), { layout: "tiles", paper: "A4", orientation: "landscape" }))).toBeNull();
  });

  it("throws for an area the board does not hold", () => {
    expect(() => planPoster(timeline(), { layout: "poster", paper: "A2", orientation: "portrait", area: { kind: "frame", id: "gone" } })).toThrow(
      ImageAreaError,
    );
  });
});

/** True when no tag of a page names one attribute twice, which an XML parser refuses. */
function attributesUnique(svg: string): boolean {
  for (const tag of svg.match(/<[a-zA-Z][^>]*>/g) ?? []) {
    const names = [...tag.matchAll(/\s([a-zA-Z:-]+)="/g)].map((match) => match[1]);
    if (new Set(names).size !== names.length) return false;
  }
  return true;
}

describe("poster pages (ADR-0208)", () => {
  it("writes a cover with the name, format, date, legend, and page map", () => {
    const poster = posterDocument(timeline(), {
      layout: "tiles",
      paper: "A4",
      orientation: "landscape",
      measures,
      formatLabel: "Big Picture",
      exportedAt: at,
    });
    expect(poster.pages).toHaveLength(poster.plan.pageCount);
    const cover = poster.pages[0]!.svg;
    expect(cover).toMatch(/^<svg xmlns="http:\/\/www.w3.org\/2000\/svg" width="297mm" height="210mm" viewBox="0 0 297 210">/);
    expect(cover).toContain("Returns &lt;flow&gt;");
    expect(cover).toContain("Big Picture · Exported 30 December 2026");
    for (const name of ["Pivotal event", "Pivotal boundary", "Domain event", "Actor", "Hotspot"]) expect(cover).toContain(`>${name}</text>`);
    expect(cover).not.toContain(">Policy</text>");
    expect(cover.match(/class="page-map"/g)).toHaveLength(poster.plan.tiles.length);
    expect(poster.kinds).toEqual(["domain-event", "actor", "hotspot"]);
    for (const page of poster.pages) expect(attributesUnique(page.svg)).toBe(true);
  });

  it("draws each tile from the shared renderer, in the poster font, with no shadows", () => {
    const poster = posterDocument(timeline(), { layout: "tiles", paper: "A4", orientation: "landscape", measures, exportedAt: at, cover: false });
    const first = poster.pages[0]!.svg;
    expect(first).toContain(">Event 0</tspan>");
    expect(first).not.toContain(">Event 39</tspan>");
    expect(poster.pages.at(-1)!.svg).toContain(">Event 39</tspan>");
    expect(poster.pages.find((page) => page.svg.includes(">Event 20</tspan>"))!.svg).toContain('class="pivotal-line"');
    expect(first).not.toContain("es-shadow");
    expect(first).not.toMatch(/font-family="(?!Inter")/);
    expect(first).toContain(`font-family="${POSTER_FONT}"`);
    // The agent's name reads "Agent: " and the token name, as the app draws it (ADR-0205).
    expect(poster.pages.map((page) => page.svg).join("")).toContain(">Agent: Pl");
    // Footer, page numbers, crop marks, and overlap marks.
    expect(first).toContain("Returns &lt;flow&gt; · Row 1 of 1, column 1 of");
    expect(first).toContain(`>Page 1 of ${poster.plan.pageCount}</text>`);
    expect(first).toContain('class="crop-marks"');
    expect(first).not.toContain('class="overlap-mark"');
    expect(poster.pages[1]!.svg).toContain('class="overlap-mark"');
    expect(poster.pages[1]!.svg).toContain("Cut here and lay over page 1");
  });

  it("draws a tile with only what reaches into it", () => {
    const input = timeline();
    const whole = buildBoardScene(input, { measures, exportedAt: at });
    const part = buildBoardScene(input, { measures, exportedAt: at, within: { x: -100, y: -100, width: 500, height: 600 } });
    expect(whole.body.match(/class="sticky"/g)!.length).toBe(42);
    expect(part.body.match(/class="sticky"/g)!.length).toBeLessThan(5);
    // The area stays the whole board, so two tiles line up on one canvas.
    expect(part.area).toEqual(whole.area);
  });

  it("names the poster sheet in its footer and keeps a selection to its stickies", () => {
    const poster = posterDocument(timeline(), {
      layout: "poster",
      paper: "A2",
      orientation: "landscape",
      measures,
      exportedAt: at,
      formatLabel: "Big Picture",
      area: { kind: "stickies", ids: ["e0", "e1"] },
      cover: false,
    });
    expect(poster.pages).toHaveLength(1);
    expect(poster.pages[0]!.label).toBe("Poster");
    const svg = poster.pages[0]!.svg;
    expect(svg.match(/class="sticky"/g)).toHaveLength(2);
    expect(svg).toContain("Big Picture · 30 December 2026");
    expect(poster.kinds).toEqual(["domain-event"]);
  });

  it("measures with the Inter font file, as the server image does", () => {
    const require = createRequire(import.meta.url);
    const path = require.resolve("@expo-google-fonts/inter/400Regular/Inter_400Regular.ttf", {
      paths: [new URL("../../sync-server/", import.meta.url).pathname],
    });
    const measure = measureWith(fontMetrics(new Uint8Array(readFileSync(path))));
    expect(measure("Order placed", 14)).toBeGreaterThan(60);
    expect(measure("Order placed", 28)).toBeCloseTo(measure("Order placed", 14) * 2, 5);
  });
});
