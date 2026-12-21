"use client";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { SESSION_SETTINGS_SECTIONS } from "@/entities/instructor/sessions/assessmentSession.constants";
import { settingsAnchor, type SettingsSectionId } from "./SettingsSection";

// A section counts as current once its top passes this band below the sticky header.
const SPY_ROOT_MARGIN = "-96px 0px -60% 0px";

/** Table of contents of the settings page; follows the reader's scroll position. */
export function SettingsToc() {
  const t = useTranslations("instructor.sessions.settingsPage");
  const [current, setCurrent] = useState<SettingsSectionId>(SESSION_SETTINGS_SECTIONS[0]);
  useEffect(() => {
    // Scroll position is an external system: observe the section anchors the page rendered.
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.find((entry) => entry.isIntersecting);
        const id = SESSION_SETTINGS_SECTIONS.find((s) => settingsAnchor(s) === visible?.target.id);
        if (id) setCurrent(id);
      },
      { rootMargin: SPY_ROOT_MARGIN },
    );
    for (const id of SESSION_SETTINGS_SECTIONS) {
      const element = document.getElementById(settingsAnchor(id));
      if (element) observer.observe(element);
    }
    return () => observer.disconnect();
  }, []);
  return (
    <nav aria-label={t("toc")} className="min-w-0">
      <p className="hidden px-3 pb-2 text-xs font-semibold tracking-wide text-fg-muted uppercase @5xl:block">
        {t("toc")}
      </p>
      <ol className="scrollbar-none flex gap-1 overflow-x-auto @5xl:flex-col @5xl:overflow-visible">
        {SESSION_SETTINGS_SECTIONS.map((id) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${settingsAnchor(id)}`}
              aria-current={current === id ? "location" : undefined}
              onClick={() => setCurrent(id)}
              className={`block rounded-control px-3 py-2 text-sm whitespace-nowrap transition-colors duration-fast ${
                current === id
                  ? "bg-info-subtle font-medium text-fg-brand"
                  : "text-fg-muted hover:bg-surface-hover hover:text-fg"
              }`}
            >
              {t(`sections.${id}.title`)}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
