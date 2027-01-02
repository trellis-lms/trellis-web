import { subscribe } from "node:diagnostics_channel";
import type { Server } from "node:http";
import { startDraining } from "./drain";

// The proxy checks /api/health every second and drops a copy after two failures.
const DRAIN_DELAY_MS = 5_000;
// What is still open then (a long download, a stuck request) is cut; below the 30 s stop grace period.
const FINISH_TIMEOUT_MS = 20_000;

const REQUEST_START_CHANNEL = "http.server.request.start";
const STOP_SIGNALS = ["SIGTERM", "SIGINT"] as const;

/**
 * Takes over Next's signal handling (NEXT_MANUAL_SIG_HANDLE): the server keeps serving while health
 * answers 503, then stops accepting and exits once the open requests are answered.
 */
export function registerGracefulStop(): void {
  // Next does not hand out its HTTP server; Node names it with every request.
  const servers = new Set<Server>();
  subscribe(REQUEST_START_CHANNEL, (message) => {
    servers.add((message as { server: Server }).server);
  });

  let stopping = false;
  const stop = () => {
    if (stopping) return;
    stopping = true;
    startDraining();
    setTimeout(() => {
      setTimeout(() => process.exit(0), FINISH_TIMEOUT_MS);
      let open = servers.size;
      if (open === 0) process.exit(0);
      for (const server of servers) {
        server.close(() => {
          if (--open === 0) process.exit(0);
        });
      }
    }, DRAIN_DELAY_MS);
  };
  for (const signal of STOP_SIGNALS) process.on(signal, stop);
}
