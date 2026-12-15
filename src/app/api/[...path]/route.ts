import { type NextRequest } from "next/server";
import { API_PREFIX, callBackend, guardRequest, passThrough } from "@/shared/api/bff.server";
import { HTTP_METHODS } from "@/shared/constants/http";
import { readSession } from "@/shared/session/session.server";

/**
 * Same-origin proxy (BFF): the browser calls `/api/...` on this host and the request is forwarded
 * to the backend origin read at runtime from TRELLIS_BACKEND_URL. This keeps the backend URL out
 * of the client bundle and out of CORS. More specific routes (`/api/health`, `/api/auth/*`) take
 * precedence.
 *
 * The caller's identity comes only from the encrypted session cookie: it is decrypted here and
 * sent as the bearer token. Whatever `Authorization` or cookie the browser sent is dropped, and the
 * proxy never refreshes (see `/api/auth/refresh`). Other headers, such as `Trellis-Preview`
 * (audience previews), pass through untouched.
 *
 * With the in-browser mock on, mocked domains never reach this handler.
 */
export const dynamic = "force-dynamic";

async function proxy(request: NextRequest, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const instance = `${API_PREFIX}/${path.join("/")}`;
  const refused = guardRequest(request, instance);
  if (refused) return refused;

  const session = await readSession(request);
  const hasBody = request.method !== HTTP_METHODS.GET && request.method !== HTTP_METHODS.HEAD;
  const upstream = await callBackend(request, {
    method: request.method,
    // Re-encode each segment so a crafted path cannot climb out of /api on the backend.
    path: `${API_PREFIX}/${path.map(encodeURIComponent).join("/")}`,
    search: request.nextUrl.search,
    body: hasBody ? request.body : undefined,
    accessToken: session?.accessToken,
  });
  return passThrough(upstream);
}

export { proxy as DELETE, proxy as GET, proxy as PATCH, proxy as POST, proxy as PUT };
