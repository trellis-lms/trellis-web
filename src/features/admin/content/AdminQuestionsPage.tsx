"use client";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { proportional, type TableColumn } from "@astryxdesign/core/Table";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES, FILTER_ALL } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  CONTENT_ACTIONS,
  CONTENT_VIEWS,
  QUESTION_STATES,
} from "@/entities/adminContent/adminContent.constants";
import type { ContentCommand, ContentQuestion } from "@/entities/adminContent/adminContent.types";
import { questionQualityFlags } from "@/entities/adminContent/adminContent.preview";
import { formatNumber } from "@/shared/lib/format";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { AdminCollection } from "../shared/AdminCollection";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { ContentActionDialog } from "./ContentActionDialog";
import { ContentNavigation } from "./ContentNavigation";
import { ContentStatus } from "./ContentStatus";
import { QuestionEvidence } from "./QuestionEvidence";

export function AdminQuestionsPage({ questionId }: { questionId?: string }) {
  const t = useTranslations("adminContent");
  const tCommon = useTranslations("adminAccess");
  const locale = useLocale();
  const content = useAdminContent();
  const workspace = useAdminWorkspace();
  const { can } = useAdminPreview();
  const [state, setState] = useState<string>(FILTER_ALL);
  const [selected, setSelected] = useState<string[]>([]);
  const [action, setAction] = useState<ContentCommand | null>(null);
  const scopedQuestions = content.model.questions.filter((item) => workspace.inScope(item.scope));
  const rows = scopedQuestions.filter((item) => state === FILTER_ALL || state === item.state);
  const pendingQuestions = scopedQuestions.filter((item) => item.state === QUESTION_STATES.DRAFT);
  const attentionQuestions = pendingQuestions.filter(
    (item) =>
      !content.canUseSource(item.datasetId, item.datasetVersion, item.scope) ||
      questionQualityFlags(content.model, item).length > 0,
  );
  const question = content.model.questions.find(
    (item) => can(CAPABILITIES.QUESTIONS_READ) && item.id === questionId && workspace.inScope(item.scope),
  );
  const selectedQuestions = rows.filter(
    (item) =>
      selected.includes(item.id) && item.state === QUESTION_STATES.DRAFT && !item.usageReferences.length,
  );
  function review(
    kind: typeof CONTENT_ACTIONS.APPROVE | typeof CONTENT_ACTIONS.REJECT,
    items: ContentQuestion[],
  ) {
    setAction({
      kind,
      questionIds: items.map((item) => item.id),
      expectedRevisions: Object.fromEntries(items.map((item) => [item.id, item.revision])),
      verifiedIds: [],
      reason: "",
      confirmed: false,
    });
  }
  function renderGuidance(row: ContentQuestion) {
    const allowed = content.canUseSource(row.datasetId, row.datasetVersion, row.scope);
    const flags = questionQualityFlags(content.model, row);
    return (
      <div className="flex flex-col gap-2 text-sm">
        {!allowed ? (
          <p className="text-warning">{t("blockedRights")}</p>
        ) : row.state === QUESTION_STATES.APPROVED ? (
          <p className="text-fg-muted">{t("approvedNote")}</p>
        ) : row.state === QUESTION_STATES.REJECTED ? (
          <p className="text-fg-muted">{t("rejectedNote")}</p>
        ) : flags.length ? (
          <ul className="flex flex-col gap-1 text-danger">
            {flags.map((flag) => (
              <li key={flag}>{t(`flags.${flag}`)}</li>
            ))}
          </ul>
        ) : (
          <p className="text-fg-muted">{t("checksPassed")}</p>
        )}
        {row.state === QUESTION_STATES.DRAFT && allowed && flags.length ? (
          <p className="text-xs text-fg-muted">{t("fixQuestion")}</p>
        ) : null}
      </div>
    );
  }
  function renderNextStep(row: ContentQuestion) {
    return (
      <div className="flex flex-col gap-2 text-sm">
        <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.question(row.id)}>
          {t(
            row.state === QUESTION_STATES.DRAFT && can(CAPABILITIES.QUESTIONS_REVIEW)
              ? "reviewQuestion"
              : "viewQuestion",
          )}
        </Link>
        {!content.canUseSource(row.datasetId, row.datasetVersion, row.scope) &&
        can(CAPABILITIES.DATASETS_READ) ? (
          <Link className="text-fg-brand" href={ADMIN_PREVIEW_ROUTES.dataset(row.datasetId)}>
            {t("sourceNextStep")}
          </Link>
        ) : null}
      </div>
    );
  }
  const columns: TableColumn<ContentQuestion>[] = [
    {
      key: "title",
      header: t("question"),
      width: proportional(4),
      renderCell: (row) => (
        <div className="flex flex-col gap-2">
          <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.question(row.id)}>
            {row.title}
          </Link>
          {can(CAPABILITIES.QUESTIONS_REVIEW) &&
          row.state === QUESTION_STATES.DRAFT &&
          !row.usageReferences.length ? (
            <CheckboxInput
              label={t("selectQuestion")}
              value={selectedQuestions.some((item) => item.id === row.id)}
              onChange={(value) =>
                setSelected((current) =>
                  value ? [...new Set([...current, row.id])] : current.filter((id) => id !== row.id),
                )
              }
            />
          ) : null}
        </div>
      ),
    },
    {
      key: "state",
      header: tCommon("fields.state"),
      width: proportional(2),
      renderCell: (row) => <ContentStatus state={row.state} />,
    },
    {
      key: "flags",
      header: t("checks"),
      width: proportional(3),
      renderCell: renderGuidance,
    },
    {
      key: "nextStep",
      header: t("nextStep"),
      width: proportional(2),
      renderCell: renderNextStep,
    },
  ];
  const actions = can(CAPABILITIES.QUESTIONS_REVIEW) ? (
    <div className="flex flex-wrap gap-2">
      <Button
        variant="primary"
        label={t("actions.approveQuestions")}
        isDisabled={!selectedQuestions.length}
        onClick={() => review(CONTENT_ACTIONS.APPROVE, selectedQuestions)}
      />
      <Button
        variant="destructive"
        label={t("actions.rejectQuestions")}
        isDisabled={!selectedQuestions.length}
        onClick={() => review(CONTENT_ACTIONS.REJECT, selectedQuestions)}
      />
    </div>
  ) : null;
  return (
    <>
      {questionId ? (
        <AdminPreviewScreen
          title={question?.title ?? t("views.questions")}
          description={t("questionDescription")}
          capability={CAPABILITIES.QUESTIONS_READ}
          missing={!question}
        >
          {question ? (
            <div className="flex flex-col gap-5">
              <ContentNavigation active={CONTENT_VIEWS.QUESTIONS} />
              <div className="rounded-card border border-border bg-surface p-5">
                <QuestionEvidence question={question} />
              </div>
              <Link
                href={ADMIN_PREVIEW_ROUTES.questionFamily(question.familyId)}
                className="text-sm font-medium text-fg-brand"
              >
                {t("familyAndComparison")}
              </Link>
              {can(CAPABILITIES.QUESTIONS_REVIEW) &&
              question.state === QUESTION_STATES.DRAFT &&
              !question.usageReferences.length ? (
                <div className="flex flex-wrap gap-3">
                  <Button
                    variant="primary"
                    label={t("actions.approveQuestions")}
                    onClick={() => review(CONTENT_ACTIONS.APPROVE, [question])}
                  />
                  <Button
                    variant="destructive"
                    label={t("actions.rejectQuestions")}
                    onClick={() => review(CONTENT_ACTIONS.REJECT, [question])}
                  />
                </div>
              ) : null}
            </div>
          ) : null}
        </AdminPreviewScreen>
      ) : (
        <AdminCollection
          title={t("views.questions")}
          description={t("questionDescription")}
          capability={CAPABILITIES.QUESTIONS_READ}
          rows={rows}
          columns={columns}
          renderMobileRow={(row) => (
            <div className="flex min-w-0 flex-col gap-3">
              <Link className="font-medium text-fg-brand" href={ADMIN_PREVIEW_ROUTES.question(row.id)}>
                {row.title}
              </Link>
              <ContentStatus state={row.state} />
              {renderGuidance(row)}
              {can(CAPABILITIES.QUESTIONS_REVIEW) &&
              row.state === QUESTION_STATES.DRAFT &&
              !row.usageReferences.length ? (
                <CheckboxInput
                  label={t("selectQuestion")}
                  value={selectedQuestions.some((item) => item.id === row.id)}
                  onChange={(value) =>
                    setSelected((current) =>
                      value ? [...new Set([...current, row.id])] : current.filter((id) => id !== row.id),
                    )
                  }
                />
              ) : null}
              {renderNextStep(row)}
            </div>
          )}
          searchText={(row) => `${row.title} ${row.objective}`}
          actions={actions}
          filters={
            <Selector
              label={tCommon("fields.state")}
              value={state}
              onChange={setState}
              options={[
                { value: FILTER_ALL, label: tCommon("workspace.all") },
                ...Object.values(QUESTION_STATES).map((value) => ({ value, label: t(`states.${value}`) })),
              ]}
            />
          }
        >
          <ContentNavigation active={CONTENT_VIEWS.QUESTIONS} />
          <section
            aria-label={t("reviewSummary")}
            className="grid grid-cols-3 gap-3 rounded-card border border-border bg-surface p-4"
          >
            {[
              { label: t("summary.pending"), count: pendingQuestions.length },
              { label: t("summary.attention"), count: attentionQuestions.length },
              {
                label: t("summary.approved"),
                count: scopedQuestions.filter((item) => item.state === QUESTION_STATES.APPROVED).length,
              },
            ].map(({ label, count }) => (
              <div key={label}>
                <p className="text-2xl font-semibold">{formatNumber(count, locale)}</p>
                <p className="mt-1 text-sm text-fg-muted">{label}</p>
              </div>
            ))}
          </section>
          {can(CAPABILITIES.QUESTIONS_REVIEW) ? (
            <p className="text-xs text-fg-muted">
              {t("selectedQuestions", { count: selectedQuestions.length })}
            </p>
          ) : null}
          <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t("draftsNote")}</p>
        </AdminCollection>
      )}
      {action ? <ContentActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
