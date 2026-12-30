"use client";

import { useLocale, useTranslations } from "next-intl";
import { Heading } from "@astryxdesign/core/Text";
import type { AuthMethodSettings } from "@/entities/authSettings/authSettings.api";
import { formatDateTime } from "@/shared/lib/format";

type Entry = AuthMethodSettings["history"][number];

/**
 * Newest first, and the backend returns only the latest entries. An entry no account made is the
 * platform's default: its stored reason is English seed data, so the page says it in its own words.
 */
export function SignInHistory({ entries }: { entries: AuthMethodSettings["history"] }) {
  const t = useTranslations("adminAccess.authMethods");
  const locale = useLocale();

  function describe(entry: Entry, previous: Entry | undefined): string[] {
    // The oldest entry returned has nothing to compare with, so it says what was in force.
    if (!previous) {
      return [
        t(entry.password ? "changes.passwordIsOn" : "changes.passwordIsOff"),
        t(entry.google ? "changes.googleIsOn" : "changes.googleIsOff"),
        t(entry.selfTeaching ? "changes.selfTeachingIsOn" : "changes.selfTeachingIsOff"),
      ];
    }
    const lines: string[] = [];
    if (entry.password !== previous.password) {
      lines.push(t(entry.password ? "changes.passwordOn" : "changes.passwordOff"));
    }
    if (entry.google !== previous.google) {
      lines.push(t(entry.google ? "changes.googleOn" : "changes.googleOff"));
    }
    if (entry.selfTeaching !== previous.selfTeaching) {
      lines.push(t(entry.selfTeaching ? "changes.selfTeachingOn" : "changes.selfTeachingOff"));
    }
    return lines.length > 0 ? lines : [t("changes.none")];
  }

  if (entries.length === 0) return null;
  return (
    <section className="mt-8 flex min-w-0 flex-col gap-2">
      <Heading level={3}>{t("history")}</Heading>
      <p className="text-sm text-fg-muted">{t("historyNote")}</p>
      <ol className="flex flex-col divide-y divide-border">
        {entries.map((entry, index) => (
          <li key={entry.revision} className="flex min-w-0 flex-col gap-1 py-3 text-sm">
            <time className="text-xs text-fg-muted" dateTime={entry.changedAt}>
              {formatDateTime(entry.changedAt, locale)}
            </time>
            {describe(entry, entries[index + 1]).map((line) => (
              <span key={line} className="font-medium">
                {line}
              </span>
            ))}
            {/* The wire sends null, the contract says optional: either means no account. */}
            {entry.changedByName ? (
              <>
                <span className="break-words text-fg-muted">{entry.reason}</span>
                <span className="text-xs break-words text-fg-muted">
                  {t("changedBy", { name: entry.changedByName })}
                </span>
              </>
            ) : (
              <span className="text-fg-muted">{t("platformDefault")}</span>
            )}
          </li>
        ))}
      </ol>
    </section>
  );
}
