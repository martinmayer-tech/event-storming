/**
 * The longest a test waits for a condition that should come true. A machine can pause for
 * seconds, and a wait returns as soon as its condition holds, so a long limit costs nothing
 * on a passing run (0000143, ADR-0160). A wait that expects nothing passes its own short limit.
 */
export const WAIT_LIMIT_MS = 20_000;
