/** The people of the Workshop panel, each with their colour, and the author strip switch (ADR-0191). */
import "./people.css";
import { useId, useMemo } from "react";
import { authorColour } from "./authorColour";
import type { WorkshopSectionProps } from "./workshopSection";

type PersonRow = { subject: string; name: string; you: boolean; pins: number };

/** "1 pin" or "3 pins". */
function pinCount(count: number): string {
  return count === 1 ? "1 pin" : `${count} pins`;
}

export function PeopleSection({ data, self, showAuthors, onShowAuthors }: WorkshopSectionProps) {
  const headingId = useId();
  const rows = useMemo(() => {
    const names = new Map(data.people);
    if (self && !names.has(self.id)) names.set(self.id, self.name);
    const list: PersonRow[] = [...names].map(([subject, name]) => ({
      subject,
      name,
      you: subject === self?.id,
      pins: new Set(data.pins.get(subject) ?? []).size,
    }));
    // The person comes first, then everyone else by name.
    return list.sort((a, b) => Number(b.you) - Number(a.you) || a.name.localeCompare(b.name));
  }, [data.people, data.pins, self]);

  return (
    <section aria-labelledby={headingId} className="people-section">
      <h3 id={headingId}>People</h3>
      <ul className="people-list">
        {rows.map((row) => (
          <li key={row.subject} className="people-row">
            <span aria-hidden="true" className="people-dot" style={{ backgroundColor: authorColour(row.subject) }} />
            <span className="people-name">
              {row.name}
              {row.you && <span className="people-you"> (you)</span>}
            </span>
            <span className="people-pins">{pinCount(row.pins)}</span>
          </li>
        ))}
      </ul>
      <label className="people-show-authors">
        <input type="checkbox" checked={showAuthors} onChange={(event) => onShowAuthors(event.target.checked)} />
        Show author colours
      </label>
    </section>
  );
}
