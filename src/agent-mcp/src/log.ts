export type LogEvent = Record<string, unknown>;
export type Logger = (event: LogEvent) => void;

/**
 * Writes one JSON line per event to stderr. Stdout carries the MCP protocol only.
 * Callers pass codes and ids, never the token or sticky text.
 */
export function createStderrLogger(write: (line: string) => void = (line) => process.stderr.write(line)): Logger {
  return (event) => {
    write(`${JSON.stringify({ time: new Date().toISOString(), ...event })}\n`);
  };
}
