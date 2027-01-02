"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { TRUTH } from "@/entities/learning/examText/examText.games";
import { reviewGamesApi } from "@/entities/learning/reviewGames/reviewGames.api";
import {
  REVIEW_GAMES,
  REVIEW_GAME_ERROR_MESSAGES,
  REVIEW_RUN_ID_PREFIX,
  REVIEW_RUN_MAX_ANSWERS,
  type ReviewGame,
} from "@/entities/learning/reviewGames/reviewGames.constants";
import {
  reviewReplyBody,
  reviewRunAnswers,
  reviewVerdict,
  toDeck,
} from "@/entities/learning/reviewGames/reviewGames.mappers";
import {
  isGameGone,
  useReviewDeck,
  useSaveReviewRun,
} from "@/entities/learning/reviewGames/reviewGames.queries";
import { initialSelection, narrowDeck } from "@/entities/learning/reviewGames/reviewGames.selectors";
import type { ReviewSelection } from "@/entities/learning/reviewGames/reviewGames.types";
import { getApiErrorMessage, useApiErrorHandler } from "@/shared/api/errors";
import { randomId } from "@/shared/lib/id";
import { GamePanel } from "@/features/learning/shared/games/GamePanel";
import { TimeAttackGame } from "@/features/learning/shared/games/TimeAttackGame";
import { PANEL_LOOK } from "@/features/learning/shared/games/panelLook";
import { ErrorState } from "@/ui/feedback/ErrorState";
import { ListChecks } from "@/ui/icons/lucide";
import { ExamCardPractice } from "./ExamCardPractice";
import { ReviewPicker } from "./ReviewPicker";

const GAME_LOOK = {
  [REVIEW_GAMES.RACE]: PANEL_LOOK.RACE,
  [REVIEW_GAMES.CARDS]: PANEL_LOOK.CARDS,
} as const;
const PICKER_LOOK = { icon: ListChecks, tile: "bg-surface", ink: "text-fg-muted" } as const;
const SKELETON_HEIGHT = 320;

/** One released paper: choose what to practise, then play it. */
export function ReviewGamePanel({
  roundId,
  selection,
  onSelectionChange,
  onClose,
}: {
  roundId: string;
  selection: ReviewSelection | undefined;
  onSelectionChange: (selection: ReviewSelection) => void;
  onClose: () => void;
}) {
  const t = useTranslations("learnerReview.games"),
    tRoot = useTranslations(),
    tQuestion = useTranslations("examBuilder.question");
  const query = useReviewDeck(roundId);
  const showError = useApiErrorHandler();
  const save = useSaveReviewRun(roundId, (error) =>
    showError(error, {
      codeMessages: REVIEW_GAME_ERROR_MESSAGES,
      fallback: "learnerReview.games.errors.failure",
    }),
  );
  const [playing, setPlaying] = useState<{ game: ReviewGame; keys: string[] } | null>(null);

  const deck = useMemo(
    () =>
      query.data &&
      toDeck(query.data, { [TRUTH.TRUE]: tQuestion("true"), [TRUTH.FALSE]: tQuestion("false") }),
    [query.data, tQuestion],
  );
  const narrowed = useMemo(() => (deck && playing ? narrowDeck(deck, playing.keys) : null), [deck, playing]);
  const isGone = isGameGone(query.error) || isGameGone(save.error);
  const name = query.data?.game.name;
  const look = playing ? GAME_LOOK[playing.game] : PICKER_LOOK;
  const panel = useRef<HTMLDivElement>(null);
  // Loading, the picker or a game: each is a new view of another height.
  const view = playing?.game ?? (deck || query.isError ? "picker" : "loading");
  // Take the student to each one. The games are imported with this panel, so the height is known here.
  useEffect(() => {
    panel.current?.focus({ preventScroll: true });
    panel.current?.scrollIntoView({ block: "start" });
  }, [view]);

  function body() {
    if (isGone)
      return (
        <p role="alert" className="text-sm text-danger">
          {t("errors.notFound")}
        </p>
      );
    if (query.isError)
      return (
        <ErrorState
          title={t("loadFailed")}
          description={getApiErrorMessage(query.error, tRoot)}
          retryLabel={t("retry")}
          onRetry={() => void query.refetch()}
        />
      );
    if (!deck)
      return (
        <div role="status" aria-label={t("loading")}>
          <Skeleton height={SKELETON_HEIGHT} />
        </div>
      );
    if (!playing || !narrowed)
      return (
        <ReviewPicker
          deck={deck}
          selection={selection ?? initialSelection(deck)}
          onChange={onSelectionChange}
          onPlay={(game, keys) => {
            save.reset();
            setPlaying({ game, keys });
          }}
        />
      );
    if (playing.game === REVIEW_GAMES.CARDS)
      return <ExamCardPractice key={playing.keys.join()} roundId={roundId} cards={narrowed.cards} />;
    return (
      <TimeAttackGame
        key={playing.keys.join()}
        items={narrowed.items}
        best={query.data?.game.bestScore ?? 0}
        check={(item) => async (reply, signal) =>
          reviewVerdict(
            await reviewGamesApi.check(roundId, item.questionKey, reviewReplyBody(item, reply), signal),
          )
        }
        result={{
          score: save.data?.score,
          isSaving: save.isPending,
          onRetry: save.isError ? () => save.mutate(save.variables) : undefined,
        }}
        errorMessages={REVIEW_GAME_ERROR_MESSAGES}
        onFinish={(replies) => {
          save.reset();
          if (!replies.length) return;
          const answers = reviewRunAnswers(replies);
          save.mutate({
            clientRunId: randomId(REVIEW_RUN_ID_PREFIX),
            answers: answers.slice(0, REVIEW_RUN_MAX_ANSWERS),
          });
        }}
      />
    );
  }

  return (
    <div
      ref={panel}
      tabIndex={-1}
      role="group"
      aria-label={name ?? t("picker.title")}
      className="scroll-mt-4"
    >
      <GamePanel
        look={look}
        title={playing ? t(`${playing.game}.name`) : t("picker.title")}
        note={playing && name ? t("playingCount", { name, count: playing.keys.length }) : name}
        closeLabel={playing && !isGone ? t("leave") : t("picker.close")}
        onClose={() => (playing && !isGone ? setPlaying(null) : onClose())}
      >
        {body()}
      </GamePanel>
    </div>
  );
}
