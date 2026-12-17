import type { ReactNode } from "react";
import { Text } from "@astryxdesign/core/Text";

/**
 * One setting, as in the Astryx `settings-sidebar` template: the name with its value or explanation
 * underneath, and the control or action that changes it on the right.
 */
export function SettingsRow({
  label,
  description,
  children,
  isStacked = false,
}: {
  label: string;
  description?: ReactNode;
  children?: ReactNode;
  /** Text fields take the full row under the name instead of a narrow slot on the right. */
  isStacked?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3 border-b border-border py-4">
      <div className="flex min-w-0 flex-1 basis-60 flex-col gap-0.5">
        <Text type="body" weight="semibold">
          {label}
        </Text>
        {description ? (
          <Text type="supporting" color="secondary" className="break-words">
            {description}
          </Text>
        ) : null}
      </div>
      {children ? (
        <div className={isStacked ? "w-full min-w-0" : "flex min-w-0 shrink-0 items-center"}>{children}</div>
      ) : null}
    </div>
  );
}
