"use client";

import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";

/** Left where a hidden getting-started card used to be. */
export function RestoreGuideLink({ onShow }: { onShow: () => void }) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex justify-end">
      <Button size="sm" variant="ghost" label={t("restore")} onClick={onShow} />
    </div>
  );
}
