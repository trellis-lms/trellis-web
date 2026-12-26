"use client";

import { useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import type { AccessPath } from "@/entities/questionSetSharing/questionSetSharing.api";

/** Every way the reader has into an exam. */
export function AccessPathBadges({ paths }: { paths: readonly AccessPath[] }) {
  const t = useTranslations("examSharing.path");
  return (
    <span className="flex flex-wrap gap-1">
      {paths.map((path) => (
        <Badge key={path} variant="info" label={t(path)} />
      ))}
    </span>
  );
}
