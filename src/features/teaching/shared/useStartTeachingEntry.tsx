"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { GraduationCap } from "@/ui/icons/lucide";
import { TEACHING_OFFERS, useTeachingOffer } from "./useTeachingOffer";

const StartTeachingDialog = dynamic(
  () => import("./StartTeachingDialog").then((module) => module.StartTeachingDialog),
  { ssr: false },
);

/** The account menu's way into teaching: its entries, listed with the modes, and the confirmation. */
export function useStartTeachingEntry(onStarted: () => void) {
  const t = useTranslations("auth.teaching");
  const offer = useTeachingOffer();
  const [isOpen, setIsOpen] = useState(false);

  const items =
    offer === TEACHING_OFFERS.START
      ? [
          {
            label: t("menu"),
            description: t("menuHint"),
            icon: GraduationCap,
            onClick: () => setIsOpen(true),
          },
        ]
      : offer === TEACHING_OFFERS.ASK_ADMIN
        ? [
            {
              label: t("askAdminTitle"),
              description: t("askAdminHint"),
              icon: GraduationCap,
              isDisabled: true,
            },
          ]
        : [];
  const dialog = isOpen ? (
    <StartTeachingDialog onStarted={onStarted} onClose={() => setIsOpen(false)} />
  ) : null;

  return { items, dialog };
}
