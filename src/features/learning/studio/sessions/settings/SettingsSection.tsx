import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { Icon } from "@astryxdesign/core/Icon";
import type { SESSION_SETTINGS_SECTIONS } from "@/entities/instructor/sessions/assessmentSession.constants";

export type SettingsSectionId = (typeof SESSION_SETTINGS_SECTIONS)[number];

/** The anchor a settings section renders and the table of contents scrolls to. */
export const settingsAnchor = (id: SettingsSectionId) => `session-settings-${id}`;

export function SettingsSection({
  id,
  icon,
  title,
  description,
  children,
}: {
  id: SettingsSectionId;
  icon: LucideIcon;
  title: string;
  description?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={settingsAnchor(id)}
      aria-labelledby={`${settingsAnchor(id)}-title`}
      className="min-w-0 scroll-mt-24 rounded-card border border-border bg-surface"
    >
      <header className="flex items-start gap-3 border-b border-border px-5 py-4">
        <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-control bg-info-subtle text-fg-brand">
          <Icon icon={icon} size="sm" />
        </span>
        <div className="min-w-0">
          <h2 id={`${settingsAnchor(id)}-title`} className="text-base font-semibold">
            {title}
          </h2>
          {description ? <p className="mt-1 text-sm text-fg-muted">{description}</p> : null}
        </div>
      </header>
      <div className="@container min-w-0 space-y-5 px-5 py-5">{children}</div>
    </section>
  );
}

/** One setting row: label and explanation on the left, the control on the right (stacked whenever its section is narrow). */
export function SettingRow({
  title,
  description,
  badge,
  children,
}: {
  title: string;
  description?: string;
  badge?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="grid min-w-0 gap-3 border-t border-border pt-5 first:border-t-0 first:pt-0 @2xl:grid-cols-[minmax(0,15rem)_minmax(0,1fr)] @2xl:gap-6">
      <div className="min-w-0">
        <p className="flex flex-wrap items-center gap-2 text-sm font-medium">
          {title}
          {badge}
        </p>
        {description ? <p className="mt-1 text-xs leading-relaxed text-fg-muted">{description}</p> : null}
      </div>
      <div className="@container min-w-0 space-y-3">{children}</div>
    </div>
  );
}
