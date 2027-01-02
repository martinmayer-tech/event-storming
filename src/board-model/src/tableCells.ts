/**
 * Table cells (ADR-0254): the pure rules and edits of a table item's `cells`, a list of rows of
 * strings. `items.ts` checks and writes them, so this file imports nothing from it.
 */

export const MAX_TABLE_ROWS = 50;
export const MAX_TABLE_COLUMNS = 20;
/** The longest cell, and the most text one table holds, in code points. */
export const MAX_TABLE_CELL_LENGTH = 500;
export const MAX_TABLE_TEXT_LENGTH = 20_000;
/** A new table: 3 rows of 3 columns in a 360 by 160 box. */
export const DEFAULT_TABLE_SIZE = { rows: 3, cols: 3, width: 360, height: 160 };

export type TableCells = string[][];
export type CellEdit = { row: number; col: number; text: string };
export type TableAxis = "row" | "column";

// Line breaks and tabs stay. Every other control character goes.
// eslint-disable-next-line no-control-regex
const CONTROL_PATTERN = /[\u0000-\u0008\u000b-\u001f\u007f]/;

/** Returns the first broken rule of a cells value, or null. */
export function cellsReason(value: unknown): string | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_TABLE_ROWS) return `cells needs 1 to ${MAX_TABLE_ROWS} rows`;
  let width = -1;
  let total = 0;
  for (const row of value) {
    if (!Array.isArray(row) || row.length < 1 || row.length > MAX_TABLE_COLUMNS) return `cells needs rows of 1 to ${MAX_TABLE_COLUMNS} columns`;
    if (width !== -1 && row.length !== width) return "cells needs rows of one length";
    width = row.length;
    for (const cell of row) {
      if (typeof cell !== "string") return "cells holds a value that is not a string";
      const length = [...cell].length;
      if (length > MAX_TABLE_CELL_LENGTH) return `cells holds a cell over ${MAX_TABLE_CELL_LENGTH} characters`;
      if (CONTROL_PATTERN.test(cell)) return "cells holds a control character";
      total += length;
    }
  }
  if (total > MAX_TABLE_TEXT_LENGTH) return `cells holds over ${MAX_TABLE_TEXT_LENGTH} characters`;
  return null;
}

/** Returns the first broken rule of a list of cell edits, or null. */
export function cellEditsReason(value: unknown): string | null {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_TABLE_ROWS * MAX_TABLE_COLUMNS) return "cellEdits needs 1 to 1000 edits";
  for (const edit of value) {
    if (typeof edit !== "object" || edit === null || Array.isArray(edit)) return "cellEdits holds an edit that is not an object";
    const { row, col, text } = edit as Record<string, unknown>;
    if (Object.keys(edit).some((key) => key !== "row" && key !== "col" && key !== "text")) return "cellEdits holds an unknown field";
    if (!Number.isInteger(row) || (row as number) < 0 || (row as number) >= MAX_TABLE_ROWS) return "cellEdits holds a row outside the table";
    if (!Number.isInteger(col) || (col as number) < 0 || (col as number) >= MAX_TABLE_COLUMNS) return "cellEdits holds a column outside the table";
    if (typeof text !== "string") return "cellEdits holds a text that is not a string";
  }
  return null;
}

export function emptyCells(rows: number, cols: number): TableCells {
  return Array.from({ length: rows }, () => Array.from({ length: cols }, () => ""));
}

/** The cells with each edit applied. Throws a RangeError for a cell outside the table. */
export function applyCellEdits(cells: readonly (readonly string[])[], edits: readonly CellEdit[]): TableCells {
  const next = cells.map((row) => [...row]);
  for (const edit of edits) {
    const row = next[edit.row];
    if (!row || edit.col >= row.length) throw new RangeError("cellEdits holds a cell outside the table");
    row[edit.col] = edit.text;
  }
  return next;
}

/** The cells with an empty row or column added before `index`, or null past the limit. */
export function insertLine(cells: readonly (readonly string[])[], axis: TableAxis, index: number): TableCells | null {
  const cols = cells[0]?.length ?? 0;
  if (axis === "row") {
    if (cells.length >= MAX_TABLE_ROWS) return null;
    const at = Math.max(0, Math.min(cells.length, index));
    const next = cells.map((row) => [...row]);
    next.splice(at, 0, Array.from({ length: cols }, () => ""));
    return next;
  }
  if (cols >= MAX_TABLE_COLUMNS) return null;
  const at = Math.max(0, Math.min(cols, index));
  return cells.map((row) => {
    const next = [...row];
    next.splice(at, 0, "");
    return next;
  });
}

/** The cells with the row or column at `index` gone, or null when it is the last one or absent. */
export function removeLine(cells: readonly (readonly string[])[], axis: TableAxis, index: number): TableCells | null {
  const cols = cells[0]?.length ?? 0;
  if (axis === "row") {
    if (cells.length <= 1 || index < 0 || index >= cells.length) return null;
    return cells.filter((_, at) => at !== index).map((row) => [...row]);
  }
  if (cols <= 1 || index < 0 || index >= cols) return null;
  return cells.map((row) => row.filter((_, at) => at !== index));
}

type Box = { x: number; y: number; width: number; height: number; cells?: readonly (readonly string[])[] };

/** The cell under a canvas point, or null outside the table. Columns and rows share the box evenly. */
export function tableCellAt(item: Box, point: { x: number; y: number }): { row: number; col: number } | null {
  const rows = item.cells?.length ?? 0;
  const cols = item.cells?.[0]?.length ?? 0;
  if (rows === 0 || cols === 0) return null;
  const dx = point.x - item.x;
  const dy = point.y - item.y;
  if (dx < 0 || dy < 0 || dx > item.width || dy > item.height) return null;
  return {
    row: Math.min(rows - 1, Math.floor((dy / item.height) * rows)),
    col: Math.min(cols - 1, Math.floor((dx / item.width) * cols)),
  };
}

/** The box of one cell, relative to the table's corner. */
export function tableCellBox(item: Box, row: number, col: number): { x: number; y: number; width: number; height: number } {
  const rows = Math.max(1, item.cells?.length ?? 1);
  const cols = Math.max(1, item.cells?.[0]?.length ?? 1);
  const width = item.width / cols;
  const height = item.height / rows;
  return { x: col * width, y: row * height, width, height };
}
