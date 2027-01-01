"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Selector } from "@astryxdesign/core/Selector";
import type { PublicVideo } from "@/entities/learning/videoStudy/publicVideos/publicVideos.api";
import {
  PUBLIC_VIDEO_KINDS,
  PUBLIC_VIDEO_TOPICS,
} from "@/entities/learning/videoStudy/publicVideos/publicVideos.constants";
import { useChooseVideoGroups } from "@/entities/learning/videoStudy/publicVideos/publicVideos.queries";
import { usePublicVideoLabels } from "@/features/learning/shared/publicVideos/usePublicVideoLabels";
import { useMutationFeedback } from "@/shared/hooks/useMutationFeedback";

const NO_KIND = "none";

/** An admin picks the topic and kind; sorting no longer changes what is picked. */
export function GroupsDialog({ video, onClose }: { video: PublicVideo; onClose: () => void }) {
  const t = useTranslations("publicVideos.admin.groups"),
    labels = usePublicVideoLabels();
  const [topic, setTopic] = useState<string>(video.topic ?? PUBLIC_VIDEO_TOPICS.OTHER);
  const [kind, setKind] = useState<string>(video.kind ?? NO_KIND);
  const save = useChooseVideoGroups();
  const feedback = useMutationFeedback({ success: t("saved") });
  const close = (isOpen: boolean) => {
    if (!isOpen) onClose();
  };

  function submit() {
    save.mutate(
      {
        videoId: video.videoId,
        body: {
          topic: Object.values(PUBLIC_VIDEO_TOPICS).find((value) => value === topic),
          kind: Object.values(PUBLIC_VIDEO_KINDS).find((value) => value === kind),
        },
      },
      {
        onSuccess: () => {
          feedback.onSuccess(undefined);
          onClose();
        },
        onError: feedback.onError,
      },
    );
  }

  return (
    <Dialog isOpen purpose="form" onOpenChange={close}>
      <DialogHeader title={t("title")} onOpenChange={close} />
      <form
        className="flex min-w-0 flex-col gap-4 p-4"
        onSubmit={(event) => {
          event.preventDefault();
          submit();
        }}
      >
        <p className="text-sm font-semibold break-words">{video.title}</p>
        <p className="text-sm text-fg-muted">{t("note")}</p>
        <Selector
          label={t("topic")}
          value={topic}
          onChange={setTopic}
          options={Object.values(PUBLIC_VIDEO_TOPICS).map((value) => ({ value, label: labels.topic(value) }))}
        />
        <Selector
          label={t("kind")}
          value={kind}
          onChange={setKind}
          options={[
            ...(video.kind ? [] : [{ value: NO_KIND, label: t("noKind") }]),
            ...Object.values(PUBLIC_VIDEO_KINDS).map((value) => ({ value, label: labels.kind(value) })),
          ]}
        />
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="ghost" label={t("cancel")} onClick={onClose} />
          <Button type="submit" variant="primary" label={t("save")} isLoading={save.isPending} />
        </div>
      </form>
    </Dialog>
  );
}
