"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Users } from "@/ui/icons/lucide";

const ShareExamDialog = dynamic(() => import("./ShareExamDialog").then((module) => module.ShareExamDialog), {
  loading: () => null,
});

/** The owner's way into sharing one exam; the dialog loads when it is opened. */
export function ShareExamButton({ examId }: { examId: string }) {
  const t = useTranslations("examSharing.dialog");
  const [isOpen, setIsOpen] = useState(false);
  return (
    <>
      <Button
        variant="secondary"
        icon={<Icon icon={Users} size="sm" />}
        label={t("open")}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      />
      {isOpen ? <ShareExamDialog examId={examId} onClose={() => setIsOpen(false)} /> : null}
    </>
  );
}
