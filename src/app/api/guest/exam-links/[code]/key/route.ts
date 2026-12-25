import { NextResponse, type NextRequest } from "next/server";
import { guardRequest } from "@/shared/api/bff.server";
import { HTTP_STATUS } from "@/shared/constants/http";
import { clearGuestKey, normalizeLinkCode } from "@/shared/session/guestKey.server";

/** "Not you?": this browser forgets the guest. Their paper stays with the teacher. */
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ code: string }> }) {
  const refused = guardRequest(request, request.nextUrl.pathname);
  if (refused) return refused;
  const code = normalizeLinkCode((await params).code);
  const response = new NextResponse(null, { status: HTTP_STATUS.NO_CONTENT });
  if (code) clearGuestKey(response, request, code);
  return response;
}
