"use client";

import { createElement, useCallback, useRef, type ReactNode } from "react";
// The one sanctioned caller of Astryx useToast; everything else goes through this hook.
// eslint-disable-next-line no-restricted-imports
import { useToast } from "@astryxdesign/core/Toast";
import { useTranslations } from "next-intl";
import { TOAST_AUTO_HIDE_MS } from "@/shared/constants/toast";
import { TOAST_TONES, ToastCard, type ToastTone } from "@/ui/feedback/ToastCard";

export type AppToast = { body: ReactNode; tone?: ToastTone; uniqueID?: string; durationMs?: number };

/**
 * The one way the app raises a toast, so every toast looks and times the same: the light card of
 * `ToastCard`, gone after `TOAST_AUTO_HIDE_MS` unless it asks for longer. A toast saying what one on screen already says takes
 * its place instead of stacking: repeats would cover what is under them. Calling Astryx `useToast` directly would bring back
 * its dark default card and its five-second timer.
 */
export function useAppToast(): (toast: AppToast) => void {
  const showToast = useToast();
  const t = useTranslations("common.actions");
  const dismissLabel = t("dismiss");
  const serial = useRef(0);
  return useCallback(
    ({ body, tone = TOAST_TONES.SUCCESS, uniqueID, durationMs = TOAST_AUTO_HIDE_MS }: AppToast) => {
      // A repeat keeps the card's row; the new key restarts its countdown bar with the timer.
      const key = (serial.current += 1);
      showToast({
        body,
        uniqueID: uniqueID ?? (typeof body === "string" ? `${tone}:${body}` : undefined),
        type: tone === TOAST_TONES.ERROR ? "error" : "info",
        isAutoHide: true,
        autoHideDuration: durationMs,
        renderContent: (toast) =>
          createElement(ToastCard, {
            key,
            body: toast.body,
            tone,
            dismissLabel,
            onDismiss: () => toast.dismiss(),
            durationMs: toast.isAutoHide ? toast.autoHideDuration : null,
          }),
      });
    },
    [showToast, dismissLabel],
  );
}
