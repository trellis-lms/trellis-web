import type { ReactNode } from "react";

/** The actions that apply a settings section, kept at the foot of its panel. */
export function SettingsSaveBar({ note, children }: { note?: ReactNode; children: ReactNode }) {
  return (
    <div className="mt-2 flex flex-wrap items-center justify-between gap-3 pt-4">
      <div className="min-w-0 flex-1 text-sm text-fg-muted">{note}</div>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}
