"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Text } from "@astryxdesign/core/Text";
import { useRouter } from "@/i18n/navigation";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { TEACHING_OFFERS, useTeachingOffer } from "./useTeachingOffer";

const StartTeachingDialog = dynamic(
  () => import("./StartTeachingDialog").then((module) => module.StartTeachingDialog),
  { ssr: false },
);

/** The "for teachers" part's way in for a signed-in person who does not teach yet. */
export function StartTeachingAction() {
  const t = useTranslations("auth.teaching");
  const router = useRouter();
  const offer = useTeachingOffer();
  const [isOpen, setIsOpen] = useState(false);

  if (offer === null) return null;
  return (
    <span className="mt-3 block">
      {offer === TEACHING_OFFERS.START ? (
        <Button variant="secondary" label={t("menu")} onClick={() => setIsOpen(true)} />
      ) : (
        <Text type="supporting" color="secondary">
          {t("askAdmin")}
        </Text>
      )}
      {isOpen ? (
        <StartTeachingDialog
          onStarted={() => router.push(STUDIO_ROUTES.studioHome)}
          onClose={() => setIsOpen(false)}
        />
      ) : null}
    </span>
  );
}
