import { NextResponse } from "next/server";
import { HTTP_STATUS } from "@/shared/constants/http";
import { isDraining } from "@/shared/lib/drain";

/**
 * Liveness of the Node process for the container HEALTHCHECK (the Dockerfile) and the proxy's choice
 * of a copy. No auth, no backend call: a slow backend must not get the web container restarted.
 */
export const dynamic = "force-dynamic";

const HEALTH_STATUS_UP = "UP";
const HEALTH_STATUS_DRAINING = "DRAINING";
// Sent by the proxy's health check only (the deployment's sites/web.caddy), which drops it from clients.
const PROXY_PROBE_HEADER = "x-trellis-probe";

export function GET(request: Request) {
  return isDraining() && request.headers.has(PROXY_PROBE_HEADER)
    ? NextResponse.json({ status: HEALTH_STATUS_DRAINING }, { status: HTTP_STATUS.SERVICE_UNAVAILABLE })
    : NextResponse.json({ status: HEALTH_STATUS_UP });
}
