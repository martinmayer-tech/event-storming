/**
 * The board image module (ADR-0203): the sticky styles and text fit rule the scene draws with, the
 * structure look, the SVG renderer, and the PNG writer. canvas-web and sync-server both import it.
 */
export * from "./badgeLook";
export * from "./boardLook";
export * from "./boardSvg";
export * from "./compareSvg";
export * from "./fontMetrics";
export * from "./poster";
export * from "./png";
export * from "./stickyStyles";
export * from "./stickyText";

/** The scales a person or an agent picks from. Any scale up to 4 renders, as a largest side asks for. */
export const IMAGE_SCALES = [1, 2, 4] as const;
export const MAX_IMAGE_SCALE = 4;
