"use client";
import { useTranslations } from "next-intl";
import { Icon } from "@astryxdesign/core/Icon";
import { Button } from "@astryxdesign/core/Button";
import { Bookmark, Check } from "@/ui/icons/lucide";
import { PRACTICE_CANDIDATES } from "@/entities/learning/library/practiceLibrary.fixtures";
import { LIBRARY_ACTIONS } from "@/entities/learning/library/practiceLibrary.constants";
import { LEARNER_IDENTITIES } from "@/entities/learning/preview/learnerPreview.constants";
import { LEARNER_PREVIEW_ROUTES as R } from "@/shared/constants/routes/learnerPreview.routes";
import { useLearnerPreview } from "../shared/LearnerPreviewContext";
import { useLibraryAction } from "./useLibraryAction";
export function LessonSaveItems({ sourceIds }: { sourceIds: readonly string[] }) {
  const t = useTranslations("learnerLibrary"),
    preview = useLearnerPreview(),
    action = useLibraryAction();
  const candidates = PRACTICE_CANDIDATES.filter(
    (item) => Boolean(item.sourceId) && sourceIds.includes(item.sourceId ?? ""),
  );
  if (!candidates.length) return null;
  return (
    <section className="mt-6 border-t border-border pt-4">
      <h3 className="text-sm font-semibold">{t("saveFromLesson")}</h3>
      <ul className="mt-3 divide-y divide-border">
        {candidates.map((item) => {
          const saved = preview.model.library.find(
            (entry) =>
              entry.ownerId === LEARNER_IDENTITIES[preview.persona].id && entry.identity === item.identity,
          );
          return (
            <li key={item.identity} className="flex flex-wrap items-center justify-between gap-3 py-3">
              <p className="min-w-0 text-sm font-medium break-words">{item.term}</p>
              <Button
                size="sm"
                variant="secondary"
                icon={<Icon icon={saved ? Check : Bookmark} size="sm" />}
                label={t(saved ? "saved" : "save")}
                href={saved ? R.libraryItem(saved.id) : undefined}
                isLoading={!saved && action.pending}
                onClick={
                  saved
                    ? undefined
                    : () => {
                        void action.run({ kind: LIBRARY_ACTIONS.SAVE, identity: item.identity });
                      }
                }
              />
            </li>
          );
        })}
      </ul>
      {action.error ? (
        <p role="alert" className="text-sm text-danger">
          {t(`errors.${action.error}`)}
        </p>
      ) : null}
    </section>
  );
}
