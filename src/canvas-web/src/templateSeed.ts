/** Applies a board template to a new board once (ADR-0193). */
import { applyTemplate, boardTemplate, framesOf, lanesOf, stickiesOf } from "@event-storming/board-model";
import { useEffect, useRef } from "react";
import type * as Y from "yjs";

/**
 * Reads the template id from a `/new` address query. It keeps a known template and drops Blank,
 * since a blank board needs no seed.
 */
export function templateFromSearch(search: string): string | undefined {
  const value = new URLSearchParams(search).get("template");
  if (!value || value === "blank" || boardTemplate(value) === undefined) return undefined;
  return value;
}

function isEmptyBoard(doc: Y.Doc): boolean {
  return stickiesOf(doc).size === 0 && lanesOf(doc).size === 0 && framesOf(doc).size === 0;
}

/**
 * Writes the template once, to an empty board the person may edit. The first chance to seed decides:
 * a board that holds anything then never gets the template, and a later edit that empties it does not
 * bring the template back.
 */
export function useTemplateSeed(doc: Y.Doc, template: string | undefined, canSeed: boolean): void {
  const decided = useRef(false);
  useEffect(() => {
    if (template === undefined || !canSeed || decided.current) return;
    decided.current = true;
    if (!isEmptyBoard(doc)) return;
    try {
      applyTemplate(doc, template);
    } catch {
      // An unknown id or a full board writes nothing, so the board stays as it is.
    }
  }, [doc, template, canSeed]);
}
