import type { NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { readSignIn, signedInResponse } from "@/features/auth/server/signIn.server";
import { guardRequest, postJson } from "@/shared/api/bff.server";

/**
 * Signs in on the backend, seals the token pair into the session cookie and answers with the user
 * view only: the browser never receives a token.
 */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.LOGIN, { requireJson: true });
  if (refused) return refused;

  const upstream = await postJson(request, AUTH_API.LOGIN, await request.json().catch(() => ({})));
  const signIn = await readSignIn(request, upstream, AUTH_API.LOGIN);
  return "failure" in signIn ? signIn.failure : signedInResponse(request, signIn);
}
