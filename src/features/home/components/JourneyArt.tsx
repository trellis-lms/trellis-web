import { useTranslations } from "next-intl";
import { Award, Bookmark, Check, Link2, Timer } from "@/ui/icons/lucide";
import { ProgressRing } from "@/ui/feedback/ProgressRing";
import { IN_VIEW_GROW_X, IN_VIEW_POP } from "@/ui/motion/InView";
import { cn } from "@/ui/lib/cn";
import { Icon } from "@astryxdesign/core/Icon";

/*
 * Small drawings of each step, made of the same pieces as the real screens. They are pictures, not
 * controls: every one is aria-hidden, and its motion starts when the section is first seen.
 */

/** A fixture link: the same open movie the video showcase plays. */
const SAMPLE_LINK = "youtube.com/watch?v=_cMxraX_5RE";
/** Two real lines of the showcase film, with the keys of their translations. */
const TRANSCRIPT_LINES = [
  { key: "line2", time: "3:26", text: "Could I interest you in some peppermint tea?" },
  { key: "line3", time: "3:28", text: "What are you guys?" },
] as const;
const ACTIVE_TRANSCRIPT_LINE = 1;
const TRANSCRIPT_DELAYS = ["stagger-3", "stagger-4"] as const;
const DICTATION = [
  { word: "What", isRight: true },
  { word: "are", isRight: true },
  { word: "your", isRight: false },
  { word: "guys", isRight: true },
] as const;
const DICTATION_DELAYS = ["stagger-2", "stagger-3", "stagger-4", "stagger-5"] as const;
/** Question 7 of 20, as a share of the bar. */
const EXAM_PROGRESS = "w-1/3";
/** A gap-fill question built from the showcase film's line, as a fixture. */
const EXAM_QUESTION = "What are ___ guys?";
const EXAM_OPTIONS = ["you", "your", "yours"] as const;
const EXAM_CHOSEN = 0;
const EXAM_DELAYS = ["stagger-4", "stagger-5", "stagger-6"] as const;
const MILESTONE_PERCENT = 70;
const XP_GAINED = 20;

const FRAME = "flex flex-col gap-2.5 p-3";
const CHIP =
  "flex w-fit items-center gap-1.5 rounded-control border border-border bg-surface px-2 py-1 text-xs font-semibold";

export function ContentArt() {
  const t = useTranslations("home.journey.art");
  const tLine = useTranslations("home.videoShowcase.mock");
  return (
    <div className={FRAME}>
      <p className="flex h-8 items-center gap-2 rounded-control bg-surface px-2 text-xs text-fg-muted">
        <Icon icon={Link2} size="sm" className="shrink-0 text-fg-brand" />
        <span className="truncate font-mono">{SAMPLE_LINK}</span>
        <span className="h-3.5 w-px shrink-0 animate-caret bg-fg" />
      </p>
      <ul className="grid gap-1">
        {TRANSCRIPT_LINES.map((line, index) => (
          <li
            key={line.key}
            className={cn(
              "flex gap-2 rounded-control px-1.5 py-1",
              index === ACTIVE_TRANSCRIPT_LINE && "bg-brand/10",
              IN_VIEW_POP,
              TRANSCRIPT_DELAYS[index],
            )}
          >
            <span className="shrink-0 font-mono text-xs text-fg-subtle tabular-nums">{line.time}</span>
            <span className="grid min-w-0 text-xs leading-snug">
              <span className="truncate font-medium text-fg">{line.text}</span>
              <span className="truncate text-fg-muted">{tLine(line.key)}</span>
            </span>
          </li>
        ))}
      </ul>
      <span className={cn(CHIP, "text-success", IN_VIEW_POP, "stagger-6")}>
        <Icon icon={Check} size="sm" />
        {t("captionsReady")}
      </span>
    </div>
  );
}

export function PracticeArt() {
  const t = useTranslations("home.journey.art");
  return (
    <div className={FRAME}>
      <p className="flex flex-wrap gap-1 p-1 text-sm font-medium text-fg">
        {DICTATION.map(({ word, isRight }, index) => (
          <span
            key={word}
            className={cn(
              "rounded-control px-1.5",
              isRight ? "bg-success-subtle" : "bg-danger-subtle",
              IN_VIEW_POP,
              DICTATION_DELAYS[index],
            )}
          >
            {word}
          </span>
        ))}
      </p>
      <span className={cn(CHIP, "text-fg", IN_VIEW_POP, "stagger-7")}>
        <Icon icon={Bookmark} size="sm" className="text-fg-brand" />
        {t("wordSaved")}
      </span>
    </div>
  );
}

export function ExamArt() {
  const t = useTranslations("home.journey.art");
  return (
    <div className={FRAME}>
      <p className="flex items-center justify-between gap-2 text-xs font-semibold text-fg">
        <span className="truncate">{t("mockExam")}</span>
        <span className="flex shrink-0 items-center gap-1 font-mono text-fg-muted tabular-nums">
          <Icon icon={Timer} size="sm" />
          {t("timeLeft")}
        </span>
      </p>
      <span className="h-1 overflow-hidden rounded-full bg-border">
        <span
          className={cn("block h-full rounded-full bg-brand", EXAM_PROGRESS, IN_VIEW_GROW_X, "stagger-3")}
        />
      </span>
      <p className="text-sm font-medium text-fg">{EXAM_QUESTION}</p>
      <ul className="grid grid-cols-3 gap-1.5">
        {EXAM_OPTIONS.map((option, index) => {
          const isChosen = index === EXAM_CHOSEN;
          return (
            <li
              key={option}
              className={cn(
                "flex items-center justify-center gap-1.5 rounded-control border px-2 py-1.5 text-xs font-medium",
                isChosen
                  ? "border-brand bg-brand/10 text-fg-brand"
                  : "border-border bg-surface text-fg-muted",
                IN_VIEW_POP,
                EXAM_DELAYS[index],
              )}
            >
              {isChosen ? <Icon icon={Check} size="sm" /> : null}
              {option}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function RewardArt() {
  const t = useTranslations("home.journey.art");
  return (
    <div className="flex items-center gap-4 p-3">
      <ProgressRing value={MILESTONE_PERCENT} label={t("milestone")} className="size-16 shrink-0">
        <Icon icon={Award} size="md" className="text-fg-brand" />
      </ProgressRing>
      <div className="grid min-w-0 gap-2">
        <span className={cn(CHIP, "animate-float text-fg-brand")}>{t("xp", { count: XP_GAINED })}</span>
        <span className="text-xs leading-snug text-fg-muted">{t("milestone")}</span>
      </div>
    </div>
  );
}
