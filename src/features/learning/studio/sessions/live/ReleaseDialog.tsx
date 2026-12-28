"use client";
import { effectiveRelease, isRoundClosed } from "@/entities/examRounds/examRounds.release";
import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Dialog, DialogHeader } from "@astryxdesign/core/Dialog";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { RELEASE_CHANNELS, RELEASE_RULES } from "@/entities/examRounds/examRounds.constants";
import { useReleaseResults, useRound } from "@/entities/examRounds/examRounds.queries";
import type { ReleaseChannel, ReleaseChoice, ReleaseRule } from "@/entities/examRounds/examRounds.types";
import { seatKeyOf } from "@/entities/examRounds/examRounds.utils";
import { useAppToast } from "@/shared/hooks/useAppToast";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { useRoundErrorText } from "./useRoundErrorText";

/** `email` tells guests with one name apart. */
export type ReleasablePaper = ReleaseChoice & { name: string; email?: string | undefined };

const DIALOG_WIDTH = 520;

/**
 * Picks whose results go out and reminds the teacher what the round's settings let students see.
 * One paper is named in a sentence; `list` makes it a list to pick from, a page at a time.
 */
export function ReleaseDialog({
  roundId,
  papers,
  list,
  onClose,
  onReleased,
}: {
  roundId: string;
  papers: readonly ReleasablePaper[];
  /** What stands in for the papers while they load or fail, and the pager under them. */
  list?: { placeholder: ReactNode; pager: ReactNode; hasMore: boolean };
  onClose: () => void;
  onReleased?: () => void;
}) {
  const t = useTranslations("examRounds"),
    errorText = useRoundErrorText(),
    toast = useAppToast();
  const round = useRound(roundId),
    release = useReleaseResults();
  const [skipped, setSkipped] = useState<readonly string[]>([]);
  const chosen = papers.filter((paper) => !skipped.includes(seatKeyOf(paper)));
  const rules = round.data?.settings.release;
  const effective = (rule: ReleaseRule, channel: ReleaseChannel) =>
    round.data
      ? effectiveRelease(rule, channel, {
          mode: round.data.settings.mode,
          isClosed: isRoundClosed(round.data.state),
        })
      : rule;
  const opensNothing =
    rules &&
    RELEASE_CHANNELS.every((channel) => (rules[channel] ?? RELEASE_RULES.NEVER) === RELEASE_RULES.NEVER);

  function run() {
    release.mutate(
      {
        id: roundId,
        papers: chosen.map(({ studentId, guestId, attemptId, gradeNumber }) => ({
          studentId,
          guestId,
          attemptId,
          gradeNumber,
        })),
      },
      {
        onSuccess: () => {
          toast({ body: t("results.released", { count: chosen.length }) });
          onReleased?.();
          onClose();
        },
      },
    );
  }

  return (
    <Dialog
      isOpen
      purpose="form"
      width={DIALOG_WIDTH}
      onOpenChange={(open) => (open ? undefined : onClose())}
    >
      <DialogHeader title={t("results.title")} />
      <form
        className="flex min-w-0 flex-col gap-4 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (chosen.length) run();
        }}
      >
        {list ? (
          <fieldset className="min-w-0">
            <legend className="mb-2 text-sm font-medium">{t("results.who")}</legend>
            {list.placeholder ?? (
              <ul className="max-h-60 space-y-2 overflow-y-auto rounded-control border border-border p-3">
                {papers.map((paper) => {
                  const key = seatKeyOf(paper);
                  return (
                    <li key={key}>
                      <CheckboxInput
                        label={paper.name}
                        description={paper.email}
                        value={!skipped.includes(key)}
                        onChange={(isChosen) =>
                          setSkipped((keys) =>
                            isChosen ? keys.filter((other) => other !== key) : [...keys, key],
                          )
                        }
                      />
                    </li>
                  );
                })}
              </ul>
            )}
            {list.hasMore ? (
              <div className="mt-2 flex flex-col gap-2">
                <p className="text-xs text-fg-muted">{t("results.pageNote")}</p>
                {list.pager}
              </div>
            ) : null}
          </fieldset>
        ) : (
          <p className="text-sm">{t("results.oneStudent", { name: papers[0]?.name ?? "" })}</p>
        )}
        {rules ? (
          <section className="rounded-control bg-canvas p-3">
            <h3 className="text-xs font-semibold text-fg-muted">{t("results.sees")}</h3>
            <dl className="mt-2 grid gap-x-4 gap-y-1 text-sm sm:grid-cols-2">
              {RELEASE_CHANNELS.map((channel) => (
                <div key={channel} className="flex min-w-0 flex-wrap gap-x-2">
                  <dt className="text-fg-muted">{t(`channels.${channel}`)}</dt>
                  <dd className="font-medium">
                    {t(`release.${effective(rules[channel] ?? RELEASE_RULES.NEVER, channel)}`)}
                  </dd>
                </div>
              ))}
            </dl>
          </section>
        ) : round.isPending ? (
          <Skeleton height={80} />
        ) : null}
        {opensNothing ? (
          <div role="alert" className="flex flex-col items-start gap-2 rounded-control bg-warning-subtle p-3">
            <p className="text-sm">{t("results.opensNothing")}</p>
            <Button
              size="sm"
              variant="secondary"
              label={t("results.toSettings")}
              href={STUDIO_ROUTES.studioSession(roundId, "settings")}
            />
          </div>
        ) : null}
        {release.error ? (
          <p role="alert" className="text-sm text-danger">
            {errorText(release.error)}
          </p>
        ) : null}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" label={t("common.cancel")} onClick={onClose} />
          <Button
            type="submit"
            variant="primary"
            label={t("results.confirm", { count: chosen.length })}
            isLoading={release.isPending}
            isDisabled={!chosen.length || Boolean(opensNothing)}
          />
        </div>
      </form>
    </Dialog>
  );
}
