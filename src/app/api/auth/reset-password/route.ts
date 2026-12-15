import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { guardRequest, passThrough, postJson } from "@/shared/api/bff.server";
import { clearSession } from "@/shared/session/session.server";

/**
 * Resetting a password ends the account's sessions on the backend, so a success also drops this
 * browser's cookie rather than leave it holding tokens that no longer work.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.RESET_PASSWORD, { requireJson: true });
  if (refused) return refused;

  const upstream = await postJson(request, AUTH_API.RESET_PASSWORD, await request.json().catch(() => ({})));
  const answer = passThrough(upstream);
  if (!upstream.ok) return answer;
  const response = new NextResponse(answer.body, { status: answer.status, headers: answer.headers });
  clearSession(response, request);
  return response;
}
