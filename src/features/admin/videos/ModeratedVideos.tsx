"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import type { PublicVideo, VideoSorting } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_TOPICS,
  VIDEO_SORT_RUNNING_CODE,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import {
  useChooseVideoGroups,
  useSortVideoAgain,
  useVideoSorting,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { PublicVideoFacts } from "@/features/learning/shared/publicVideos/PublicVideoFacts";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";
import { GroupsDialog } from "./GroupsDialog";
import { isOpenGuess, SortingStatus } from "./SortingStatus";
import type { VisibilityTarget } from "./VisibilityDialog";

export const ROWS = "divide-y divide-border overflow-hidden rounded-card border border-border bg-surface";
export const ROW = "flex min-w-0 flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between";

type Props = { videos: PublicVideo[]; onChoose: (target: VisibilityTarget) => void };

/** Public videos with how each was sorted and what a moderator can do about it. */
export function ModeratedVideos({ videos, onChoose }: Props) {
  const [editing, setEditing] = useState<PublicVideo | null>(null);
  const sorting = useVideoSorting(videos.map((video) => video.videoId));
  const byVideo = new Map(sorting.data?.items.map((item) => [item.videoId, item]));
  return (
    <>
      <ul className={ROWS}>
        {videos.map((video) => (
          <Row
            key={video.videoId}
            video={video}
            sorting={byVideo.get(video.videoId)}
            onEdit={setEditing}
            onChoose={onChoose}
          />
        ))}
      </ul>
      {editing ? <GroupsDialog video={editing} onClose={() => setEditing(null)} /> : null}
    </>
  );
}

function Row({
  video,
  sorting,
  onEdit,
  onChoose,
}: {
  video: PublicVideo;
  sorting: VideoSorting | undefined;
  onEdit: (video: PublicVideo) => void;
  onChoose: Props["onChoose"];
}) {
  const t = useTranslations("publicVideos.admin");
  const choose = useChooseVideoGroups(),
    again = useSortVideoAgain();
  const confirmed = useMutationFeedback({ success: t("groups.saved") });
  const requested = useMutationFeedback({
    success: t("sorting.requested"),
    error: { codeMessages: { [VIDEO_SORT_RUNNING_CODE]: "publicVideos.admin.sorting.refused" } },
  });
  return (
    <li className={ROW}>
      <span className="flex min-w-0 flex-col gap-2">
        <PublicVideoFacts video={video} />
        {sorting ? <SortingStatus sorting={sorting} /> : null}
      </span>
      <span className="flex shrink-0 flex-wrap gap-2 self-start sm:max-w-72 sm:justify-end sm:self-center">
        {sorting && !sorting.isSorting && isOpenGuess(sorting) ? (
          <Button
            size="sm"
            variant="primary"
            label={t("sorting.confirm")}
            isLoading={choose.isPending}
            onClick={() =>
              choose.mutate(
                // "No topic" is a choice too: leaving it out would keep the video waiting for review.
                {
                  videoId: video.videoId,
                  body: { topic: video.topic ?? PUBLIC_VIDEO_TOPICS.OTHER, kind: video.kind },
                },
                { onSuccess: () => confirmed.onSuccess(undefined), onError: confirmed.onError },
              )
            }
          />
        ) : null}
        <Button size="sm" variant="secondary" label={t("sorting.edit")} onClick={() => onEdit(video)} />
        <Button
          size="sm"
          variant="secondary"
          label={t("sorting.again")}
          isDisabled={!sorting || sorting.isSorting}
          isLoading={again.isPending}
          onClick={() =>
            again.mutate(video.videoId, {
              onSuccess: () => requested.onSuccess(undefined),
              onError: requested.onError,
            })
          }
        />
        <Button
          size="sm"
          variant="secondary"
          label={t("hide")}
          onClick={() => onChoose({ videoId: video.videoId, title: video.title, hidden: true })}
        />
      </span>
    </li>
  );
}
