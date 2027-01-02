"use client";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { TextInput } from "@astryxdesign/core/TextInput";
import type { InstructorModel } from "@/entities/instructor/model/instructor.types";
import type { RuntimeError } from "@/entities/learning/assessment/assessmentRuntime.types";
import { EXAM_LINK_AVAILABILITY as AVAILABILITY } from "@/entities/learning/assessment/examLink.constants";
import { examLinkView } from "@/entities/learning/assessment/examLink.selectors";
import { useAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { AUTH_ROUTES, REDIRECT_PARAM } from "@/shared/constants/routes/auth.routes";
import { EXAM_LINK_ROUTES } from "@/shared/constants/routes/examLink.routes";
import { requestFullScreen } from "@/shared/lib/fullScreen";
import { fieldError } from "@/shared/lib/formStatus";
import {
  AvailabilityNote,
  ExamLinkNotFound,
  LinkLayout,
  OwnerPreviewBanner,
  RoundFacts,
} from "./LinkSummary";

const Runtime = dynamic(() =>
  import("@/features/learning/shared/assessment/LearnerAssessmentRuntime").then(
    (module) => module.LearnerAssessmentRuntime,
  ),
);
/** Marks the name field as the failed one, next to the runtime errors the start can answer. */
const NAME_ERROR = "name";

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
      {ownerPreview ? <OwnerPreviewBanner roundId={view.sessionId} /> : null}
      <LinkLayout
        round={view}
        summary={
          <>
            <RoundFacts round={view} />
            <AvailabilityNote round={view} seated={seated} />
          </>
        }
        panel={
          ownerPreview ? null : seated ? (
            <Runtime roundId={view.sessionId} takeHref={EXAM_LINK_ROUTES.take(code)} />
          ) : view.availability === AVAILABILITY.OPEN ? (
            <Entry code={code} memberName={memberName} enter={enter} />
          ) : null
        }
      />
    </div>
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
