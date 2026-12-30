// Loads each canvas state of a restored backup into a Yjs document (ADR-0214). `drill.sh` runs it.
// It reads lines of "<canvas id> <state as hex>" and prints the counts.
// The first canvas that does not load ends it with its id on standard error.
import { Buffer } from "node:buffer";
import { stderr, stdin, stdout, exit } from "node:process";
import { createInterface } from "node:readline";
import * as Y from "yjs";

let canvases = 0;
let stickies = 0;
for await (const line of createInterface({ input: stdin, crlfDelay: Infinity })) {
  if (line === "") continue;
  const [id, hex = ""] = line.split(" ");
  try {
    const update = Buffer.from(hex, "hex");
    // Buffer.from stops at the first character that is not hex, so the lengths must agree.
    if (update.length === 0 || update.length * 2 !== hex.length) throw new Error("the state is empty or not hex");
    const doc = new Y.Doc();
    Y.applyUpdate(doc, update);
    // A state that refers to parts it does not hold leaves them pending, so the board would miss them.
    if (doc.store.pendingStructs !== null || doc.store.pendingDs !== null) throw new Error("the state misses parts");
    stickies += doc.getMap("stickies").size;
    doc.destroy();
  } catch (error) {
    stderr.write(`canvas ${id} does not load: ${error instanceof Error ? error.message : "unknown error"}\n`);
    exit(1);
  }
  canvases += 1;
}
stdout.write(`canvases=${canvases}\nstickies=${stickies}\n`);
