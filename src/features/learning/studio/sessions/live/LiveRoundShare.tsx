"use client";
import { useTranslations } from "next-intl";
import {
  useReplaceRoundLink,
  useRoundLink,
  useSwitchRoundLink,
} from "@/entities/examLinks/examLinks.queries";
import { ShareLinkDialog } from "@/features/learning/studio/participants/ShareLinkDialog";
import { isOutcomeUnknown, useAttemptKey } from "@/shared/hooks/useAttemptKey";
import { useRoundErrorText } from "./useRoundErrorText";

/** The link of a round on the server: on, off, or a new code in place of the old one. */
export function LiveRoundShare({ roundId, onClose }: { roundId: string; onClose: () => void }) {
  const t = useTranslations("instructor.sessions"),
    errorText = useRoundErrorText();
  const link = useRoundLink(roundId),
    switchLink = useSwitchRoundLink(),
    replaceLink = useReplaceRoundLink(),
    key = useAttemptKey(`${roundId}:link-replacement`, "replace");
  const failure = switchLink.error ?? replaceLink.error;
  return (
    <ShareLinkDialog
      link={link.data ? { code: link.data.code, enabled: Boolean(link.data.enabled) } : null}
      isBusy={link.isPending || switchLink.isPending || replaceLink.isPending}
      failure={failure ? errorText(failure) : link.isError ? t("shareLoadFailed") : undefined}
      onSwitch={(enabled) => {
        replaceLink.reset();
        switchLink.mutate({ roundId, enabled });
      }}
      onReplace={() => {
        switchLink.reset();
        replaceLink.mutate(
          { roundId, key: key.current() },
          {
            onSuccess: () => key.settle(true),
            onError: (cause) => key.settle(!isOutcomeUnknown(cause)),
          },
        );
      }}
      onClose={onClose}
    />
  );
}
