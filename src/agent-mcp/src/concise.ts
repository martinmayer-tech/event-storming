/**
 * The guide for short sticky text (ADR-0199). The product sets no hard limit, since people may write
 * more and the board fits long text. Agents keep stickies short so the board stays readable.
 */
export const CONCISE_RULE =
  "Keep sticky text short. A domain event takes two to five words in the past tense, such as \"Order placed\". " +
  "Other kinds take a short phrase of up to about eight words. Put detail in a note or a glossary sticky, not on the sticky.";

/**
 * The guide for the dense wall (ADR-0200). Real boards are packed, so agents leave the layout's slight
 * overlaps alone and tidy only on request.
 */
export const DENSE_RULE =
  "A dense, slightly messy wall is normal. The layout packs stickies close, and some overlap at the edges, as on a real wall. " +
  "Call arrange_board only when people ask for a tidy board.";
