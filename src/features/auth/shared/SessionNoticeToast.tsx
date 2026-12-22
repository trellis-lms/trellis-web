"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";
import {
  SESSION_NOTICES,
  currentSessionNotice,
  setSessionNotice,
  useSessionNotice,
} from "@/entities/auth/auth.notice";
import { useAppToast } from "@/shared/hooks/useAppToast";

/** One id for this toast: a second copy (another shell mounting, a re-run effect) replaces the first. */
const TOAST_ID = "session-replaced-other";

/**
 * Says once, after signing in, that the sign-in closed the account's other window. A toast is the
 * external system here, so the effect is legitimate; it clears the notice so a reload stays quiet.
 * Render inside the toast viewport.
 */
export function SessionNoticeToast() {
  const t = useTranslations("auth.session");
  const notice = useSessionNotice();
  const toast = useAppToast();
  const isReplacedOther = notice === SESSION_NOTICES.REPLACED_OTHER;
  const body = t("replacedOther");
  useEffect(() => {
    if (!isReplacedOther) return;
    // A child's effect runs before the viewport around it has subscribed; a toast sent in the same
    // tick reaches only the screen-reader region and is never drawn. Wait one task.
    // Taken before it is shown, so a second mounted reader (a shell remounting while the route
    // settles) finds nothing left and stays quiet.
    const timer = window.setTimeout(() => {
      if (currentSessionNotice() !== SESSION_NOTICES.REPLACED_OTHER) return;
      setSessionNotice(null);
      toast({ body, uniqueID: TOAST_ID });
    });
    return () => window.clearTimeout(timer);
  }, [isReplacedOther, body, toast]);
  return null;
}
