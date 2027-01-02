"use client";

import { useEffect, useState, type ReactNode } from "react";
import { cn } from "@/ui/lib/cn";
import { NAV_ITEM_CLASSES, NAV_ITEM_CURRENT_CLASSES } from "@/ui/navigation/navItem.classes";

export type LegalTocEntry = { id: string; title: ReactNode };

// A section counts as read once its heading passes the upper third of the screen.
const READING_LINE = 1 / 3;

export function LegalToc({ entries }: { entries: LegalTocEntry[] }) {
  const [current, setCurrent] = useState(entries[0]?.id);

  useEffect(() => {
    const headings = entries
      .map(({ id }) => document.getElementById(id))
      .filter((heading): heading is HTMLElement => heading !== null);
    let frame = 0;
    const update = () => {
      frame = 0;
      const line = window.innerHeight * READING_LINE;
      const passed = headings.filter((heading) => heading.getBoundingClientRect().top <= line);
      // The last sections are too short to reach the line, so the foot of the page selects the last one.
      const atEnd = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2;
      setCurrent((atEnd ? headings.at(-1) : (passed.at(-1) ?? headings[0]))?.id);
    };
    const schedule = () => {
      if (frame === 0) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [entries]);

  return (
    <ul className="flex flex-col gap-1">
      {entries.map(({ id, title }) => (
        <li key={id}>
          <a
            href={`#${id}`}
            aria-current={current === id ? "location" : undefined}
            onClick={() => setCurrent(id)}
            className={cn(
              NAV_ITEM_CLASSES,
              "px-3 py-2 whitespace-normal",
              current === id && NAV_ITEM_CURRENT_CLASSES,
            )}
          >
            {title}
          </a>
        </li>
      ))}
    </ul>
  );
}
