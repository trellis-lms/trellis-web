import type { ReactNode } from "react";
import { Text } from "@astryxdesign/core/Text";

/** One setting: its name and what it does on the left, the control that changes it on the right. */
export function SettingsRow({
  label,
  description,
  children,
}: {
  label: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <div className="grid gap-3 border-b border-border py-5 first:pt-0 md:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] md:items-start md:gap-8">
      <div className="flex min-w-0 flex-col gap-1">
        <Text type="body" weight="semibold">
          {label}
        </Text>
        {description ? <Text type="supporting">{description}</Text> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}
