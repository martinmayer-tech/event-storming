import type { RegisterTools } from "../server";

/**
 * Registers `export_canvas` and `import_canvas` (REQ-002) on `(server, ctx)`.
 * U2 fills this in. Until then it registers nothing and returns a no-op disposer.
 */
export const registerCanvasFileTools: RegisterTools = () => () => {};
