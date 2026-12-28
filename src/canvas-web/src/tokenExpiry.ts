/**
 * The lifetimes an agent token may take, their warnings, and the time-left text of the token lists
 * (ADR-0197). The Share panel and the Agent tokens page both use this module, so the two forms match.
 */

/** The named choices the server accepts as `expiresIn`. */
export type ExpiryChoiceId = "6h" | "12h" | "1d" | "3d" | "7d" | "14d" | "30d" | "60d" | "90d" | "6mo" | "12mo";

/** How strongly the form warns about a choice. */
export type ExpiryWarning = "none" | "caution" | "warning";

export interface ExpiryChoice {
  id: ExpiryChoiceId;
  label: string;
  warning: ExpiryWarning;
}

export const EXPIRY_CHOICES: readonly ExpiryChoice[] = [
  { id: "6h", label: "6 hours", warning: "none" },
  { id: "12h", label: "12 hours", warning: "none" },
  { id: "1d", label: "1 day", warning: "none" },
  { id: "3d", label: "3 days", warning: "none" },
  { id: "7d", label: "7 days", warning: "none" },
  { id: "14d", label: "14 days", warning: "none" },
  { id: "30d", label: "30 days", warning: "none" },
  { id: "60d", label: "60 days", warning: "caution" },
  { id: "90d", label: "90 days", warning: "caution" },
  { id: "6mo", label: "6 months", warning: "warning" },
  { id: "12mo", label: "12 months", warning: "warning" },
];

export const DEFAULT_EXPIRY: ExpiryChoiceId = "7d";

export const CAUTION_TEXT = "A longer-lived token is a bigger risk if it leaks. Revoke it when the work ends.";

export const WARNING_TEXT =
  "Long-lived tokens are risky. If this token leaks, anyone can use it until it ends or someone revokes it. " +
  "Choose the shortest time that covers the work.";

export function isExpiryChoice(value: string): value is ExpiryChoiceId {
  return EXPIRY_CHOICES.some((choice) => choice.id === value);
}

/** The warning level of a choice. An unknown value gets none. */
export function expiryWarning(id: string): ExpiryWarning {
  return EXPIRY_CHOICES.find((choice) => choice.id === id)?.warning ?? "none";
}

const HOUR_MS = 60 * 60 * 1000;
const DAY_MS = 24 * HOUR_MS;
/** A month as the server counts it: 730 hours, so 12 months is 365 days. */
const MONTH_MS = 730 * HOUR_MS;
/** The admin page marks tokens with more than this many days left. */
const LONG_LIVED_DAYS = 90;

function plural(count: number, unit: string): string {
  return `${count} ${unit}${count === 1 ? "" : "s"}`;
}

/**
 * The time left before a token ends, such as "ends in 5 hours". Hours count down whole, days and
 * months round to the nearest. A token shows days up to 90 days, so the list matches the choices.
 */
export function timeLeftText(expiresAt: string, now: Date = new Date()): string {
  const left = Date.parse(expiresAt) - now.getTime();
  if (left < HOUR_MS) return "ends in less than an hour";
  if (left < DAY_MS) return `ends in ${plural(Math.floor(left / HOUR_MS), "hour")}`;
  const days = Math.round(left / DAY_MS);
  if (days <= LONG_LIVED_DAYS) return `ends in ${plural(days, "day")}`;
  return `ends in ${plural(Math.round(left / MONTH_MS), "month")}`;
}

/** True for a token with more than 90 days left. */
export function isLongLived(expiresAt: string, now: Date = new Date()): boolean {
  return Date.parse(expiresAt) - now.getTime() > LONG_LIVED_DAYS * DAY_MS;
}
