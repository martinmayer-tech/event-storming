/**
 * Rich text (ADR-0251): a Markdown subset inside the plain text fields of stickies and items. This pure
 * parser feeds the board, the board image, search, and reports. It never builds markup: each reader
 * draws runs itself, so no text reaches a DOM or runs as script.
 *
 * - `**bold**`, and `*italic*` or `_italic_`, with no space inside the marks
 * - a line that starts `- `, `* `, or `+ ` is a bullet
 * - a line that starts with a number, a full stop, and a space is a numbered item
 * - `[label](address)` is a link when the address starts `http://`, `https://`, or `mailto:`
 *
 * Any other mark stays as typed.
 */

export type RichRun = { text: string; bold?: true; italic?: true; link?: string };
export type RichLine = { kind: "plain" | "bullet" | "number"; marker?: string; runs: RichRun[] };
export type RichLink = { label: string; url: string };

/** The bullet a list line draws. */
export const BULLET = "\u2022";

const LINK_ADDRESS = /^(https?:\/\/|mailto:)[^\s()<>]+$/i;
const BULLET_LINE = /^[-*+] (.*)$/s;
const NUMBER_LINE = /^(\d{1,4}\.) (.*)$/s;
const MARK_HINT = /[*_[]|^[-+] |^\d{1,4}\. /m;

/** Whether the text may hold a mark, a cheap test before a parse. */
export function hasRichMarks(text: string): boolean {
  return MARK_HINT.test(text);
}

/** Whether an address may be a link: http, https, or mailto, with no space or bracket. */
export function isLinkAddress(value: string): boolean {
  return value.length <= 2048 && LINK_ADDRESS.test(value);
}

const isWordChar = (char: string | undefined): boolean => char !== undefined && /[\p{L}\p{N}]/u.test(char);
const isSpace = (char: string | undefined): boolean => char === undefined || /\s/.test(char);

type Flags = { bold?: true; italic?: true };

function push(runs: RichRun[], text: string, flags: Flags, link?: string): void {
  if (text === "") return;
  const last = runs[runs.length - 1];
  if (last && last.bold === flags.bold && last.italic === flags.italic && last.link === link && link === undefined) {
    last.text += text;
    return;
  }
  const run: RichRun = { text };
  if (flags.bold) run.bold = true;
  if (flags.italic) run.italic = true;
  if (link !== undefined) run.link = link;
  runs.push(run);
}

/** Finds the close of an emphasis mark that opens at `from`, or -1. */
function closeOf(text: string, mark: string, from: number): number {
  const start = from + mark.length;
  if (isSpace(text[start])) return -1;
  let index = start;
  while (index < text.length) {
    const found = text.indexOf(mark, index);
    if (found === -1) return -1;
    const inner = found > start && !isSpace(text[found - 1]);
    // A single star never closes on a double one, and an underscore needs a word edge after it.
    const single = mark.length === 1 && mark === "*" && text[found + 1] === "*";
    const edge = mark !== "_" || !isWordChar(text[found + 1]);
    if (inner && !single && edge) return found;
    index = found + 1;
  }
  return -1;
}

function parseInline(text: string, flags: Flags, runs: RichRun[]): void {
  let plain = "";
  let index = 0;
  const flush = () => {
    push(runs, plain, flags);
    plain = "";
  };
  while (index < text.length) {
    const char = text[index]!;
    if (char === "[") {
      const labelEnd = text.indexOf("](", index + 1);
      const close = labelEnd === -1 ? -1 : text.indexOf(")", labelEnd + 2);
      if (labelEnd > index + 1 && close !== -1 && !text.slice(index + 1, labelEnd).includes("\n")) {
        const url = text.slice(labelEnd + 2, close);
        if (isLinkAddress(url)) {
          flush();
          push(runs, text.slice(index + 1, labelEnd), flags, url);
          index = close + 1;
          continue;
        }
      }
    } else if (char === "*" && text[index + 1] === "*" && !flags.bold) {
      const close = closeOf(text, "**", index);
      if (close !== -1) {
        flush();
        parseInline(text.slice(index + 2, close), { ...flags, bold: true }, runs);
        index = close + 2;
        continue;
      }
    } else if ((char === "*" || char === "_") && !flags.italic && text[index + 1] !== "*" && !(char === "_" && isWordChar(text[index - 1]))) {
      const close = closeOf(text, char, index);
      if (close !== -1) {
        flush();
        parseInline(text.slice(index + 1, close), { ...flags, italic: true }, runs);
        index = close + 1;
        continue;
      }
    }
    plain += char;
    index++;
  }
  flush();
}

/** Parses text into lines of runs. Plain text comes back as one plain run per line. */
export function parseRichText(text: string): RichLine[] {
  return text.split("\n").map((source): RichLine => {
    const runs: RichRun[] = [];
    const bullet = BULLET_LINE.exec(source);
    if (bullet) {
      parseInline(bullet[1]!, {}, runs);
      return { kind: "bullet", runs };
    }
    const number = NUMBER_LINE.exec(source);
    if (number) {
      parseInline(number[2]!, {}, runs);
      return { kind: "number", marker: number[1]!, runs };
    }
    parseInline(source, {}, runs);
    return { kind: "plain", runs };
  });
}

/** The prefix a list line draws before its runs. */
export function linePrefix(line: RichLine): string {
  if (line.kind === "bullet") return `${BULLET} `;
  if (line.kind === "number") return `${line.marker} `;
  return "";
}

/** The words of the text with the marks gone, and a dot before each bullet. */
export function plainText(text: string): string {
  if (!hasRichMarks(text)) return text;
  return parseRichText(text)
    .map((line) => linePrefix(line) + line.runs.map((run) => run.text).join(""))
    .join("\n");
}

/** Each link of the text, in order. */
export function linksOf(text: string): RichLink[] {
  if (!text.includes("](")) return [];
  const links: RichLink[] = [];
  for (const line of parseRichText(text)) {
    for (const run of line.runs) if (run.link !== undefined) links.push({ label: run.text, url: run.link });
  }
  return links;
}
