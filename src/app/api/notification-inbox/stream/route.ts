import { type NextRequest } from "next/server";
import { INBOX_API } from "@/entities/inbox/inbox.constants";
import { callBackend, guardRequest, passThroughStream } from "@/shared/api/bff.server";
import { HTTP_METHODS } from "@/shared/constants/http";
import { readSession } from "@/shared/session/session.server";

/**
 * The inbox's live stream through the BFF. It has its own route because the catch-all proxy gives
 * every call a total timeout, which would cut an open stream off. The cookie-to-bearer exchange is
 * the proxy's; the backend ends the stream when that token expires.
 */
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const refused = guardRequest(request, INBOX_API.STREAM);
  if (refused) return refused;
  const session = await readSession(request);
  const upstream = await callBackend(request, {
    method: HTTP_METHODS.GET,
    path: INBOX_API.STREAM,
    accessToken: session?.accessToken,
    isStream: true,
  });
  return passThroughStream(upstream);
}
