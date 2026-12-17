"use client";

import { useTranslations } from "next-intl";
import type { LucideIcon } from "lucide-react";
import { Bookmark, PenLine } from "@/ui/icons/lucide";
import { IN_VIEW_POP } from "@/ui/motion/InView";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";
import {
  SHOWCASE_SCENES,
  useShowcaseScene,
  type ShowcaseScene,
} from "@/features/video-study/shared/studyDemo.scene";

type ModeLook = {
  scene: ShowcaseScene;
  icon: LucideIcon;
  tile: string;
  /** Cards pop in left to right; the icon shakes once its card has landed. */
  popDelay: string;
  wiggleDelay: string;
};

/** One class per position: Tailwind only generates class names it can read in the source. */
const MODES: readonly ModeLook[] = [
  {
    scene: SHOWCASE_SCENES.DICTATION,
    icon: PenLine,
    tile: "bg-tint-amber",
    popDelay: "stagger-4",
    wiggleDelay: "stagger-10",
  },
  {
    scene: SHOWCASE_SCENES.WORDS,
    icon: Bookmark,
    tile: "bg-tint-rose",
    popDelay: "stagger-5",
    wiggleDelay: "stagger-11",
  },
];

/** The study modes the mock plays. The card for the scene the mock is playing gets a brand border. */
export function ShowcaseModeCards() {
  const t = useTranslations("home.videoShowcase.modes");
  const { scene } = useShowcaseScene();
  return (
    <ul className="grid gap-3">
      {MODES.map(({ scene: mode, icon, tile, popDelay, wiggleDelay }) => {
        const isCurrent = mode === scene;
        return (
          <li key={mode} className={cn(IN_VIEW_POP, popDelay)}>
            {/* The pop-in owns the wrapper's translate, so the hover lift lives one element deeper. */}
            <div
              className={cn(
                "flex items-start gap-4 rounded-card border bg-canvas p-4 transition-transform duration-normal ease-standard hover:-translate-y-0.5 active:scale-98",
                isCurrent ? "border-brand" : "border-border",
              )}
            >
              <span
                className={cn(
                  "grid size-11 shrink-0 place-items-center rounded-control text-fg transition-transform duration-slow ease-emphasized group-data-[state=visible]/view:animate-wiggle",
                  tile,
                  wiggleDelay,
                  isCurrent && "scale-110",
                )}
              >
                <Icon icon={icon} size="md" />
              </span>
              <div className="min-w-0">
                <p className="text-base font-semibold text-fg">{t(`${mode}.title`)}</p>
                <p className="mt-1 text-sm leading-relaxed text-fg-muted">{t(`${mode}.body`)}</p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
