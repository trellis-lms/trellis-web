"use client";

import { TextInput } from "@astryxdesign/core/TextInput";
import { useState } from "react";
import { AUDIT_FILTER_DEBOUNCE_MS } from "@/entities/audit/audit.constants";
import { useDebouncedCallback } from "@/shared/hooks/useDebouncedCallback";

/** A typed filter: the box follows every keystroke, the URL (and so the request) waits for a pause. */
export function AuditTextFilter({
  label,
  value = "",
  onApply,
}: {
  label: string;
  value: string | undefined;
  onApply: (value: string | undefined) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [seen, setSeen] = useState(value);
  const apply = useDebouncedCallback(
    (next: string) => onApply(next.trim() || undefined),
    AUDIT_FILTER_DEBOUNCE_MS,
  );
  // Leaving the box applies at once: closing the phone dialog would otherwise drop the last keys.
  // The URL can change underneath the box (Back, "clear", a click in the detail dialog).
  if (value !== seen) {
    setSeen(value);
    if (value !== draft.trim()) setDraft(value);
  }
  return (
    <div className="w-full min-w-0 sm:w-64" onBlur={() => apply.flush()}>
      <TextInput
        label={label}
        size="sm"
        width="100%"
        value={draft}
        onChange={(next) => {
          setDraft(next);
          apply(next);
        }}
      />
    </div>
  );
}
