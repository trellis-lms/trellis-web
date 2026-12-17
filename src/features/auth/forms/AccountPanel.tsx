"use client";

import { CONTAINER_WIDTHS } from "@/ui/layout/Container";
import { useTranslations } from "next-intl";
import { Avatar } from "@astryxdesign/core/Avatar";
import { Icon } from "@astryxdesign/core/Icon";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useMe } from "@/entities/auth/auth.queries";
import { ACCOUNT_AVATAR_SIZE, ACCOUNT_PREVIEW_ROLES } from "@/entities/auth/account.constants";
import { accountPreviewProfile } from "@/entities/auth/account.fixtures";
import { AccountAccess } from "./AccountAccess";
import { AccountDetails } from "./AccountDetails";
import { LEARNING_ROUTES } from "@/shared/constants/routes/learning.routes";
import { Link } from "@/i18n/navigation";
import { ArrowLeft, CircleCheck } from "@/ui/icons/lucide";
import { PageShell } from "@/ui/layout/PageShell";

/** Account data stays owned by useMe; the checklist displays access without changing grants. */
export function AccountPanel({ isPreview = false }: { isPreview?: boolean }) {
  const t = useTranslations("account");
  const { data: me } = useMe();
  if (!me) return <Skeleton className="mx-auto my-8 h-80 w-full max-w-6xl rounded-card" />;
  const profile = isPreview ? accountPreviewProfile(me.id) : undefined;
  const fullAdmin = profile?.role === ACCOUNT_PREVIEW_ROLES.ADMIN;

  return (
    <PageShell title={t("title")} description={t("description")} width={CONTAINER_WIDTHS.NARROW}>
      <div className="flex flex-col gap-6">
        {profile ? (
          <p className="rounded-control border border-border bg-warning-subtle px-4 py-3 text-xs leading-relaxed">
            {t("previewNote")}
          </p>
        ) : null}
        <section
          aria-label={t("profile.title")}
          className="grid overflow-hidden rounded-card border border-border bg-info-subtle md:grid-cols-2"
        >
          <div className="flex min-w-0 items-center gap-4 p-5 md:p-6">
            <div className="shrink-0 rounded-full border border-brand/20 bg-surface p-2">
              <Avatar
                name={me.displayName || t("profile.fallbackName")}
                size={ACCOUNT_AVATAR_SIZE}
                tooltip={false}
              />
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-fg-brand">{t("profile.eyebrow")}</p>
              <h2 className="mt-2 text-xl font-semibold break-words">
                {me.displayName || t("profile.fallbackName")}
              </h2>
              <p className="mt-2 text-sm text-fg-muted">
                {profile ? t(`roles.${profile.role}`) : t("profile.signedIn")}
              </p>
            </div>
          </div>
          <div className="min-w-0 rounded-t-card bg-surface p-5 text-fg md:m-2 md:rounded-control md:p-5">
            <p className="text-xs text-fg-muted">{t("fields.email")}</p>
            <p className="mt-1 text-sm font-medium break-all">{me.email}</p>
            <div className="mt-3 flex items-center gap-2 text-xs text-success">
              <Icon icon={CircleCheck} size="sm" />
              <p>{t("profile.signedIn")}</p>
            </div>
          </div>
        </section>

        <AccountDetails profile={profile} />
        <AccountAccess key={me.id} user={me} fullAdmin={fullAdmin} />
      </div>
      <Link
        href={LEARNING_ROUTES.learn}
        className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-fg-brand"
      >
        <Icon icon={ArrowLeft} size="sm" />
        {t("backToLearning")}
      </Link>
    </PageShell>
  );
}
