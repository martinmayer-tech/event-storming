/** The string `code` of a pg or Node.js error, or undefined. Stores log this and never the message (ADR-0052). */
export function errorCode(error: unknown): string | undefined {
  const code = (error as { code?: unknown } | null)?.code;
  return typeof code === "string" ? code : undefined;
}
