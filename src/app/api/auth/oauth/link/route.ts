import { NextResponse, type NextRequest } from "next/server";
import { AUTH_API, AUTH_ERRORS } from "@/entities/auth/auth.constants";
import type { OAuthLinkView } from "@/entities/auth/auth.types";
import { linkCookie } from "@/features/auth/server/oauthCookies.server";
import { readSignIn, signedInResponse } from "@/features/auth/server/signIn.server";
import { errorCodeOf, guardRequest, postJson, problem } from "@/shared/api/bff.server";
import { HTTP_HEADERS, HTTP_STATUS } from "@/shared/constants/http";

/**
 * Connects Google to an existing password account. The link token stays in its sealed cookie: the
 * page reads the email from here and posts the password here.
 */
export const dynamic = "force-dynamic";

/** The link is gone or spent: say so and drop the cookie, so the page offers to start again. */
function expired(request: NextRequest): NextResponse {
  const refusal = problem(
    HTTP_STATUS.BAD_REQUEST,
    AUTH_ERRORS.OAUTH_LINK_TOKEN_INVALID,
    "The link request is invalid or expired.",
    AUTH_API.OAUTH_LINK,
  );
  const response = new NextResponse(refusal.body, { status: refusal.status, headers: refusal.headers });
  linkCookie.clear(response, request);
  return response;
}

export async function GET(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.OAUTH_LINK);
  if (refused) return refused;

  const link = await linkCookie.read(request);
  if (!link) return expired(request);
  const view: OAuthLinkView = { id: link.id, email: link.email, redirect: link.redirect };
  return NextResponse.json(view, { headers: { [HTTP_HEADERS.CACHE_CONTROL]: "no-store" } });
}

export async function POST(request: NextRequest) {
  const refused = guardRequest(request, AUTH_API.OAUTH_LINK, { requireJson: true });
  if (refused) return refused;

  const link = await linkCookie.read(request);
  if (!link) return expired(request);
  const body = (await request.json().catch(() => null)) as { id?: unknown; password?: unknown } | null;
  // Another tab has started a newer request: this password was typed for the account shown before.
  if (body?.id !== link.id) {
    return problem(
      HTTP_STATUS.CONFLICT,
      AUTH_ERRORS.OAUTH_LINK_CHANGED,
      "The link request changed.",
      AUTH_API.OAUTH_LINK,
    );
  }
  const upstream = await postJson(request, AUTH_API.OAUTH_LINK, {
    linkToken: link.linkToken,
    password: body?.password,
  });
  const signIn = await readSignIn(request, upstream, AUTH_API.OAUTH_LINK);
  if ("failure" in signIn) {
    const { status, headers } = signIn.failure;
    const text = await signIn.failure.text();
    if (errorCodeOf(text) === AUTH_ERRORS.OAUTH_LINK_TOKEN_INVALID) return expired(request);
    return new Response(text, { status, headers });
  }
  const response = await signedInResponse(request, signIn);
  linkCookie.clear(response, request);
  return response;
}
