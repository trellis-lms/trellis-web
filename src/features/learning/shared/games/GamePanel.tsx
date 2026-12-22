"use client";

import { useEffect, useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { Maximize, Minimize, X } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { ColorBlocks } from "./ColorBlocks";

type Props = {
  /** The icon, the tile behind it and its own colour. */
  look: { icon: LucideIcon; tile: string; ink: string };
  title: string;
  note?: string | undefined;
  /** The panel is the whole page, so its title is the page's heading. */
  isPage?: boolean;
  /** On a tall screen the board reaches the bottom of the panel and its content sits in the middle. */
  fillsHeight?: boolean;
  closeLabel: string;
  onClose: () => void;
  children: ReactNode;
};

/**
 * The board every way of practising is played on, exam games and word cards alike: colour blocks
 * behind, what is being played on top, and buttons to fill the screen or leave.
 */
export function GamePanel({
  look,
  title,
  note,
  isPage = false,
  fillsHeight = false,
  closeLabel,
  onClose,
  children,
}: Props) {
  const t = useTranslations("learnerReview.games");
  const [isFull, setIsFull] = useState(false);
  // Esc leaves the browser's full screen; the panel follows it back to its place on the page.
  useEffect(() => {
    const sync = () => {
      if (!document.fullscreenElement) setIsFull(false);
    };
    document.addEventListener("fullscreenchange", sync);
    return () => {
      document.removeEventListener("fullscreenchange", sync);
      if (document.fullscreenElement) void document.exitFullscreen();
    };
  }, []);

  /**
   * The whole page goes full screen and the panel covers it, rather than the panel alone: confetti
   * draws on the page, and a full-screen element would hide it.
   */
  function toggleFull() {
    if (isFull) {
      setIsFull(false);
      if (document.fullscreenElement) void document.exitFullscreen();
      return;
    }
    setIsFull(true);
    // Embedded frames may refuse full screen; the panel still covers the page then.
    document.documentElement.requestFullscreen?.().catch(() => undefined);
  }

  const Title = isPage ? "h1" : "span";
  return (
    <div
      className={cn(
        "relative isolate min-w-0 bg-canvas",
        isFull
          ? "fixed inset-0 z-dialog overflow-y-auto"
          : "overflow-hidden rounded-card border border-border",
        fillsHeight && !isFull && "md:tall:flex md:tall:min-h-board md:tall:flex-col",
      )}
    >
      <ColorBlocks />
      <div
        className={cn(
          "relative flex min-w-0 flex-col gap-4 p-4 lg:p-6",
          fillsHeight && "md:tall:flex-1",
          // Enlarged, the board sits in a readable column in the middle of the screen.
          isFull && "mx-auto min-h-full w-full max-w-5xl justify-center py-10",
        )}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="flex min-w-0 items-center gap-3">
            <span
              className={cn("flex size-10 shrink-0 items-center justify-center rounded-control", look.tile)}
            >
              <Icon icon={look.icon} size="md" className={look.ink} />
            </span>
            <span className="min-w-0">
              <Title className="block font-semibold break-words">{title}</Title>
              {note ? <span className="block text-xs break-words text-fg-muted">{note}</span> : null}
            </span>
          </span>
          <span className="flex gap-2">
            <Button
              size="sm"
              variant="secondary"
              label={isFull ? t("shrink") : t("enlarge")}
              icon={<Icon icon={isFull ? Minimize : Maximize} size="sm" />}
              onClick={toggleFull}
            />
            <Button
              size="sm"
              variant="secondary"
              label={closeLabel}
              icon={<Icon icon={X} size="sm" />}
              onClick={onClose}
            />
          </span>
        </div>
        {fillsHeight ? (
          <div className="flex min-w-0 flex-col gap-4 md:tall:flex-1 md:tall:justify-center">{children}</div>
        ) : (
          children
        )}
      </div>
    </div>
  );
}
