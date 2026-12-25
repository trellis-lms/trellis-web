"use client";
import { useTranslations } from "next-intl";
import { LIVE_LIMITS, LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LivePlayerActions, LivePlayerRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { ColorBlocks } from "@/features/learning/shared/games/ColorBlocks";
import { LiveAnnouncer } from "@/features/learning/shared/liveChallenge/LiveAnnouncer";
import { LiveNotice } from "@/features/learning/shared/liveChallenge/LiveNotice";
import { useWakeLock } from "@/features/learning/shared/liveChallenge/useWakeLock";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { CircleX, Gamepad2, LogOut, Users } from "@/ui/icons/lucide";
import { LivePlayerFinal } from "./LivePlayerFinal";
import { LivePlayerQuestion } from "./LivePlayerQuestion";
import { LivePlayerReveal } from "./LivePlayerReveal";

type Props = { room: LivePlayerRoom | null; now: number; actions: LivePlayerActions };

/** The game on a student's own screen, from the waiting room to the final place. */
export function LivePlayer({ room, now, actions }: Props) {
  const t = useTranslations("liveChallenge");
  const phase = room?.phase;
  useWakeLock(Boolean(room) && !room?.isRemoved && phase !== P.FINISHED && phase !== P.CANCELLED);

  const back = {
    label: t("play.back"),
    href: room ? LEARNING_ROUTES.classDetail(room.classId) : LEARNING_ROUTES.myClasses,
  };
  if (!room)
    return (
      <LiveNotice
        icon={Gamepad2}
        title={t("notice.missingTitle")}
        body={t("notice.missingBody")}
        action={back}
      />
    );
  if (phase === P.CANCELLED)
    return (
      <LiveNotice
        icon={CircleX}
        title={t("notice.cancelledTitle")}
        body={t("notice.cancelledBody")}
        action={back}
      />
    );
  if (room.isRemoved)
    return (
      <LiveNotice
        icon={LogOut}
        title={t("notice.removedTitle")}
        body={t("notice.removedBody")}
        action={back}
      />
    );
  if (!room.me && phase !== P.FINISHED && room.playerCount >= LIVE_LIMITS.MAX_PLAYERS)
    return (
      <LiveNotice
        icon={Users}
        title={t("notice.fullTitle")}
        body={t("notice.fullBody", { max: LIVE_LIMITS.MAX_PLAYERS })}
        action={back}
      />
    );
  return (
    <main className="relative isolate flex min-h-dvh flex-col overflow-hidden bg-canvas">
      <ColorBlocks />
      <LiveAnnouncer phase={room.phase} position={room.position} question={room.question} now={now} />
      <div className="relative mx-auto flex w-full max-w-xl flex-1 flex-col p-4">
        {phase === P.LOBBY ? <Lobby room={room} /> : null}
        {phase === P.FINISHED ? <LivePlayerFinal room={room} back={back} /> : null}
        {phase === P.REVEAL ? <LivePlayerReveal room={room} now={now} /> : null}
        {room.question && phase !== P.REVEAL ? (
          <LivePlayerQuestion
            // A new question starts with nothing ticked.
            key={room.position}
            room={room}
            question={room.question}
            now={now}
            onAnswer={(choices) => actions.answer(room.position, choices)}
          />
        ) : null}
      </div>
    </main>
  );
}

function Lobby({ room }: { room: LivePlayerRoom }) {
  const t = useTranslations("liveChallenge.play");
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-5 text-center">
      <p className="rounded-control bg-tint-mint px-3 py-1 text-sm font-semibold text-success">
        {t("joined")}
      </p>
      <h1 className="text-3xl font-semibold text-balance break-words">{room.me?.name}</h1>
      <div className="w-full space-y-2 rounded-card border border-border bg-surface p-5">
        <p className="font-semibold break-words">{room.examTitle}</p>
        <p className="text-sm text-fg-muted">
          {t("rules", { count: room.questionCount, seconds: room.settings.secondsPerQuestion })}
        </p>
      </div>
      <p role="status" className="text-lg font-medium">
        {t("waitTeacher", { teacher: room.teacherName })}
      </p>
      <p className="text-sm text-fg-muted tabular-nums">{t("playersNow", { count: room.playerCount })}</p>
    </div>
  );
}
