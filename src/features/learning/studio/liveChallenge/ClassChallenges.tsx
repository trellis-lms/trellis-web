"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Button } from "@astryxdesign/core/Button";
import { Icon } from "@astryxdesign/core/Icon";
import { LIVE_PHASES as P } from "@/entities/liveChallenge/liveChallenge.constants";
import type { LiveRoomListItem } from "@/entities/liveChallenge/liveChallenge.types";
import { PagedList } from "@/features/learning/shared/lists/PagedList";
import { LIST_PAGE_SIZES } from "@/features/learning/shared/lists/lists.constants";
import type { Locale } from "@/i18n/routing";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { formatDateTime } from "@/shared/lib/format";
import { Gamepad2 } from "@/ui/icons/lucide";
import type { ChallengeExam, CreateChallenge } from "./CreateChallengeDialog";

// Most visits to a class only read, so the form loads when it is opened.
const CreateChallengeDialog = dynamic(() =>
  import("./CreateChallengeDialog").then((module) => module.CreateChallengeDialog),
);

type Props = {
  rooms: readonly LiveRoomListItem[];
  /** An archived class keeps its results but opens no room. */
  isReadOnly: boolean;
  exams: readonly ChallengeExam[];
  onCreate: (input: CreateChallenge) => void;
};

/** The live challenges of one class for its teacher: the unfinished one, then the results. */
export function ClassChallenges({ rooms, isReadOnly, exams, onCreate }: Props) {
  const t = useTranslations("liveChallenge"),
    locale = useLocale() as Locale;
  const [isCreating, setCreating] = useState(false);
  const isOver = (room: LiveRoomListItem) => room.phase === P.FINISHED || room.phase === P.CANCELLED;
  // One unfinished room a class: the teacher goes back to it instead of opening another.
  const current = rooms.find((room) => !isOver(room));
  return (
    <section className="min-w-0 space-y-3" aria-labelledby="class-challenges">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="class-challenges" className="text-lg font-semibold">
          {t("classTitle")}
        </h2>
        {isReadOnly || current ? null : (
          <Button
            variant="secondary"
            size="sm"
            icon={<Icon icon={Gamepad2} size="sm" />}
            label={t("open")}
            onClick={() => setCreating(true)}
          />
        )}
      </div>
      {rooms.length ? (
        <PagedList items={rooms} pageSize={LIST_PAGE_SIZES.ROWS}>
          {(page) => (
            <ul className="divide-y divide-border overflow-hidden rounded-card border border-border bg-surface">
              {page.map((room) => (
                <li
                  key={room.id}
                  className="flex min-w-0 flex-wrap items-center justify-between gap-3 px-4 py-3"
                >
                  <span className="min-w-0">
                    <span className="block font-medium break-words">{room.examTitle}</span>
                    <span className="block text-xs text-fg-muted">
                      {t("rowMeta", {
                        date: formatDateTime(room.createdAt, locale),
                        count: room.playerCount,
                      })}
                    </span>
                  </span>
                  <span className="flex items-center gap-3">
                    {room.phase === P.CANCELLED ? (
                      <Badge variant="neutral" label={t("cancelled")} />
                    ) : (
                      <>
                        {isOver(room) ? null : (
                          <Badge
                            variant="success"
                            label={t(room.phase === P.LOBBY ? "roomOpen" : "playing")}
                          />
                        )}
                        <Button
                          size="sm"
                          variant={isOver(room) ? "ghost" : "primary"}
                          label={t(isOver(room) ? "seeResults" : "backToRoom")}
                          href={STUDIO_ROUTES.studioLiveChallenge(room.id)}
                        />
                      </>
                    )}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </PagedList>
      ) : (
        <p className="rounded-card border border-dashed border-border p-5 text-sm text-fg-muted">
          {t("emptyTeacher")}
        </p>
      )}
      {isCreating ? (
        <CreateChallengeDialog exams={exams} onCreate={onCreate} onClose={() => setCreating(false)} />
      ) : null}
    </section>
  );
}
