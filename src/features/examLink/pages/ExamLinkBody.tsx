"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Badge } from "@astryxdesign/core/Badge";
import { Banner } from "@astryxdesign/core/Banner";
import { Button } from "@astryxdesign/core/Button";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { Icon } from "@astryxdesign/core/Icon";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeError } from "@/entities/learning/assessment/assessmentRuntime.types";
import { EXAM_LINK_AVAILABILITY as AVAILABILITY } from "@/entities/learning/assessment/examLink.constants";
import { examLinkView, type ExamLinkView } from "@/entities/learning/assessment/examLink.selectors";
import { useAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import type { Locale } from "@/i18n/routing";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { SITE_ROUTES } from "@/shared/constants/routes/site.routes";
import { requestFullScreen } from "@/shared/lib/fullScreen";
import { formatDateTime } from "@/shared/lib/format";
import { fieldError } from "@/shared/lib/formStatus";
import { CalendarClock, Clock, FileText, RotateCcw, Timer } from "@/ui/icons/lucide";

const Runtime = dynamic(() =>
  import("@/features/learning/shared/assessment/LearnerAssessmentRuntime").then(
    (module) => module.LearnerAssessmentRuntime,
  ),
);
/** Marks the name field as the failed one, next to the runtime errors the start can answer. */
const NAME_ERROR = "name";

export function ExamLinkNotFound() {
  const t = useTranslations("examLink");
  return (
    <EmptyState
      title={t("notFoundTitle")}
      description={t("notFoundNote")}
      actions={<Button variant="secondary" label={t("home")} href={SITE_ROUTES.home} />}
    />
  );
}
export function ExamLinkBody({
  code,
  model,
  now,
  memberName,
  ownerPreview = false,
  enter,
}: {
  code: string;
  model: InstructorModel;
  now: string;
  memberName: string | null;
  ownerPreview?: boolean;
  enter: (entry: { name: string; email: string }) => Promise<RuntimeError | null>;
}) {
  const runtime = useAssessmentRuntime();
  const view = examLinkView(model, code, now);
  if (!view) return <ExamLinkNotFound />;
  const seated = runtime.deliveries.some((d) => d.id === view.sessionId);
  return (
    <div className="flex min-w-0 flex-col gap-6">
      {ownerPreview ? <OwnerPreviewBanner sessionId={view.sessionId} /> : null}
      <RoundHeader view={view} />
      <AvailabilityNote view={view} seated={seated} />
      {ownerPreview ? null : seated ? (
        <Runtime roundId={view.sessionId} takeHref={EXAM_LINK_ROUTES.take(code)} />
      ) : view.availability === AVAILABILITY.OPEN ? (
        <Entry code={code} memberName={memberName} enter={enter} />
      ) : null}
    </div>
  );
}

const BANNER_STATUS = "info";

function OwnerPreviewBanner({ sessionId }: { sessionId: string }) {
  const t = useTranslations("examLink");
  return (
    <Banner
      status={BANNER_STATUS}
      title={t("ownerPreviewTitle")}
      description={t("ownerPreviewNote")}
      endContent={
        <Button
          variant="secondary"
          size="sm"
          label={t("ownerPreviewOpen")}
          href={STUDIO_ROUTES.studioSession(sessionId)}
        />
      }
    />
  );
}

function RoundHeader({ view }: { view: ExamLinkView }) {
  const t = useTranslations("examLink"),
    locale = useLocale() as Locale;
  const at = (iso: string) => formatDateTime(iso, locale);
  const facts = [
    {
      key: "opens",
      icon: CalendarClock,
      value: view.opensAt ? at(view.opensAt) : t("anytime"),
    },
    { key: "closes", icon: Clock, value: view.closesAt ? at(view.closesAt) : t("neverCloses") },
    {
      key: "duration",
      icon: Timer,
      value: view.durationMinutes ? t("minutes", { count: view.durationMinutes }) : t("untimed"),
    },
    {
      key: "attempts",
      icon: RotateCcw,
      value: view.maxAttempts ? t("attempts", { count: view.maxAttempts }) : t("attemptsOpen"),
    },
    { key: "paper", icon: FileText, value: t("paper", { count: view.questionCount, maximum: view.maximum }) },
  ] as const;
  return (
    <header className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      <div className="min-w-0 space-y-2">
        <Badge variant="neutral" label={t("badge")} />
        <h1 className="text-2xl font-semibold break-words">{view.name}</h1>
        {view.title === view.name ? null : <p className="text-sm text-fg-muted">{view.title}</p>}
        {view.teacherName ? (
          <p className="text-xs text-fg-muted">{t("teacher", { name: view.teacherName })}</p>
        ) : null}
      </div>
      <dl className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
        {facts.map((fact) => (
          <div key={fact.key} className="flex min-w-0 items-start gap-3 rounded-control bg-canvas p-3">
            <Icon icon={fact.icon} size="sm" color="secondary" />
            <span className="min-w-0">
              <dt className="text-xs text-fg-muted">{t(`facts.${fact.key}`)}</dt>
              <dd className="mt-0.5 text-sm font-semibold break-words">{fact.value}</dd>
            </span>
          </div>
        ))}
      </dl>
    </header>
  );
}

function AvailabilityNote({ view, seated }: { view: ExamLinkView; seated: boolean }) {
  const t = useTranslations("examLink"),
    locale = useLocale() as Locale;
  if (view.availability === AVAILABILITY.OPEN) return null;
  const notYet = view.availability === AVAILABILITY.NOT_YET;
  const time = notYet ? view.opensAt : view.closesAt;
  return (
    <section role="status" className="rounded-card border border-border bg-info-subtle p-4">
      <h2 className="font-semibold">{t(notYet ? "notYetTitle" : "closedTitle")}</h2>
      <p className="mt-1 text-sm text-fg-muted">
        {time
          ? t(notYet ? "notYetAt" : "closedAt", { time: formatDateTime(time, locale) })
          : t(notYet ? "notYetNote" : "closedNote")}
        {seated ? ` ${t("yourResult")}` : ""}
      </p>
    </section>
  );
}

function Entry({
  code,
  memberName,
  enter,
}: {
  code: string;
  memberName: string | null;
  enter: (entry: { name: string; email: string }) => Promise<RuntimeError | null>;
}) {
  const t = useTranslations("examLink"),
    tRuntime = useTranslations("importFirst.runtime"),
    pathname = usePathname(),
    router = useRouter();
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState<RuntimeError | typeof NAME_ERROR | null>(null);
  async function start() {
    if (busy) return;
    // Full screen is allowed only inside the click, so it is asked before anything waits.
    requestFullScreen();
    if (memberName === null && !name.trim()) {
      setError(NAME_ERROR);
      return;
    }
    setBusy(true);
    setError(null);
    const failed = await enter({ name, email });
    setError(failed);
    setBusy(false);
    if (!failed) router.push(EXAM_LINK_ROUTES.take(code));
  }
  return (
    <section className="min-w-0 space-y-4 rounded-card border border-border bg-surface p-5">
      {memberName !== null ? (
        <>
          <h2 className="text-lg font-semibold">{t("signedInTitle")}</h2>
          <p className="text-sm text-fg-muted">{t("signedInNote", { name: memberName })}</p>
        </>
      ) : (
        <>
          <h2 className="text-lg font-semibold">{t("guestTitle")}</h2>
          <p className="text-sm text-fg-muted">{t("guestNote")}</p>
          <TextInput
            label={t("nameLabel")}
            value={name}
            onChange={setName}
            isRequired
            autoComplete="name"
            status={fieldError(error === NAME_ERROR && !name.trim() ? t("nameRequired") : undefined)}
          />
          <TextInput
            label={t("emailLabel")}
            description={t("emailHint")}
            type="email"
            value={email}
            onChange={setEmail}
            isOptional
            autoComplete="email"
          />
        </>
      )}
      <p className="text-xs text-fg-muted">{t("recordNote")}</p>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="primary"
          label={t("start")}
          isLoading={busy}
          isDisabled={busy}
          onClick={() => void start()}
        />
        {memberName !== null ? null : (
          <Link
            href={{ pathname: AUTH_ROUTES.login, query: { [REDIRECT_PARAM]: pathname } }}
            className="text-sm text-fg-brand underline"
          >
            {t("signIn")}
          </Link>
        )}
      </div>
      {error && error !== NAME_ERROR ? (
        <p role="alert" className="text-sm text-danger">
          {tRuntime(error)}
        </p>
      ) : null}
    </section>
  );
}
