import type { RegisterTools } from "../server";

/**
 * Starts the change feed and registers `get_changes` (REQ-003) on `(server, ctx)`.
 * U3 fills this in. Until then it registers nothing and returns a no-op disposer.
 */
export const registerChangeTools: RegisterTools = () => () => {};
