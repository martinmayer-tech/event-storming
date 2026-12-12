// Records each module URL the process resolves, one per line, in MODULE_PROBE_FILE.
// The config-error test reads the file to prove which modules the start loaded.
import { appendFileSync } from "node:fs";
import { registerHooks } from "node:module";
import process from "node:process";

const file = process.env.MODULE_PROBE_FILE;
if (file) {
  registerHooks({
    resolve(specifier, context, nextResolve) {
      const result = nextResolve(specifier, context);
      appendFileSync(file, `${result.url}\n`);
      return result;
    },
  });
}
