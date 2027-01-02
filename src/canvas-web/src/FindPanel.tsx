import { MAX_SEARCH_LIMIT, MAX_SEARCH_QUERY, listTags, searchBoard, type SearchMatch } from "@event-storming/board-model";
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import type * as Y from "yjs";
import { IconButton } from "./IconButton";
import { chipStyle } from "./TagEditor";

type FindPanelProps = {
  doc: Y.Doc;
  /** Changes whenever the board content changes, so the matches and tags follow it. */
  revision: unknown;
  /** Moves the view to a match and marks it. */
  onShow(match: SearchMatch): void;
  /** The tag the board filters by, or null. */
  filterTag: string | null;
  onFilter(tag: string | null): void;
  onClose(): void;
};

/** The words for the place in the matches, such as "2 of 5". */
export function matchCount(index: number, total: number): string {
  if (total === 0) return "No matches";
  return `${index + 1} of ${total}`;
}

/**
 * The Find panel (ADR-0249, ADR-0250): a search over the whole board, with next and previous, and a
 * tag filter that dims every sticky and item without the tag. Enter steps forward and Shift+Enter back.
 */
export function FindPanel({ doc, revision, onShow, filterTag, onFilter, onClose }: FindPanelProps) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [index, setIndex] = useState(0);
  const field = useRef<HTMLInputElement>(null);
  const onShowRef = useRef(onShow);
  onShowRef.current = onShow;

  useEffect(() => {
    field.current?.focus();
  }, []);

  const searching = query.trim() !== "" || filterTag !== null;
  const result = useMemo(
    () =>
      searching
        ? searchBoard(doc, { query, ...(filterTag === null ? {} : { tag: filterTag }), limit: MAX_SEARCH_LIMIT })
        : { matches: [] as SearchMatch[], total: 0 },
    // The revision stands for the board content the search reads.
    [doc, query, filterTag, searching, revision],
  );
  const tags = useMemo(() => listTags(doc), [doc, revision]);
  const { matches } = result;
  const shown = matches.length === 0 ? 0 : Math.min(index, matches.length - 1);

  // A new query shows its first match, as a browser's find does.
  useEffect(() => {
    setIndex(0);
    const first = query.trim() === "" ? undefined : matches[0];
    if (first) onShowRef.current(first);
    // Only a new query moves the view. A board change keeps the view where it is.
  }, [query, filterTag]);

  function step(by: number): void {
    if (matches.length === 0) return;
    const next = (shown + by + matches.length) % matches.length;
    setIndex(next);
    onShow(matches[next]!);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>): void {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Enter") {
      event.preventDefault();
      step(event.shiftKey ? -1 : 1);
    }
  }

  return (
    <section
      className="find-panel board-float"
      aria-label="Find"
      onKeyDown={(event) => {
        if (event.key === "Escape") {
          event.stopPropagation();
          onClose();
        }
      }}
    >
      <div className="find-row">
        <label className="visually-hidden" htmlFor={`${id}-query`}>
          Search the board
        </label>
        <input
          ref={field}
          id={`${id}-query`}
          type="search"
          className="find-field"
          placeholder="Find on the board"
          maxLength={MAX_SEARCH_QUERY}
          value={query}
          aria-describedby={`${id}-count`}
          onChange={(event) => setQuery(event.target.value)}
          onKeyDown={handleKeyDown}
        />
        <span id={`${id}-count`} className="find-count" aria-live="polite">
          {searching ? matchCount(shown, result.total) : ""}
        </span>
        <IconButton icon="minus" label="Previous match" className="find-step find-previous" disabled={matches.length === 0} onClick={() => step(-1)} />
        <IconButton icon="plus" label="Next match" className="find-step find-next" disabled={matches.length === 0} onClick={() => step(1)} />
        <IconButton icon="close" label="Close find" onClick={onClose} />
      </div>
      {tags.length > 0 && (
        <div role="group" aria-label="Filter by tag" className="find-tags">
          {tags.map((tag) => (
            <button
              key={tag.name}
              type="button"
              className="find-tag tag-chip"
              style={chipStyle(tag.name)}
              aria-pressed={filterTag !== null && filterTag.toLowerCase() === tag.name.toLowerCase()}
              onClick={() => onFilter(filterTag !== null && filterTag.toLowerCase() === tag.name.toLowerCase() ? null : tag.name)}
            >
              {tag.name} <span className="find-tag-count">{tag.count}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}
