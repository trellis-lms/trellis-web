"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Icon } from "@astryxdesign/core/Icon";
import { Switch } from "@astryxdesign/core/Switch";
import { LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveHostActions, LiveHostRoom } from "@/entities/liveChallenge/liveChallenge.types";
import { LivePodium } from "@/features/learning/shared/liveChallenge/LivePodium";
import { LiveNotice } from "@/features/learning/shared/liveChallenge/LiveNotice";
import { secondsLeft } from "@/features/learning/shared/liveChallenge/liveLook";
import { useWakeLock } from "@/features/learning/shared/liveChallenge/useWakeLock";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import {
  ArrowLeft,
  ArrowRight,
  CircleX,
  Flag,
  Gamepad2,
  MonitorSmartphone,
  Play,
  Trophy,
} from "@/ui/icons/lucide";
import { cn } from "@/ui/lib/cn";
import { LiveHostLobby } from "./LiveHostLobby";
import { LiveHostPlayers } from "./LiveHostPlayers";
import { LiveHostQuestion } from "./LiveHostQuestion";
import { LiveReport } from "./LiveReport";

const NEW_TAB = "_blank";
const CONFIRM = { FINISH: "finish", CANCEL: "cancel", REMOVE: "remove" } as const;
type Confirm =
  | { kind: typeof CONFIRM.FINISH | typeof CONFIRM.CANCEL }
  | { kind: typeof CONFIRM.REMOVE; player: { id: string; name: string } };

type Props = { room: LiveHostRoom | null; now: number; actions: LiveHostActions };

