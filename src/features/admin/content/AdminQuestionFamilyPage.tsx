"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { CheckboxInput } from "@astryxdesign/core/CheckboxInput";
import { Link } from "@/i18n/navigation";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import {
  CONTENT_COMPARE_LIMIT,
  CONTENT_COMPARE_MIN,
  CONTENT_VIEWS,
} from "@/entities/adminContent/adminContent.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminContent } from "../shared/providers/AdminContentProvider";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { ContentNavigation } from "./ContentNavigation";
import { ContentStatus } from "./ContentStatus";
import { QuestionEvidence } from "./QuestionEvidence";
export function AdminQuestionFamilyPage({ familyId }: { familyId: string }) {
  const t = useTranslations("adminContent");
  const content = useAdminContent();
  const { can } = useAdminPreview();
  const workspace = useAdminWorkspace();
  const [selected, setSelected] = useState<string[]>([]);
  const [comparing, setComparing] = useState(false);
  const family = content.model.families.find(
    (item) => can(CAPABILITIES.QUESTIONS_READ) && item.id === familyId && workspace.inScope(item.scope),
  );
  const rows = content.model.questions.filter(
    (item) => item.familyId === familyId && workspace.inScope(item.scope),
  );
  const master = rows.find((item) => item.id === family?.masterId);
  const compared = rows.filter((item) => selected.includes(item.id));
  return (
    <AdminPreviewScreen
      title={family?.title ?? t("familyAndComparison")}
      description={t("familyDescription")}
      capability={CAPABILITIES.QUESTIONS_READ}
      missing={!family}
    >
      {family ? (
        <div className="flex flex-col gap-5">
          <ContentNavigation active={CONTENT_VIEWS.QUESTIONS} />
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">{t("familyTree")}</h2>
            {master ? (
              <div className="mt-4">
                <p className="text-xs font-medium text-fg-muted">{t("masterRevision")}</p>
                <Link
                  href={ADMIN_PREVIEW_ROUTES.question(master.id)}
                  className="mt-2 inline-block text-sm font-medium text-fg-brand"
                >
                  {master.title}
                </Link>
                <ul className="mt-3 flex flex-col gap-3 border-l border-border pl-5">
                  {rows
                    .filter((item) => item.id !== master.id)
                    .map((item) => (
                      <li key={item.id} className="flex flex-wrap items-center justify-between gap-2">
                        <Link href={ADMIN_PREVIEW_ROUTES.question(item.id)} className="text-sm text-fg-brand">
                          {item.title}
                        </Link>
                        <ContentStatus state={item.state} />
                      </li>
                    ))}
                </ul>
              </div>
            ) : null}
          </section>
          <section className="rounded-card border border-border bg-surface p-5">
            <h2 className="text-base font-semibold">{t("compareVariants")}</h2>
            <p className="mt-2 text-sm text-fg-muted">{t("compareHint")}</p>
            <div className="my-4 flex flex-col gap-3">
              {rows.map((item) => (
                <CheckboxInput
                  key={item.id}
                  label={item.title}
                  value={selected.includes(item.id)}
                  isDisabled={!selected.includes(item.id) && compared.length >= CONTENT_COMPARE_LIMIT}
                  onChange={(value) =>
                    setSelected((current) =>
                      value ? [...current, item.id] : current.filter((id) => id !== item.id),
                    )
                  }
                />
              ))}
            </div>
            <Button
              variant="primary"
              label={t("compareSelected")}
              isDisabled={compared.length < CONTENT_COMPARE_MIN}
              onClick={() => setComparing(true)}
            />
          </section>
          {comparing && compared.length >= CONTENT_COMPARE_MIN ? (
            <div className="grid items-start gap-4 xl:grid-cols-3">
              {compared.map((item) => (
                <section key={item.id} className="min-w-0 rounded-card border border-border bg-surface p-4">
                  <h2 className="mb-4 text-sm font-semibold">
                    <Link href={ADMIN_PREVIEW_ROUTES.question(item.id)} className="text-fg-brand">
                      {item.title}
                    </Link>
                  </h2>
                  <QuestionEvidence question={item} />
                </section>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </AdminPreviewScreen>
  );
}
