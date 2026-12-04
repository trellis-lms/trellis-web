"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Link } from "@/i18n/navigation";
import { AI_VIEWS, AI_ACTIONS } from "@/entities/adminAi/adminAi.constants";
import { AI_MODELS } from "@/entities/adminAi/adminAi.fixtures";
import type { AiCommand, AiProvider } from "@/entities/adminAi/adminAi.types";
import { CAPABILITIES } from "@/entities/identityAdmin/identityAdmin.constants";
import { ADMIN_PREVIEW_ROUTES } from "@/shared/constants/routes/adminPreview.routes";
import { formatDateTime, formatNumber } from "@/shared/lib/format";
import { AdminPreviewScreen } from "../shared/preview/AdminPreviewScreen";
import { AdminTechnicalDetails } from "../shared/preview/AdminTechnicalDetails";
import { WorkspaceScopeFilter } from "../shared/AdminCollection";
import { useAdminWorkspace } from "../shared/providers/AdminWorkspaceProvider";
import { useAdminPreview } from "../shared/providers/AdminPreviewProvider";
import { useAdminAi } from "../shared/providers/AdminAiProvider";
import { AiActionDialog } from "./AiActionDialog";
import { AiNavigation } from "./AiNavigation";
import { AiStatus } from "./AiStatus";

export function AdminAiProvidersPage({ providerId }: { providerId?: string }) {
  const t = useTranslations("adminAi");
  const tCommon = useTranslations("adminAccess");
  const locale = useLocale();
  const ai = useAdminAi();
  const { can } = useAdminPreview();
  const workspace = useAdminWorkspace();
  const [query, setQuery] = useState("");
  const [action, setAction] = useState<AiCommand | null>(null);
  const provider = ai.model.providers.find((item) => item.id === providerId && workspace.inScope(item.scope));
  const rows = ai.model.providers.filter(
    (item) => workspace.inScope(item.scope) && item.name.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const modelName = (id: string) =>
    AI_MODELS.find((item) => item.id === id)?.name ?? tCommon("workspace.unavailable");
  const edit = (item: AiProvider) =>
    setAction({
      kind: AI_ACTIONS.POLICY,
      providerId: item.id,
      allowedModels: [...item.allowedModels],
      primaryModel: item.primaryModel,
      credentialRef: item.credentialRef,
      expectedRevision: item.revision,
      reason: "",
      confirmed: false,
    });
  return (
    <>
      <AdminPreviewScreen
        title={providerId ? (provider?.name ?? t("views.providers")) : t("views.providers")}
        description={t("providerDescription")}
        capability={CAPABILITIES.AI_READ}
        missing={Boolean(providerId && !provider)}
      >
        <div className="flex flex-col gap-6">
          <AiNavigation active={AI_VIEWS.PROVIDERS} />
          {providerId && provider ? (
            <>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <AiStatus state={provider.state} />
                {can(CAPABILITIES.AI_POLICY_WRITE) ? (
                  <Button variant="primary" label={t("actions.savePolicy")} onClick={() => edit(provider)} />
                ) : null}
              </div>
              <dl className="grid gap-4 rounded-card border border-border bg-surface p-5 sm:grid-cols-2">
                {[
                  [t("fields.primaryModel"), modelName(provider.primaryModel)],
                  [
                    t("fields.allowedModels"),
                    provider.allowedModels.map(modelName).join(tCommon("common.separator")),
                  ],
                  [t("fields.connection"), t("managedConnection")],
                  [
                    t("fields.lastCheck"),
                    provider.checkedAt
                      ? formatDateTime(provider.checkedAt, locale)
                      : tCommon("workspace.unavailable"),
                  ],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt className="text-xs text-fg-muted">{label}</dt>
                    <dd className="mt-2 text-sm">{value}</dd>
                  </div>
                ))}
              </dl>
              <p className="rounded-control bg-info-subtle p-4 text-sm text-fg-brand">{t("policyNote")}</p>
              {can(CAPABILITIES.AI_POLICY_WRITE) ? (
                <div>
                  <Button
                    variant="secondary"
                    label={t("actions.testProvider")}
                    onClick={() =>
                      setAction({
                        kind: AI_ACTIONS.TEST,
                        providerId: provider.id,
                        reason: "",
                        confirmed: false,
                      })
                    }
                  />
                </div>
              ) : null}
              {provider.history.length ? (
                <details className="rounded-control border border-border bg-surface p-5">
                  <summary className="cursor-pointer text-sm font-medium">{t("policyHistory")}</summary>
                  <ol className="mt-4 divide-y divide-border">
                    {[...provider.history].reverse().map((entry) => (
                      <li key={entry.revision} className="flex flex-col gap-2 py-3 text-sm">
                        <p>
                          {t("fields.policyVersion")}: {formatNumber(entry.revision, locale)}
                        </p>
                        <p>{entry.allowedModels.map(modelName).join(tCommon("common.separator"))}</p>
                        <p>{t("preferredModel", { model: modelName(entry.primaryModel) })}</p>
                        <p className="text-fg-muted">{entry.reason}</p>
                        <p className="text-xs text-fg-subtle">{formatDateTime(entry.at, locale)}</p>
                      </li>
                    ))}
                  </ol>
                </details>
              ) : null}
              <AdminTechnicalDetails>
                <p>{provider.id}</p>
                <p>{provider.credentialRef}</p>
                <p>
                  {t("fields.policyVersion")}: {formatNumber(provider.revision, locale)}
                </p>
              </AdminTechnicalDetails>
            </>
          ) : !providerId ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2">
                <TextInput label={t("fields.search")} value={query} onChange={setQuery} />
                <WorkspaceScopeFilter />
              </div>
              <p className="text-sm leading-relaxed text-fg-muted">{t("providerScopeNote")}</p>
              {rows.length ? (
                <ul className="divide-y divide-border rounded-card border border-border bg-surface">
                  {rows.map((item) => (
                    <li key={item.id} className="flex flex-col gap-3 p-5">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <Link
                          className="text-base font-semibold text-fg-brand"
                          href={ADMIN_PREVIEW_ROUTES.aiProvider(item.id)}
                        >
                          {item.name}
                        </Link>
                        <AiStatus state={item.state} />
                      </div>
                      <p className="text-sm text-fg-muted">
                        {t("preferredModel", { model: modelName(item.primaryModel) })}
                      </p>
                      <p className="text-sm">{t(`providerImpact.${item.state}`)}</p>
                      <div className="flex flex-wrap items-center gap-3">
                        <Link
                          href={ADMIN_PREVIEW_ROUTES.aiProvider(item.id)}
                          className="text-sm font-medium text-fg-brand"
                        >
                          {t("viewPolicy")}
                        </Link>
                        {can(CAPABILITIES.AI_POLICY_WRITE) ? (
                          <Button
                            size="sm"
                            variant="secondary"
                            label={t("actions.savePolicy")}
                            onClick={() => edit(item)}
                          />
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <EmptyState title={tCommon("states.empty")} description={tCommon("users.clearHint")} />
              )}
            </>
          ) : null}
        </div>
      </AdminPreviewScreen>
      {action ? <AiActionDialog initial={action} onClose={() => setAction(null)} /> : null}
    </>
  );
}
