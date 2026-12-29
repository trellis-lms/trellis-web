import type { NextRequest } from "next/server";
import { AUTH_API } from "@/entities/auth/auth.constants";
import { readSignIn, signedInResponse } from "@/features/auth/server/signIn.server";
import { guardRequest, postJson } from "@/shared/api/bff.server";

/** Replaces a temporary password and signs in, with the tokens sealed away like sign-in. */
export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.TEMPORARY_PASSWORD, { requireJson: true });
  if (refused) return refused;

  const upstream = await postJson(
    request,
    AUTH_API.TEMPORARY_PASSWORD,
    await request.json().catch(() => ({})),
  );
  const signIn = await readSignIn(request, upstream, AUTH_API.TEMPORARY_PASSWORD);
  return "failure" in signIn ? signIn.failure : signedInResponse(request, signIn);
}