/** The page the teacher runs the game from; the class watches the projector page instead. */
export function LiveHostConsole({ room, now, actions }: Props) {
  const t = useTranslations("liveChallenge.host"),
    tBoard = useTranslations("liveChallenge.board"),
    tNotice = useTranslations("liveChallenge.notice");
  const [confirm, setConfirm] = useState<Confirm | null>(null);
  const isPlaying = Boolean(room && room.phase !== P.FINISHED && room.phase !== P.CANCELLED);
  useWakeLock(isPlaying);

  if (!room)
    return (
      <LiveNotice
        icon={Gamepad2}
        title={tNotice("missingTitle")}
        body={tNotice("missingBody")}
        action={{ label: t("leave"), href: STUDIO_ROUTES.studioCohorts }}
      />
    );
  const classHref = STUDIO_ROUTES.studioCohort(room.classId);
  if (room.phase === P.CANCELLED)
    return (
      <LiveNotice
        icon={CircleX}
        title={tNotice("cancelledTitle")}
        body={tNotice("cancelledBody")}
        action={{ label: t("leave"), href: classHref }}
      />
    );

  const step = { phase: room.phase, position: room.position },
    isLobby = room.phase === P.LOBBY,
    left = room.questionCount - room.position - 1;
  const main =
    room.phase === P.LOBBY
      ? { label: t("start"), icon: Play, run: () => actions.start(step), isDisabled: !room.playerCount }
      : room.phase === P.REVEAL
        ? left > 0
          ? { label: t("next"), icon: ArrowRight, run: () => actions.next(step), isDisabled: false }
          : { label: t("toResults"), icon: Trophy, run: actions.finish, isDisabled: false }
        : {
            label: t("closeQuestion"),
            icon: Flag,
            run: () => actions.closeQuestion(step),
            isDisabled: room.phase !== P.OPEN,
          };
  const dialog = !confirm
    ? null
    : confirm.kind === CONFIRM.REMOVE
      ? {
          title: t("removeTitle", { name: confirm.player.name }),
          body: t("removeBody"),
          keep: t("keepRoom"),
          go: t("removeConfirm"),
          run: () => actions.removePlayer(confirm.player.id),
        }
      : confirm.kind === CONFIRM.CANCEL
        ? {
            title: t("cancelTitle"),
            body: t("cancelBody"),
            keep: t("keepRoom"),
            go: t("cancelRoom"),
            run: actions.cancel,
          }
        : {
            title: t("finishTitle"),
            body: t("finishBody", { count: left }),
            keep: t("keep"),
            go: t("finish"),
            run: actions.finish,
          };

  return (
    <main className={cn("flex min-h-dvh flex-col bg-canvas", isPlaying && "lg:h-dvh")}>
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex w-full max-w-screen-2xl flex-wrap items-center justify-between gap-3 px-4 py-3 lg:px-6">
          <div className="min-w-0">
            <h1 className="text-lg font-semibold break-words">{room.examTitle}</h1>
            <p className="text-sm text-fg-muted">
              {room.className} ·{" "}
              {t("settings", { count: room.questionCount, seconds: room.settings.secondsPerQuestion })}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isPlaying ? (
              <>
                <Button
                  variant="secondary"
                  icon={<Icon icon={MonitorSmartphone} size="sm" />}
                  label={t("screen")}
                  href={STUDIO_ROUTES.studioLiveChallengeScreen(room.id)}
                  target={NEW_TAB}
                />
                <Button
                  variant="ghost"
                  label={t(isLobby ? "cancelRoom" : "finish")}
                  onClick={() => setConfirm({ kind: isLobby ? CONFIRM.CANCEL : CONFIRM.FINISH })}
                />
              </>
            ) : (
              <Button
                variant="secondary"
                icon={<Icon icon={ArrowLeft} size="sm" />}
                label={t("leave")}
                href={classHref}
              />
            )}
          </div>
        </div>
      </header>

      {room.report ? (
        <LiveReport room={room} report={room.report} />
      ) : !isPlaying ? (
        // The game is over and its results are on their way.
        <div className="w-full p-4 py-8 lg:p-8">
          <LivePodium rows={room.board} />
        </div>
      ) : (
        <div className="mx-auto grid min-h-0 w-full max-w-screen-2xl flex-1 gap-4 p-4 lg:grid-cols-[minmax(0,1fr)_22rem] lg:p-6 xl:grid-cols-[minmax(0,1fr)_26rem] xl:gap-6">
          <section className="flex min-h-0 min-w-0 flex-col rounded-card border border-border bg-surface">
            {isLobby ? <LiveHostLobby room={room} /> : <LiveHostQuestion room={room} now={now} />}
            {/* One button moves the game on, in one place, so the teacher never looks for it. */}
            <div className="sticky bottom-0 z-sticky flex shrink-0 flex-wrap items-center justify-end gap-x-5 gap-y-3 rounded-b-card border-t border-border bg-surface px-5 py-4 lg:static">
              {isLobby ? null : (
                <span className="flex min-w-0 flex-1 basis-56 flex-wrap items-center gap-x-4 gap-y-1">
                  <Switch
                    label={t("autoNext")}
                    value={!room.isPaused}
                    onChange={(isOn) => actions.setPaused(!isOn)}
                  />
                  {room.phase === P.REVEAL ? (
                    <span className="text-sm text-fg-muted tabular-nums">
                      {room.nextAt === null
                        ? t("held")
                        : tBoard(left > 0 ? "nextIn" : "finalIn", { seconds: secondsLeft(room.nextAt, now) })}
                    </span>
                  ) : null}
                </span>
              )}
              <Button
                variant="primary"
                size="lg"
                className="w-full sm:w-auto sm:min-w-56"
                icon={<Icon icon={main.icon} size="md" />}
                label={main.label}
                isDisabled={main.isDisabled}
                onClick={main.run}
              />
            </div>
          </section>
          <LiveHostPlayers
            room={room}
            now={now}
            onRemove={(player) => setConfirm({ kind: CONFIRM.REMOVE, player })}
          />
        </div>
      )}

      <Dialog
        isOpen={dialog !== null}
        onOpenChange={(open) => {
          if (!open) setConfirm(null);
        }}
        purpose="required"
      >
        {dialog ? (
          <>
            <DialogHeader title={dialog.title} />
            <div className="space-y-4 p-5">
              <p className="text-sm text-fg-muted">{dialog.body}</p>
              <div className="flex flex-wrap justify-end gap-2">
                <Button variant="secondary" label={dialog.keep} onClick={() => setConfirm(null)} />
                <Button
                  variant="destructive"
                  label={dialog.go}
                  onClick={() => {
                    dialog.run();
                    setConfirm(null);
                  }}
                />
              </div>
            </div>
          </>
        ) : null}
      </Dialog>
    </main>
  );
}
