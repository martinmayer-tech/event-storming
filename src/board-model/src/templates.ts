import type * as Y from "yjs";
import {
  BoardObjectsFullError,
  MAX_CANVAS_FRAMES,
  MAX_CANVAS_LANES,
  addFrame,
  addLane,
  framesOf,
  lanesOf,
} from "./boardObjects";
import { CanvasFullError, addSticky, exceedsCanvasCap, setFormat, type Format, type StickyKind } from "./index";

/**
 * Board templates (ADR-0193). A template is plain data: the stickies, lanes, and frames a new board
 * starts with. The remote chapter of the book warns that a blank board ends as scattered clusters, so
 * each Big Picture template seeds candidate pivotal events as milestones and an empty structure.
 * The words are our own.
 */

export type TemplateSticky = { text: string; kind: StickyKind; x: number; y: number; pivotal?: true };
export type TemplateLane = { name: string; y: number; height: number };
export type TemplateFrame = { name: string; x: number; y: number; width: number; height: number };

export type BoardTemplate = {
  id: string;
  name: string;
  description: string;
  format: Format;
  stickies: readonly TemplateSticky[];
  lanes: readonly TemplateLane[];
  frames: readonly TemplateFrame[];
};

/** The gap between two milestones, wide enough for a section of events. */
const SECTION_WIDTH = 1200;
/** The line the milestones sit on, above the first lane. */
const MILESTONE_Y = -160;
/** The candidate pivotal events. A group renames them in its own words. */
const MILESTONE_TEXTS = ["Need noticed", "Commitment made", "Service delivered", "Payment settled"] as const;

const MILESTONES: readonly TemplateSticky[] = MILESTONE_TEXTS.map((text, index) => ({
  text,
  kind: "domain-event",
  x: index * SECTION_WIDTH,
  y: MILESTONE_Y,
  pivotal: true,
}));

const TIMELINE_WIDTH = MILESTONE_TEXTS.length * SECTION_WIDTH;
const LANE_HEIGHT = 480;

export const BOARD_TEMPLATES: readonly BoardTemplate[] = [
  {
    id: "blank",
    name: "Blank board",
    description: "An empty board. Start anywhere.",
    format: "big-picture",
    stickies: [],
    lanes: [],
    frames: [],
  },
  {
    id: "big-picture",
    name: "Big Picture",
    description: "Four milestone events on one timeline, two lanes, and a frame for definitions below the flow.",
    format: "big-picture",
    stickies: [
      { text: "Earliest events on the left, latest on the right. Rename the milestones to fit your story.", kind: "label", x: 0, y: -300 },
      ...MILESTONES,
    ],
    lanes: [
      { name: "Main flow", y: 0, height: LANE_HEIGHT },
      { name: "Supporting flows", y: LANE_HEIGHT, height: LANE_HEIGHT },
    ],
    frames: [{ name: "Definitions", x: 0, y: 2 * LANE_HEIGHT + 80, width: TIMELINE_WIDTH, height: 400 }],
  },
  {
    id: "big-picture-remote",
    name: "Big Picture remote",
    description:
      "The remote recipe: a braindump frame, milestone events with one frame per section, a lane for people and systems, and definitions.",
    format: "big-picture",
    stickies: [
      {
        text: "Remote recipe: 1. Braindump events in the left frame. 2. Sort them into the sections. 3. Rename the milestones. 4. Add people and systems. 5. Walk through the story.",
        kind: "label",
        x: -1600,
        y: -300,
      },
      ...MILESTONES,
    ],
    lanes: [{ name: "People and systems", y: 2 * LANE_HEIGHT + 40, height: 320 }],
    frames: [
      { name: "Braindump", x: -1600, y: 0, width: 1400, height: 2 * LANE_HEIGHT },
      ...MILESTONES.map((_, index) => ({
        name: `Section ${index + 1}`,
        x: index * SECTION_WIDTH,
        y: 0,
        width: SECTION_WIDTH - 40,
        height: 2 * LANE_HEIGHT,
      })),
      { name: "Definitions", x: 0, y: 2 * LANE_HEIGHT + 440, width: TIMELINE_WIDTH, height: 400 },
    ],
  },
];

/** The template of an id, or undefined. */
export function boardTemplate(id: string): BoardTemplate | undefined {
  return BOARD_TEMPLATES.find((template) => template.id === id);
}

export type ApplyTemplateOptions = {
  /** Writes the milestone events alone, as the tutorial's seed step does. */
  milestonesOnly?: boolean;
};

/**
 * Writes a template to the board in one transaction, so one undo or one sync carries it all.
 * Throws a RangeError for an unknown id, and a cap error when the board has no room. Either way it
 * writes nothing. The caller decides whether the board must be empty.
 */
export function applyTemplate(doc: Y.Doc, id: string, options: ApplyTemplateOptions = {}): void {
  const template = boardTemplate(id);
  if (template === undefined) throw new RangeError("Template is not one of BOARD_TEMPLATES");
  const stickies = options.milestonesOnly ? template.stickies.filter((sticky) => sticky.pivotal) : template.stickies;
  const lanes = options.milestonesOnly ? [] : template.lanes;
  const frames = options.milestonesOnly ? [] : template.frames;
  if (stickies.length === 0 && lanes.length === 0 && frames.length === 0) return;
  if (exceedsCanvasCap(doc, stickies.length)) throw new CanvasFullError();
  if (lanesOf(doc).size + lanes.length > MAX_CANVAS_LANES) throw new BoardObjectsFullError("lanes", MAX_CANVAS_LANES);
  if (framesOf(doc).size + frames.length > MAX_CANVAS_FRAMES) throw new BoardObjectsFullError("frames", MAX_CANVAS_FRAMES);
  doc.transact(() => {
    if (!options.milestonesOnly) setFormat(doc, template.format);
    for (const lane of lanes) addLane(doc, lane);
    for (const frame of frames) addFrame(doc, frame);
    for (const sticky of stickies) addSticky(doc, sticky);
  });
}
