import { inflateSync } from "node:zlib";
import { deflateSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import type { Sticky } from "../src/index";
import {
  DEFAULT_IMAGE_INCLUDE,
  ImageAreaError,
  LANE_GUTTER,
  PIVOTAL_LINE_COLOUR,
  approximateMeasure,
  assemblePng,
  boardImageText,
  boardSvgDocument,
  buildBoardScene,
  crc32,
  filterRows,
  imageArea,
  imageSize,
  insertPngText,
  pngSize,
  readPngText,
  renderBoardSvg,
  xmlText,
  type BoardImageInput,
} from "../src/image";
import { MARK_EDGE, MARK_INK, NAME_INSET, nameSpot } from "../src/image/badgeLook";
import { STICKY_STYLES } from "../src/image/stickyStyles";

const measures = { plain: approximateMeasure, bold: approximateMeasure };
const at = new Date("2026-12-30T10:00:00.000Z");

function sticky(id: string, kind: Sticky["kind"], text: string, x: number, y: number, extra: Partial<Sticky> = {}): Sticky {
  return { id, kind, text, x, y, createdAt: 1, ...extra };
}

const board: BoardImageInput = {
  name: "Checkout & returns",
  stickies: [
    sticky("e1", "domain-event", "Order placed", 0, 0, { author: "agent:t1" }),
    sticky("e2", "domain-event", "Payment taken", 400, 0, { pivotal: true, validated: true }),
    sticky("h1", "hotspot", "Why do refunds take a week to reach the customer?", 200, 300, { rephrase: true }),
    sticky("g1", "glossary", "Order: what a customer buys", 0, 600, { note: "kept in the ledger" }),
  ],
  lanes: [{ id: "l1", name: "Customer", y: -40, height: 240, createdAt: 1 }],
  frames: [{ id: "f1", name: "Refunds", x: 150, y: 250, width: 400, height: 300, createdAt: 1 }],
  connectors: [{ id: "c1", from: "e1", to: "e2", createdAt: 1 }],
  authorNames: new Map([["agent:t1", "Planner bot"]]),
};

describe("board image renderer (ADR-0203)", () => {
  it("draws every sticky with its kind, fitted text, and turned diamond text", () => {
    const { svg, width, height } = renderBoardSvg(board, { measures, exportedAt: at });
    expect(svg.startsWith('<svg xmlns="http://www.w3.org/2000/svg"')).toBe(true);
    expect(svg.match(/class="sticky"/g)).toHaveLength(4);
    expect(svg).toContain('data-kind="hotspot"');
    expect(svg).toContain(">Domain event</tspan>");
    expect(svg).toContain(">Order placed</tspan>");
    // The hotspot turns its shape and its text together, 45 degrees about its box centre.
    expect(svg).toMatch(/<g transform="translate\([\d.]+ [\d.]+\) rotate\(45\) translate\(-60 -60\)"><polygon/);
    // The long hotspot text wraps to several lines inside its square.
    const hotspot = svg.slice(svg.indexOf('data-kind="hotspot"'));
    expect((hotspot.slice(0, hotspot.indexOf("</g></g>")).match(/<tspan/g) ?? []).length).toBeGreaterThan(3);
    expect(width).toBeGreaterThan(600);
    expect(height).toBeGreaterThan(700);
  });

  it("draws a dashed dark grey line through the whole image at each pivotal event", () => {
    const { svg, area } = renderBoardSvg(board, { measures, exportedAt: at });
    const line = svg.match(/<line class="pivotal-line"[^>]*>/)?.[0] ?? "";
    expect(line).toContain(`stroke="${PIVOTAL_LINE_COLOUR}"`);
    expect(line).toContain('stroke-dasharray="10 6"');
    expect(line).toContain(`y1="${area.y}"`);
    expect(line).toContain(`y2="${area.y + area.height}"`);
    // The pivotal card is 208 wide, so the line runs through its centre.
    expect(line).toContain('x1="504"');
  });

  it("draws lanes, frames, connectors, shadows, and the workshop marks", () => {
    const { svg } = renderBoardSvg(board, { measures, exportedAt: at });
    expect(svg).toContain('class="lane"');
    expect(svg).toContain(">Customer</tspan>");
    expect(svg).toContain('class="frame"');
    expect(svg).toContain(">Refunds</tspan>");
    expect(svg).toContain('class="connector"');
    expect(svg).toContain('filter="url(#es-shadow)"');
    expect(svg).toContain(">Agent: Planner bot</tspan>");
    // The validated tick, the rephrase flag, and the note marker.
    expect(svg).toContain('fill="#1f7a4d"');
    expect(svg).toContain(">T</text>");
    expect(svg.indexOf('class="lane"')).toBeLessThan(svg.indexOf('class="shadows"'));
    expect(svg.indexOf('class="shadows"')).toBeLessThan(svg.indexOf('class="connector"'));
    expect(svg.indexOf('class="connector"')).toBeLessThan(svg.indexOf('class="sticky"'));
  });

  it("leaves out each part the options turn off, and adds the grid only on request", () => {
    const off = { lanes: false, frames: false, connectors: false, pivotal: false, authors: false, grid: true };
    const { svg } = renderBoardSvg(board, { measures, include: off, exportedAt: at });
    expect(svg).not.toContain('class="lane"');
    expect(svg).not.toContain('class="frame"');
    expect(svg).not.toContain('class="connector"');
    expect(svg).not.toContain("pivotal-line");
    expect(svg).not.toContain("Planner bot");
    expect(svg).toContain('id="es-grid"');
    expect(DEFAULT_IMAGE_INCLUDE.grid).toBe(false);
  });

  it("frames the whole board with a gutter for the lane tabs", () => {
    const { box } = imageArea(board, { kind: "board" }, DEFAULT_IMAGE_INCLUDE);
    expect(box.x).toBe(-40 - LANE_GUTTER);
    expect(box.y).toBe(-80);
    const noLanes = imageArea(board, { kind: "board" }, { ...DEFAULT_IMAGE_INCLUDE, lanes: false });
    expect(noLanes.box.x).toBe(-40);
  });

  it("shows one frame, one lane, chosen stickies, or a rectangle", () => {
    expect(imageArea(board, { kind: "frame", id: "f1" }, DEFAULT_IMAGE_INCLUDE).box).toEqual({ x: 134, y: 206, width: 432, height: 360 });
    const lane = imageArea(board, { kind: "lane", id: "l1" }, DEFAULT_IMAGE_INCLUDE).box;
    expect(lane.y).toBe(-56);
    expect(lane.height).toBe(272);
    const chosen = buildBoardScene(board, { measures, area: { kind: "stickies", ids: ["E1"] }, exportedAt: at });
    expect(chosen.body.match(/class="sticky"/g)).toHaveLength(1);
    // A connector draws only when the image holds both of its ends.
    expect(chosen.body).not.toContain('class="connector"');
    const rect = buildBoardScene(board, { measures, area: { kind: "rect", x: 0, y: 0, width: 200, height: 120 }, exportedAt: at });
    expect(rect.area).toEqual({ x: 0, y: 0, width: 200, height: 120 });
    expect(rect.body).toContain(">Order placed</tspan>");
    expect(rect.body).not.toContain(">Payment taken</tspan>");
  });

  it("refuses an area that names a frame, lane, or sticky the board does not hold", () => {
    expect(() => imageArea(board, { kind: "frame", id: "nope" }, DEFAULT_IMAGE_INCLUDE)).toThrow(ImageAreaError);
    expect(() => imageArea(board, { kind: "lane", id: "nope" }, DEFAULT_IMAGE_INCLUDE)).toThrow("lane-not-found");
    expect(() => imageArea(board, { kind: "stickies", ids: ["nope"] }, DEFAULT_IMAGE_INCLUDE)).toThrow("stickies-not-found");
  });

  it("scales the pixel size, and draws a transparent background on request", () => {
    const plain = renderBoardSvg(board, { measures, exportedAt: at });
    const double = renderBoardSvg(board, { measures, scale: 2, background: "transparent", exportedAt: at });
    expect(double.width).toBe(plain.width * 2);
    expect(plain.svg).toContain('fill="#f5f5f2"');
    expect(double.svg).not.toContain('fill="#f5f5f2"');
    expect(imageSize({ x: 0, y: 0, width: 0.2, height: 0.2 }, 1)).toEqual({ width: 1, height: 1 });
  });

  it("records the board name and export time, and escapes text", () => {
    const { svg, scene } = renderBoardSvg(board, { measures, exportedAt: at });
    expect(svg).toContain("<title>Checkout &amp; returns</title>");
    expect(svg).toContain('data-exported-at="2026-12-30T10:00:00.000Z"');
    expect(xmlText('<a href="x">\u0001&\'')).toBe("&lt;a href=&quot;x&quot;&gt;&amp;&apos;");
    const strip = boardSvgDocument(scene, { width: 100, height: 50 }, { x: 0, y: 10, width: 200, height: 100 });
    expect(strip).toContain('viewBox="0 10 200 100"');
  });

  it("draws an empty board as a plain sheet", () => {
    const { svg, area } = renderBoardSvg({ stickies: [] }, { measures, exportedAt: at });
    expect(area).toEqual({ x: 0, y: 0, width: 640, height: 400 });
    expect(svg).toContain("<title>Board</title>");
  });
});

describe("0000203: the sticky look in a board image (ADR-0205)", () => {
  const looks: BoardImageInput = {
    name: "Looks",
    stickies: [
      sticky("h1", "hotspot", "When does it expire?", 0, 0, { author: "u1" }),
      sticky("o1", "opportunity", "Remind people", 300, 0, { author: "agent:t1" }),
      sticky("e1", "domain-event", "Token issued", 0, 300, { author: "agent:t1" }),
      sticky("a1", "aggregate", "Token", 300, 300),
    ],
    lanes: [],
    frames: [],
    connectors: [],
    authorNames: new Map([
      ["u1", "Alice"],
      ["agent:t1", "Claude"],
    ]),
  };

  it("turns the author's name with a diamond, inside its lower edge", () => {
    const { svg } = renderBoardSvg(looks, { measures, exportedAt: at });
    const spot = nameSpot(STICKY_STYLES.hotspot);
    const hotspot = svg.slice(svg.indexOf('data-kind="hotspot"'), svg.indexOf('data-kind="opportunity"'));
    expect(hotspot).toContain(`<g transform="translate(${Number(spot.x.toFixed(2))} ${Number(spot.y.toFixed(2))}) rotate(45)"><text`);
    expect(hotspot).toMatch(/rotate\(45\)"><text[^>]*><tspan x="0" y="[\d.]+">Alice<\/tspan>/);
    const opportunity = svg.slice(svg.indexOf('data-kind="opportunity"'));
    expect(opportunity).toMatch(/rotate\(45\)"><text[^>]*><tspan x="0" y="[\d.]+">Agent: Claude<\/tspan>/);
  });

  it("draws no spark, and writes Agent: on an upright agent sticky at the normal inset", () => {
    const { svg } = renderBoardSvg(looks, { measures, exportedAt: at });
    expect(svg).not.toContain("<polygon points=\"8,2.5");
    const event = svg.slice(svg.indexOf('data-kind="domain-event"'), svg.indexOf('data-kind="aggregate"'));
    expect(event).toContain(`<tspan x="${NAME_INSET}"`);
    expect(event).toContain(">Agent: Claude</tspan>");
    expect(event).not.toContain(`fill="${MARK_INK}" stroke="${MARK_EDGE}"/><polygon`);
  });

  it("draws the aggregate in its pale teal with the darker teal edge", () => {
    const { svg } = renderBoardSvg(looks, { measures, exportedAt: at });
    const aggregate = svg.slice(svg.indexOf('data-kind="aggregate"'));
    expect(aggregate).toContain(`fill="${STICKY_STYLES.aggregate.fill}" stroke="${STICKY_STYLES.aggregate.edge}" stroke-opacity="1"`);
  });
});

describe("PNG writer (ADR-0203)", () => {
  it("computes the standard CRC-32", () => {
    expect(crc32(new TextEncoder().encode("IEND"))).toBe(0xae426082);
  });

  it("assembles a valid RGBA PNG from compressed rows, with the text chunks", () => {
    const rgba = new Uint8Array([255, 0, 0, 255, 0, 255, 0, 128, 0, 0, 255, 255, 0, 0, 0, 0]);
    const rows = filterRows(rgba, 2, 2);
    const png = assemblePng(2, 2, deflateSync(rows), boardImageText("Bürger board", "2026-12-30T10:00:00.000Z"));
    expect(pngSize(png)).toEqual({ width: 2, height: 2 });
    expect(readPngText(png)).toEqual({ Title: "Bürger board", "Creation Time": "2026-12-30T10:00:00.000Z", Software: "Event Storming Canvas" });
    // The image data inflates back to the filtered rows.
    const idat = png.indexOf(0x49, 33);
    expect(String.fromCharCode(...png.subarray(idat, idat + 4))).toBe("IDAT");
    const length = new DataView(png.buffer).getUint32(idat - 4);
    expect(new Uint8Array(inflateSync(png.subarray(idat + 4, idat + 4 + length)))).toEqual(rows);
  });

  it("adds text chunks after the header of an existing PNG", () => {
    const png = assemblePng(1, 1, deflateSync(new Uint8Array([0, 1, 2, 3, 4])), {});
    const marked = insertPngText(png, { Title: "Board" });
    expect(readPngText(marked)).toEqual({ Title: "Board" });
    expect(marked.length).toBeGreaterThan(png.length);
    expect(() => insertPngText(new Uint8Array(10), {})).toThrow("not a PNG");
  });
});
