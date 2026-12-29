/**
 * The guide for short sticky text (ADR-0199). The product sets no hard limit, since people may write
 * more and the board fits long text. Agents keep stickies short so the board stays readable.
 */
export const CONCISE_RULE =
  "Keep sticky text short. A domain event takes two to five words in the past tense, such as \"Order placed\". " +
  "Other kinds take a short phrase of up to about eight words. Put detail in a note or a glossary sticky, not on the sticky.";
