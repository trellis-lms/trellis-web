"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { SESSION_ACTIONS as A } from "@/entities/instructor/sessions/assessmentSession.constants";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { ShareLinkDialog } from "./ShareLinkDialog";

type LinkCommandKind = typeof A.LINK_ON | typeof A.LINK_OFF | typeof A.LINK_REPLACE;

/** The link of a round in the sample store. */
export function SessionShareDialog({ sessionId, onClose }: { sessionId: string; onClose: () => void }) {
  const t = useTranslations("instructor.sessions"),
    preview = useInstructorPreview();
  const [failed, setFailed] = useState(false);
  const session = preview.model.assessmentSessions.find((s) => s.id === sessionId);
  if (!session) return null;
  async function run(kind: LinkCommandKind) {
    if (!session) return;
    setFailed(false);
    const result = await preview.applySession(
      { kind, sessionId: session.id, expectedRevision: session.revision, reason: "", confirmed: true },
      preview.generation,
    );
    setFailed(!result.ok);
  }
  return (
    <ShareLinkDialog
      link={session.link}
      failure={failed ? t("shareFailed") : undefined}
      onSwitch={(on) => void run(on ? A.LINK_ON : A.LINK_OFF)}
      onReplace={() => void run(A.LINK_REPLACE)}
      onClose={onClose}
    />
  );
}
