"use client";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { IconButton } from "@astryxdesign/core/IconButton";
import { LIVE_PHASES as P, LIVE_QUESTION_KINDS as K } from "@/entities/liveChallenge/liveChallenge.constants";
import { sharedBoard } from "@/entities/liveChallenge/liveChallenge.board";
import type { LiveHostRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { CELEBRATIONS, celebrate } from "@/features/learning/shared/games/celebrate";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";
import { LiveBoard } from "@/features/learning/shared/liveChallenge/LiveBoard";
import { LIVE_SCALES, promptSize, revealStage } from "@/features/learning/shared/liveChallenge/liveLook";
import { LiveNextBar } from "@/features/learning/shared/liveChallenge/LiveNextBar";
import { LiveNotice } from "@/features/learning/shared/liveChallenge/LiveNotice";
import { LiveOptions } from "@/features/learning/shared/liveChallenge/LiveOptions";
import { LivePodium } from "@/features/learning/shared/liveChallenge/LivePodium";
import { LiveTimer } from "@/features/learning/shared/liveChallenge/LiveTimer";
import { LiveVoided } from "@/features/learning/shared/liveChallenge/LiveVoided";
import { useWakeLock } from "@/features/learning/shared/liveChallenge/useWakeLock";
import { MathText } from "@/features/learning/shared/math/MathText";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useFullScreen } from "@/shared/hooks/useFullScreen";
import { exitFullScreen, requestFullScreen } from "@/shared/lib/fullScreen";
import { CircleX, Gamepad2, Maximize, Minimize } from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";

/** Names on the waiting screen; the rest are counted. */
const NAMES_SHOWN = 30;

/** What the whole class looks at: big, no controls but full screen, nothing private. */
export function LiveProjector({ room, now }: { room: LiveHostRoom | null; now: number }) {
  const t = useTranslations("liveChallenge"),
    fullScreen = useFullScreen();
  const phase = room?.phase;
  useWakeLock(Boolean(room) && phase !== P.FINISHED && phase !== P.CANCELLED);
  // Confetti is drawn by the browser on its own canvas, outside React.
  useEffect(() => {
    if (phase === P.FINISHED) void celebrate(CELEBRATIONS.RECORD);
  }, [phase]);

  if (!room || phase === P.CANCELLED)
    return (
      <LiveNotice
        icon={room ? CircleX : Gamepad2}
        title={t(room ? "notice.cancelledTitle" : "notice.missingTitle")}
        body={t(room ? "notice.cancelledBody" : "notice.missingBody")}
        action={{
          label: t("host.leave"),
          href: room ? STUDIO_ROUTES.studioCohort(room.classId) : STUDIO_ROUTES.studioCohorts,
        }}
      />
    );
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-canvas">
      <ColorBlocks />
      <header className="relative flex items-center justify-between gap-4 px-6 py-4 text-xl font-medium text-fg-muted xl:px-10">
        <span className="min-w-0 truncate">
          {room.className} · {room.examTitle}
        </span>
        <span className="flex shrink-0 items-center gap-4">
          {room.question
            ? t("question.counter", { number: room.position + 1, total: room.questionCount })
            : null}
          {fullScreen.supported ? (
            <IconButton
              variant="ghost"
              label={t(fullScreen.active ? "screen.exitFull" : "screen.enterFull")}
              icon={<Icon icon={fullScreen.active ? Minimize : Maximize} size="md" />}
              onClick={fullScreen.active ? exitFullScreen : requestFullScreen}
            />
          ) : null}
        </span>
      </header>
      <div className="relative flex w-full flex-1 flex-col justify-center gap-8 px-6 pb-8 xl:px-16 2xl:gap-12 2xl:px-28">
        {phase === P.LOBBY ? <Waiting room={room} /> : null}
        {phase === P.FINISHED ? (
          <>
            <h1 className="text-center text-4xl font-semibold xl:text-6xl">{t("screen.champions")}</h1>
            {room.settings.isBoardShown ? <LivePodium rows={room.board} isLarge /> : <OwnResultHint />}
          </>
        ) : null}
        {room.question ? <Playing room={room} question={room.question} now={now} /> : null}
      </div>
    </main>
  );
}

