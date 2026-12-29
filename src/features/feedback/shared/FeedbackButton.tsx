"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { ToastViewport } from "@astryxdesign/core/Toast";
import { useSession } from "@/entities/auth/auth.session";
import { useToastPosition } from "@/shared/hooks/useToastPosition";
import { MessageSquare } from "@/ui/icons/lucide";

const FeedbackDialog = dynamic(() => import("./FeedbackDialog").then((module) => module.FeedbackDialog), {
  ssr: false,
});

/**
 * "Send feedback" for screens without the app shell: the public header and the error pages. It
 * brings its own toast viewport, and renders nothing for a visitor who is not signed in.
 */
export function FeedbackButton({ isIconOnly = false }: { isIconOnly?: boolean }) {
  const t = useTranslations("feedback.send");
  const { signedIn, hydrated } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const toastPosition = useToastPosition();
  if (!hydrated || !signedIn) return null;
  return (
    <ToastViewport position={toastPosition}>
      <Button
        variant={isIconOnly ? "ghost" : "secondary"}
        size="sm"
        isIconOnly={isIconOnly}
        icon={<Icon icon={MessageSquare} size="sm" />}
        label={t("title")}
        aria-haspopup="dialog"
        onClick={() => setIsOpen(true)}
      />
      {isOpen ? <FeedbackDialog onClose={() => setIsOpen(false)} /> : null}
    </ToastViewport>
  );
}
