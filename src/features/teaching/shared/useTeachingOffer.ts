"use client";

import { useAreaSwitches } from "@/entities/appConfig/appConfig.queries";
import { PERMISSIONS } from "@/entities/auth/auth.constants";
import { useCan } from "@/entities/auth/auth.queries";
import { useSession } from "@/entities/auth/auth.session";
import { TEACHING_STATUS } from "@/entities/teaching/teaching.constants";
import { useMyTeaching } from "@/entities/teaching/teaching.queries";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { isRouteOpen } from "@/shared/navigation/appAreas.utils";

export const TEACHING_OFFERS = { START: "start", ASK_ADMIN: "askAdmin" } as const;

/**
 * What a signed-in person who does not teach is offered: starting by themselves, a word to ask an
 * administrator, or nothing (they teach, the area is closed, or the answer is not in yet).
 */
export function useTeachingOffer() {
  const { signedIn } = useSession();
  const { can, isPending } = useCan();
  const { closed } = useAreaSwitches();
  const mayAsk =
    signedIn && !isPending && !can(PERMISSIONS.TEACH) && isRouteOpen(STUDIO_ROUTES.studioHome, closed);
  const status = useMyTeaching(mayAsk).data?.status;

  if (!mayAsk || status === undefined || status === TEACHING_STATUS.TEACHING) return null;
  return status === TEACHING_STATUS.AVAILABLE ? TEACHING_OFFERS.START : TEACHING_OFFERS.ASK_ADMIN;
}
