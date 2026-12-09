import { createSyncServer } from "./index";

const port = Number(process.env.PORT ?? 1234);
const server = await createSyncServer({ port, host: "0.0.0.0" });
process.stdout.write(`${JSON.stringify({ event: "listening", port: server.port })}\n`);

let stopping = false;
const shutdown = async (): Promise<void> => {
  if (stopping) return;
  stopping = true;
  try {
    await server.stop();
    process.exit(0);
  } catch (error) {
    process.stderr.write(`${JSON.stringify({ event: "shutdown-failed", error: String(error) })}\n`);
    process.exit(1);
  }
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
