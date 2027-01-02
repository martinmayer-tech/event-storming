/**
 * Rich text on the board (ADR-0251): the stored Markdown subset turns into PixiJS tagged runs. Only three
 * private tag names carry styles. Each `<` of typed text gains a zero-width space, so no typed tag can match
 * one, and the canvas draws every other character as text. No HTML is built, so no script can run.
 */
import { hasRichMarks, linePrefix, parseRichText, type RichRun } from "@event-storming/board-model";

/** The private tag names. A typed `<rt-b>` never matches, as its `<` gains a zero-width space. */
const TAG = { bold: "rt-b", italic: "rt-i", link: "rt-a" } as const;
const ZERO_WIDTH_SPACE = "\u200b";

/** The colour of link text on a light fill. */
export const LINK_COLOUR = "#0b57d0";

/** The tag styles every rich text node takes. */
export const RICH_TAG_STYLES = {
  [TAG.bold]: { fontWeight: "700" as const },
  [TAG.italic]: { fontStyle: "italic" as const },
  [TAG.link]: { fill: LINK_COLOUR },
};

/** Keeps typed text from opening a tag. */
export function escapeTags(text: string): string {
  return text.replaceAll("<", `<${ZERO_WIDTH_SPACE}`);
}

function runText(run: RichRun): string {
  let text = escapeTags(run.text);
  if (run.link !== undefined) text = `<${TAG.link}>${text}</${TAG.link}>`;
  if (run.italic) text = `<${TAG.italic}>${text}</${TAG.italic}>`;
  if (run.bold) text = `<${TAG.bold}>${text}</${TAG.bold}>`;
  return text;
}

/**
 * The tagged text for a stored text, or the escaped text when it holds no mark. `rich` tells whether any
 * style run came out, so the caller can skip the tag styles for plain text.
 */
export function taggedText(text: string): { value: string; rich: boolean } {
  if (!hasRichMarks(text)) return { value: escapeTags(text), rich: false };
  let rich = false;
  const lines = parseRichText(text).map((line) => {
    if (line.kind !== "plain") rich = true;
    const body = line.runs
      .map((run) => {
        if (run.bold || run.italic || run.link !== undefined) rich = true;
        return runText(run);
      })
      .join("");
    return escapeTags(linePrefix(line)) + body;
  });
  return { value: lines.join("\n"), rich };
}
