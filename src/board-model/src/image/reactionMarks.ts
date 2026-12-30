import type { ReactionId } from "../reactions";

/**
 * Small vector marks for the seven reactions, each on a 12 pixel square (ADR-0206). The server's PNG
 * rasteriser holds no emoji font, so it draws these in place of the emoji. Every other image writes the
 * emoji itself, as the scene draws it.
 */

const FACE = "#f6c445";
const FACE_EDGE = "#a36b00";
const INK = "#4a2c0a";

const THUMB =
  `<path d="M1 5.6h2.4v5.8H1z" fill="${FACE}" stroke="${FACE_EDGE}" stroke-width="0.8" stroke-linejoin="round"/>` +
  `<path d="M3.4 5.6 5.9 1.2c.9-.4 1.8.2 1.5 1.3L6.9 4.6h3.4c.8 0 1.4.7 1.2 1.5l-1 4.3c-.2.6-.7 1-1.3 1H3.4z" fill="${FACE}" stroke="${FACE_EDGE}" stroke-width="0.8" stroke-linejoin="round"/>`;

export const REACTION_MARKS: Readonly<Record<ReactionId, string>> = {
  "thumbs-up": THUMB,
  "thumbs-down": `<g transform="rotate(180 6 6)">${THUMB}</g>`,
  heart: `<path d="M6 11.2 1.5 6.6A2.7 2.7 0 0 1 6 3.1a2.7 2.7 0 0 1 4.5 3.5z" fill="#e0245e"/>`,
  laugh:
    `<circle cx="6" cy="6" r="5.4" fill="${FACE}" stroke="${FACE_EDGE}" stroke-width="0.8"/>` +
    `<path d="M3 5.2q1-1.2 2 0M7 5.2q1-1.2 2 0" fill="none" stroke="${INK}" stroke-width="0.9" stroke-linecap="round"/>` +
    `<path d="M3.2 7h5.6a2.8 2.8 0 0 1-5.6 0z" fill="${INK}"/>` +
    `<circle cx="1.4" cy="6.8" r="1.1" fill="#5dadec"/><circle cx="10.6" cy="6.8" r="1.1" fill="#5dadec"/>`,
  surprise:
    `<circle cx="6" cy="6" r="5.4" fill="${FACE}" stroke="${FACE_EDGE}" stroke-width="0.8"/>` +
    `<circle cx="4.1" cy="4.8" r="0.8" fill="${INK}"/><circle cx="7.9" cy="4.8" r="0.8" fill="${INK}"/>` +
    `<ellipse cx="6" cy="8.3" rx="1.4" ry="1.8" fill="${INK}"/>`,
  question:
    `<path d="M3.9 4.3a2.1 2.1 0 1 1 3.3 1.7c-.8.6-1.2 1-1.2 2" fill="none" stroke="#d93025" stroke-width="1.9" stroke-linecap="round"/>` +
    `<circle cx="6" cy="10.4" r="1.1" fill="#d93025"/>`,
  fire:
    `<path d="M6 .8c.6 2.2 4.4 3.7 4.4 7a4.4 4.4 0 0 1-8.8 0c0-1.7 1-2.7 1.8-3.4.1 1.2.6 2 1.4 2.3C4.4 4.7 5.2 2.4 6 .8z" fill="#f4900c"/>` +
    `<path d="M6 11.4a2.2 2.2 0 0 1-2.2-2.2c0-1.4 1.4-2 2.2-3.6.8 1.6 2.2 2.2 2.2 3.6A2.2 2.2 0 0 1 6 11.4z" fill="#ffcc4d"/>`,
};
