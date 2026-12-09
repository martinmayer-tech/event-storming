import net from "node:net";

export type DelayProxyOptions = {
  targetPort: number;
  targetHost?: string;
  /** Delay for each chunk on each hop, in milliseconds. */
  delayMs: number;
  /** Port to listen on. Default 0 picks a free port. */
  listenPort?: number;
};

export type DelayProxy = {
  port: number;
  /** WebSocket URL of the proxy. */
  url: string;
  /** Number of client links that are still open. */
  openPairs(): number;
  /** Destroys every open link and stops listening. */
  close(): Promise<void>;
};

type Pair = { client: net.Socket; target: net.Socket };

/**
 * Forwards bytes from one socket to the other after `delayMs`.
 * A FIFO queue keeps the chunk order. A close travels behind the data
 * that came before it, so the far side sees every byte first.
 */
function pipeWithDelay(from: net.Socket, to: net.Socket, delayMs: number): void {
  const queue: { due: number; chunk: Buffer | null }[] = [];
  let timer: NodeJS.Timeout | undefined;

  const flush = () => {
    timer = undefined;
    const now = performance.now();
    while (queue.length > 0 && (queue[0] as { due: number }).due <= now) {
      const { chunk } = queue.shift() as { chunk: Buffer | null };
      if (to.destroyed) continue;
      if (chunk === null) to.destroy();
      else to.write(chunk);
    }
    schedule();
  };

  const schedule = () => {
    if (timer || queue.length === 0) return;
    const wait = (queue[0] as { due: number }).due - performance.now();
    timer = setTimeout(flush, Math.max(0, wait));
  };

  const push = (chunk: Buffer | null) => {
    queue.push({ due: performance.now() + delayMs, chunk });
    schedule();
  };

  from.on("data", (chunk: Buffer) => push(chunk));
  from.on("close", () => push(null));
  from.on("error", () => {});
}

/**
 * A TCP proxy in the test process that delays each chunk by `delayMs` in each
 * direction (ADR-0018). A change from one client to another crosses two hops.
 */
export function startDelayProxy(options: DelayProxyOptions): Promise<DelayProxy> {
  const { targetPort, targetHost = "127.0.0.1", delayMs, listenPort = 0 } = options;
  if (!Number.isFinite(delayMs) || delayMs < 0) {
    throw new RangeError("delayMs must be a finite number of 0 or more");
  }
  const pairs = new Set<Pair>();
  const server = net.createServer((client) => {
    client.setNoDelay(true);
    const target = net.connect(targetPort, targetHost);
    target.setNoDelay(true);
    const pair = { client, target };
    pairs.add(pair);
    const forget = () => {
      if (client.destroyed && target.destroyed) pairs.delete(pair);
    };
    client.on("close", forget);
    target.on("close", forget);
    pipeWithDelay(client, target, delayMs);
    pipeWithDelay(target, client, delayMs);
  });

  return new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(listenPort, "127.0.0.1", () => {
      const port = (server.address() as net.AddressInfo).port;
      resolve({
        port,
        url: `ws://127.0.0.1:${port}`,
        openPairs: () => pairs.size,
        close: () =>
          new Promise<void>((done) => {
            for (const pair of pairs) {
              pair.client.destroy();
              pair.target.destroy();
            }
            pairs.clear();
            server.close(() => done());
          }),
      });
    });
  });
}
