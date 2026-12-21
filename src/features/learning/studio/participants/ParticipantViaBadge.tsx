"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { SessionParticipantVia } from "@/entities/instructor/sessions/assessmentSession.types";

/** Marks someone who came in through the round's link, not through the class roster. */
export function ParticipantViaBadge({ via }: { via: SessionParticipantVia | undefined }) {
  const t = useTranslations("instructor.sessions.via");
  return via ? <Badge variant="info" label={t(via)} /> : null;
}
