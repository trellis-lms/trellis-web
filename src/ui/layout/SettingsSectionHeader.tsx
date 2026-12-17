import type { ReactNode } from "react";
import { Heading, Text } from "@astryxdesign/core/Text";

/** The title of the selected settings section, with an optional status or action beside it. */
export function SettingsSectionHeader({
  title,
  description,
  aside,
}: {
  title: string;
  description?: string;
  aside?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3 border-b border-border pb-5">
      <div className="flex min-w-0 flex-col gap-1">
        <Heading level={2}>{title}</Heading>
        {description ? <Text type="supporting">{description}</Text> : null}
      </div>
      {aside}
    </div>
  );
}