/** With the board kept private, the class screen names nobody. */
function OwnResultHint() {
  const t = useTranslations("liveChallenge.screen");
  return <p className="text-center text-2xl font-medium text-fg-muted xl:text-3xl">{t("ownResult")}</p>;
}

function Waiting({ room }: { room: LiveHostRoom }) {
  const t = useTranslations("liveChallenge.screen");
  const hidden = room.players.length - NAMES_SHOWN;
  return (
    <div className="flex flex-col items-center gap-8 text-center">
      <h1 className="text-4xl font-semibold text-balance xl:text-6xl">{t("join")}</h1>
      <p role="status" className="text-2xl font-medium text-fg-brand xl:text-3xl">
        {t("ready", { count: room.playerCount })}
      </p>
      <ul className="flex max-w-6xl flex-wrap justify-center gap-3">
        {room.players.slice(0, NAMES_SHOWN).map((player) => (
          <li
            key={player.id}
            className="animate-scale-in rounded-card border border-border bg-surface px-5 py-2 text-xl font-semibold xl:text-2xl"
          >
            {player.name}
          </li>
        ))}
        {hidden > 0 ? (
          <li className="px-3 py-2 text-xl font-semibold text-fg-muted xl:text-2xl">
            {t("more", { count: hidden })}
          </li>
        ) : null}
      </ul>
    </div>
  );
}

function Playing({
  room,
  question,
  now,
}: {
  room: LiveHostRoom;
  question: NonNullable<LiveHostRoom["question"]>;
  now: number;
}) {
  const t = useTranslations("liveChallenge");
  const { reveal, phase } = room;
  const heading = (
    <h1
      className={cn(
        "font-semibold text-balance break-words",
        promptSize(question.prompt, LIVE_SCALES.SCREEN),
      )}
    >
      <MathText text={question.prompt} />
    </h1>
  );
  if (phase === P.PREPARE)
    return (
      <div className="flex animate-scale-in flex-col items-center gap-6 text-center">
        <p className="text-2xl font-medium text-fg-brand xl:text-3xl">{t("question.getReady")}</p>
        {heading}
      </div>
    );
  const stage = revealStage(room, now);
  if (reveal)
    return (
      <>
        {stage.isBoard ? (
          <div className="mx-auto w-full max-w-5xl animate-fade-in space-y-6">
            <h1 className="text-center text-4xl font-semibold xl:text-5xl">{t("board.title")}</h1>
            <LiveBoard
              board={sharedBoard(room.board)}
              scale={LIVE_SCALES.SCREEN}
              isSettled={stage.isSettled}
            />
          </div>
        ) : (
          <>
            {heading}
            {room.isVoided ? <LiveVoided /> : null}
            <LiveOptions
              question={question}
              scale={LIVE_SCALES.SCREEN}
              reveal={reveal}
              answeredCount={room.answeredCount}
            />
          </>
        )}
        <LiveNextBar room={room} now={now} isLarge />
      </>
    );
  return (
    <>
      <div className="flex items-center justify-between gap-8">
        <div className="min-w-0 space-y-3">
          {question.kind === K.MULTIPLE ? (
            <p className="text-2xl font-medium text-fg-brand">{t("question.multiple")}</p>
          ) : null}
          {heading}
        </div>
        <span className="flex shrink-0 flex-col items-center gap-3">
          <LiveTimer
            question={question}
            now={now}
            isRunning={phase === P.OPEN}
            className="size-32 xl:size-44"
            numberClassName="text-5xl xl:text-7xl"
          />
          <span className="text-xl font-medium whitespace-nowrap text-fg-muted tabular-nums">
            {phase === P.CLOSING
              ? t("host.saving")
              : t("screen.answered", { count: room.answeredCount, total: room.playerCount })}
          </span>
        </span>
      </div>
      <LiveOptions question={question} scale={LIVE_SCALES.SCREEN} reveal={null} />
    </>
  );
}
