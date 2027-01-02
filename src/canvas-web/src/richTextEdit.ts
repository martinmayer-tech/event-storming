/**
 * The format bar's edits (ADR-0251). Each takes the field text and its selection, and gives the new text
 * and the selection to restore. The marks are the stored Markdown subset, so the edits need no HTML.
 */

export type FieldEdit = { value: string; start: number; end: number };
export type FormatAction = "bold" | "italic" | "list" | "link";

/** Puts a mark around the selection, or takes it away when the selection already sits inside one. */
function wrap(value: string, start: number, end: number, mark: string): FieldEdit {
  const before = value.slice(0, start);
  const after = value.slice(end);
  if (before.endsWith(mark) && after.startsWith(mark)) {
    return { value: before.slice(0, -mark.length) + value.slice(start, end) + after.slice(mark.length), start: start - mark.length, end: end - mark.length };
  }
  const chosen = value.slice(start, end);
  return { value: before + mark + chosen + mark + after, start: start + mark.length, end: end + mark.length };
}

/** Starts each chosen line with "- ", or takes the marks away when every chosen line has one. */
function list(value: string, start: number, end: number): FieldEdit {
  const from = value.lastIndexOf("\n", start - 1) + 1;
  const lineEnd = value.indexOf("\n", end);
  const to = lineEnd === -1 ? value.length : lineEnd;
  const lines = value.slice(from, to).split("\n");
  const marked = lines.every((line) => line.startsWith("- "));
  const next = lines.map((line) => (marked ? line.slice(2) : `- ${line}`)).join("\n");
  const shift = marked ? -2 : 2;
  return {
    value: value.slice(0, from) + next + value.slice(to),
    start: Math.max(from, start + shift),
    end: Math.max(from, end + shift * lines.length),
  };
}

/** Turns the selection into a link label and selects the address, so the person types it next. */
function link(value: string, start: number, end: number): FieldEdit {
  const label = value.slice(start, end) || "link";
  const address = "https://";
  const text = `[${label}](${address})`;
  const at = start + label.length + 3;
  return { value: value.slice(0, start) + text + value.slice(end), start: at, end: at + address.length };
}

export function applyFormat(action: FormatAction, value: string, start: number, end: number): FieldEdit {
  if (action === "bold") return wrap(value, start, end, "**");
  if (action === "italic") return wrap(value, start, end, "*");
  if (action === "list") return list(value, start, end);
  return link(value, start, end);
}

/** The format action of a Ctrl or Cmd key, or null. */
export function formatKey(key: string): FormatAction | null {
  const lower = key.toLowerCase();
  if (lower === "b") return "bold";
  if (lower === "i") return "italic";
  if (lower === "k") return "link";
  return null;
}
