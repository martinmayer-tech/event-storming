import { createSyncServer } from "./index";

const port = Number(process.env.PORT ?? 1234);
const server = await createSyncServer({ port, host: "0.0.0.0" });
process.stdout.write(`${JSON.stringify({ event: "listening", port: server.port })}\n`);

const shutdown = async (): Promise<void> => {
  await server.stop();
  process.exit(0);
};
process.on("SIGINT", () => void shutdown());
process.on("SIGTERM", () => void shutdown());
