"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useRouter } from "@/i18n/navigation";
import {
  LEARNING_ROUTES,
  REVIEW_SETTINGS_OPEN,
  REVIEW_SETTINGS_PARAM,
} from "@/shared/constants/routes/learning.routes";

/** The review settings, opened from their button or by a link that asks for them. */
export function useReviewSettingsDialog() {
  const router = useRouter();
  const isLinked = useSearchParams().get(REVIEW_SETTINGS_PARAM) === REVIEW_SETTINGS_OPEN;
  const [isOpened, setIsOpened] = useState(false);
  return {
    isShown: isOpened || isLinked,
    open: () => setIsOpened(true),
    close: () => {
      setIsOpened(false);
      if (isLinked) router.replace(LEARNING_ROUTES.review);
    },
  };
}
