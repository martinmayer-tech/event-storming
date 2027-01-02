/**
 * The small icon set of the app (ADR-0185). Each icon is a 24 px outline drawn in `currentColor`,
 * so the button around it sets the colour from the tokens. The icons carry no name of their own.
 */
const PATHS = {
  pencil: ["M4 20h4L19 9l-4-4L4 16z", "M13.5 6.5l4 4"],
  bin: ["M4 7h16", "M9 7V4h6v3", "M6 7l1 13h10l1-13", "M10 11v6", "M14 11v6"],
  copy: ["M9 9h11v11H9z", "M15 9V4H4v11h5"],
  close: ["M6 6l12 12", "M18 6L6 18"],
  plus: ["M12 5v14", "M5 12h14"],
  minus: ["M5 12h14"],
  fit: ["M4 9V4h5", "M15 4h5v5", "M20 15v5h-5", "M9 20H4v-5"],
  map: ["M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2z", "M9 4v14", "M15 6v14"],
  tag: ["M3 12V3h9l9 9-9 9z", "M7.5 7.5h.01"],
  search: ["M11 4a7 7 0 1 0 0 14a7 7 0 1 0 0-14", "M16 16l5 5"],
  move: ["M12 3v18", "M3 12h18", "M9 6l3-3 3 3", "M9 18l3 3 3-3", "M6 9l-3 3 3 3", "M18 9l3 3-3 3"],
  mail: ["M3 6h18v12H3z", "M3 7l9 6 9-6"],
  pivot: ["M12 3v18", "M7 8h10v6H7z"],
  connect: ["M3 6h6v6H3z", "M15 12h6v6h-6z", "M9 9h4v6h2", "M13 13l2 2-2 2"],
  disconnect: ["M3 6h6v6H3z", "M15 12h6v6h-6z", "M9 9h3", "M15 15h-3", "M10 17l4-10"],
  // The walk-through ticks and the interest pin of ADR-0191.
  check: ["M5 12l5 5L20 7"],
  resolve: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M8 12l3 3 5-6"],
  pin: ["M12 21v-7", "M8 4h8l-1 6 3 4H6l3-4z"],
  smile: ["M12 3a9 9 0 1 0 0 18a9 9 0 1 0 0-18", "M8 14c1 1.5 2.4 2 4 2s3-.5 4-2", "M9 9.5h.01", "M15 9.5h.01"],
  // The rephrase flag of ADR-0193.
  flag: ["M5 21V4", "M5 4h12l-3 4 3 4H5"],
  // The long-lived token warning of ADR-0197.
  warning: ["M12 3L2 20h20z", "M12 9v5", "M12 17h.01"],
  // The mark of a sticky that another person holds (ADR-0209).
  lock: ["M5 11h14v10H5z", "M8 11V7a4 4 0 0 1 8 0v4"],
  // Rotate and Regenerate on an agent token (ADR-0211).
  rotate: ["M20 12a8 8 0 1 1-2.34-5.66", "M20 4v5h-5"],
} as const;

export type IconName = keyof typeof PATHS;

export const ICON_NAMES = Object.keys(PATHS) as IconName[];

export function Icon({ name, size = 18 }: { name: IconName; size?: number }) {
  return (
    <svg
      className="es-icon"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
    >
      {PATHS[name].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
