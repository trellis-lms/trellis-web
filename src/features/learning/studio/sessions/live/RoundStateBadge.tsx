"use client";
import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { STATE_BADGES } from "@/entities/examRounds/examRounds.constants";
import type { RoundState } from "@/entities/examRounds/examRounds.types";

export function RoundStateBadge({ state }: { state: RoundState }) {
  const t = useTranslations("examRounds.states");
  return <Badge variant={STATE_BADGES[state]} label={t(state)} />;
}
