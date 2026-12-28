import { NextResponse, type NextRequest } from "next/server";
import {
  API_PREFIX,
  callBackend,
  guardRequest,
  isRefusedPath,
  passThrough,
  PROXY_ERRORS,
  problem,
} from "@/shared/api/bff.server";
import { HTTP_METHODS, HTTP_STATUS } from "@/shared/constants/http";
import { deviceTokenOf, keepDeviceToken } from "@/shared/session/deviceToken.server";
import { normalizeLinkCode, readGuestKey, writeGuestKey } from "@/shared/session/guestKey.server";

/**
 * A guest of an exam link through the BFF. A guest is known only by the key in this browser's cookie
 * for that link: it is added here, and no signed-in session goes along. The answer that creates a
 * guest carries the key once; it goes into the cookie and never reaches the page.
 */
export const dynamic = "force-dynamic";

const GUEST_LINKS_PATH = `${API_PREFIX}/guest/exam-links`;
const CREATE_GUEST = "guests";

type Params = { params: Promise<{ code: string; rest?: string[] }> };

async function proxy(request: NextRequest, { params }: Params) {
  const { code: typed, rest = [] } = await params;
  const refused = guardRequest(request, request.nextUrl.pathname);
  if (refused) return refused;
  if (isRefusedPath(["guest", "exam-links", typed, ...rest])) {
    return problem(
      HTTP_STATUS.NOT_FOUND,
      PROXY_ERRORS.PATH_REFUSED,
      "Not available here.",
      request.nextUrl.pathname,
    );
  }

  const code = normalizeLinkCode(typed);
  const hasBody = request.method !== HTTP_METHODS.GET;
  const isCreating = request.method === HTTP_METHODS.POST && rest.length === 1 && rest[0] === CREATE_GUEST;
  const device = deviceTokenOf(request);
  const upstream = await callBackend(request, {
    method: request.method,
    // Re-encode each segment so a crafted path cannot climb out of the link on the backend.
    path: [GUEST_LINKS_PATH, ...[code ?? typed, ...rest].map(encodeURIComponent)].join("/"),
    search: request.nextUrl.search,
    body: hasBody ? request.body : undefined,
    guestKey: code && !isCreating ? readGuestKey(request, code) : undefined,
    deviceToken: device.value,
  });
  if (!isCreating || !upstream.ok || !code) return keepDeviceToken(request, passThrough(upstream), device);

  const created = (await upstream.json().catch(() => null)) as { key?: unknown } | null;
  if (typeof created?.key !== "string")
    return problem(
      HTTP_STATUS.BAD_GATEWAY,
      PROXY_ERRORS.BAD_RESPONSE,
      "The guest could not be created.",
      request.nextUrl.pathname,
    );
  const response = new NextResponse(null, { status: HTTP_STATUS.NO_CONTENT });
  writeGuestKey(response, request, code, created.key);
  return keepDeviceToken(request, response, device);
}

export { proxy as GET, proxy as POST, proxy as PUT };
