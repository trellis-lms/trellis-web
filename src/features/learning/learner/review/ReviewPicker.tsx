"use client";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Icon } from "@astryxdesign/core/Icon";
import { SegmentedControl, SegmentedControlItem } from "@astryxdesign/core/SegmentedControl";
import {
  REVIEW_GAMES,
  REVIEW_PICKS,
  REVIEW_RESULTS,
  type ReviewGame,
  type ReviewPick,
} from "@/entities/learning/reviewGames/reviewGames.constants";
import { pickedKeys } from "@/entities/learning/reviewGames/reviewGames.selectors";
import type { ReviewDeck, ReviewSelection } from "@/entities/learning/reviewGames/reviewGames.types";
import { MathText } from "@/features/learning/shared/math/MathText";
import { CircleCheck, CircleX, Info, Layers, Timer } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

const RESULT_LOOK = {
  [REVIEW_RESULTS.RIGHT]: { icon: CircleCheck, ink: "text-success" },
  [REVIEW_RESULTS.WRONG]: { icon: CircleX, ink: "text-danger" },
} as const;

/**
 * Chooses what to practise before a game: the questions got wrong, the whole paper, or a hand-picked
 * set. Both games play the same choice; the race skips the questions it cannot ask and says so.
 */
export function ReviewPicker({
  deck,
  selection,
  onChange,
  onPlay,
}: {
  deck: ReviewDeck;
  selection: ReviewSelection;
  onChange: (selection: ReviewSelection) => void;
  onPlay: (game: ReviewGame, keys: string[]) => void;
}) {
  const t = useTranslations("learnerReview.games.picker"),
    tGames = useTranslations("learnerReview.games"),
    tTypes = useTranslations("examBuilder.types");
  const keys = pickedKeys(deck, selection.pick, selection.custom);
  const chosen = new Set(keys);
  const raceCount = deck.questions.filter((question) => chosen.has(question.key) && question.inRace).length;
  const missed = deck.questions.filter((question) => question.result === REVIEW_RESULTS.WRONG).length;
  const toggle = (key: string, isOn: boolean) => {
    const custom = new Set(selection.custom);
    if (isOn) custom.add(key);
    else custom.delete(key);
    onChange({ pick: REVIEW_PICKS.CUSTOM, custom });
  };

  return (
    <div className="flex min-w-0 flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <SegmentedControl
          size="sm"
          label={t("label")}
          value={selection.pick}
          onChange={(value) =>
            onChange({
              pick: value as ReviewPick,
              // Opening "choose" starts from the current pick, so it can be trimmed rather than rebuilt.
              custom:
                value === REVIEW_PICKS.CUSTOM && selection.pick !== REVIEW_PICKS.CUSTOM
                  ? new Set(keys)
                  : selection.custom,
            })
          }
        >
          <SegmentedControlItem value={REVIEW_PICKS.MISSED} label={t("missed", { count: missed })} />
          <SegmentedControlItem value={REVIEW_PICKS.ALL} label={t("all", { count: deck.questions.length })} />
          <SegmentedControlItem value={REVIEW_PICKS.CUSTOM} label={t("custom")} />
        </SegmentedControl>
        {selection.pick === REVIEW_PICKS.CUSTOM ? (
          <span className="flex gap-1">
            <Button
              size="sm"
              variant="ghost"
              label={t("selectAll")}
              onClick={() =>
                onChange({ pick: REVIEW_PICKS.CUSTOM, custom: new Set(deck.questions.map((q) => q.key)) })
              }
            />
            <Button
              size="sm"
              variant="ghost"
              label={t("clear")}
              onClick={() => onChange({ pick: REVIEW_PICKS.CUSTOM, custom: new Set() })}
            />
          </span>
        ) : null}
      </div>

      {selection.pick === REVIEW_PICKS.MISSED && !missed ? (
        <p className="flex items-start gap-2 rounded-control bg-canvas px-3 py-2 text-sm text-fg-muted">
          <Icon icon={Info} size="sm" className="mt-0.5 shrink-0" />
          {t("noneMissed")}
        </p>
      ) : (
        <ul className="max-h-96 divide-y divide-border overflow-y-auto rounded-card border border-border bg-surface">
          {deck.questions.map((question) => {
            const look = RESULT_LOOK[question.result];
            const isOn = chosen.has(question.key);
            return (
              <li
                key={question.key}
                className={cn(
                  "flex min-w-0 items-start gap-3 px-4 py-3",
                  selection.pick !== REVIEW_PICKS.CUSTOM && !isOn && "hidden",
                )}
              >
                <span className="min-w-0 flex-1">
                  {selection.pick === REVIEW_PICKS.CUSTOM ? (
                    <>
                      <CheckboxInput
                        label={t("questionNumber", { number: question.number })}
                        description={tTypes(question.type)}
                        value={isOn}
                        onChange={(value) => toggle(question.key, value)}
                      />
                      <span className="block pl-7 text-sm break-words">
                        <MathText text={question.prompt} />
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="block text-sm font-medium break-words">
                        <MathText
                          text={t("question", { number: question.number, prompt: question.prompt })}
                        />
                      </span>
                      <span className="block text-xs text-fg-muted">{tTypes(question.type)}</span>
                    </>
                  )}
                </span>
                <span className={cn("flex shrink-0 items-center gap-1 text-xs font-semibold", look.ink)}>
                  <Icon icon={look.icon} size="sm" />
                  {t(`results.${question.result}`)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <div className="flex flex-col gap-3 rounded-card border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <span className="min-w-0 text-sm">
          <span className="block font-semibold">{t("chosen", { count: keys.length })}</span>
          {keys.length > 0 && raceCount < keys.length ? (
            <span className="block text-xs text-fg-muted">
              {raceCount ? t("raceSome", { count: raceCount }) : t("raceNone")}
            </span>
          ) : null}
        </span>
        <span className="flex flex-wrap gap-2">
          <Button
            variant="primary"
            label={tGames("race.start")}
            icon={<Icon icon={Timer} size="sm" />}
            isDisabled={!raceCount}
            onClick={() => onPlay(REVIEW_GAMES.RACE, keys)}
          />
          <Button
            variant="secondary"
            label={tGames("cards.start")}
            icon={<Icon icon={Layers} size="sm" />}
            isDisabled={!keys.length}
            onClick={() => onPlay(REVIEW_GAMES.CARDS, keys)}
          />
        </span>
      </div>
    </div>
  );
}
