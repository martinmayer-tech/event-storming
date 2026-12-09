import { HocuspocusProvider } from "@hocuspocus/provider";
import { addSticky, listStickies } from "@event-storming/board-model";
import { createTokenSource } from "../auth/tokens";

// Checks that a sticky survives a sync server restart in the Docker Compose stack.
// Usage: persist-check.ts write <text> | persist-check.ts read <text>
const URL = process.env.SYNC_URL ?? "ws://127.0.0.1:1234";
const CANVAS_ID = "persist-check";
const TIMEOUT_MS = 15000;
const TEXT_PATTERN = /^[a-z0-9-]{1,64}$/;

function waitUntil(check: () => boolean, what: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const deadline = Date.now() + TIMEOUT_MS;
    const tick = () => {
      if (check()) resolve();
      else if (Date.now() > deadline) reject(new Error(`Timed out waiting for ${what}`));
      else setTimeout(tick, 50);
    };
    tick();
  });
}

async function main(): Promise<void> {
  const [mode, text] = process.argv.slice(2);
  if ((mode !== "write" && mode !== "read") || !text || !TEXT_PATTERN.test(text)) {
    throw new Error("Usage: persist-check.ts write|read <text matching ^[a-z0-9-]{1,64}$>");
  }
  // alice owns the check canvas: the write claims it, and the read reopens it.
  const provider = new HocuspocusProvider({
    url: URL,
    name: CANVAS_ID,
    token: createTokenSource("alice"),
  });
  try {
    await waitUntil(() => provider.isSynced, "the initial sync");
    if (mode === "write") {
      addSticky(provider.document, { kind: "domain-event", text, x: 40, y: 40 });
      await waitUntil(() => provider.unsyncedChanges === 0, "the server to acknowledge");
      console.log(`persist-check: wrote ${text}`);
    } else {
      const found = listStickies(provider.document).some((sticky) => sticky.text === text);
      if (!found) throw new Error(`persist-check: ${text} is missing after the restart`);
      console.log(`persist-check: read ${text}`);
    }
  } finally {
    provider.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(1);
});
