"use client";
import { CLASSROOM_ROUTES } from "@/shared/constants/routes/classroom.routes";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
import { Selector } from "@astryxdesign/core/Selector";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import {
  canReadSession,
  sessionSource,
  canManageSession,
} from "@/entities/instructor/sessions/assessmentSession.selectors";
import {
  SESSION_SECTIONS,
  SESSION_STATES as S,
  SESSION_ACTIONS as A,
} from "@/entities/instructor/sessions/assessmentSession.constants";
import type {
  SessionSection,
  SessionCommand,
  SessionAction,
} from "@/entities/instructor/sessions/assessmentSession.types";
import { STUDIO_ROUTES } from "@/shared/constants/routes/studio.routes";
import { RichTextRenderer } from "@/ui/editor/RichTextRenderer";
import { authoringAssets } from "@/entities/instructor/courses/authoringDocument.preview";
import { useRouter } from "@/i18n/navigation";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { SessionCommandDialog } from "./SessionCommandDialog";
import { SessionParticipants } from "../participants/SessionParticipants";
const Settings = dynamic(() => import("./SessionSettingsForm").then((m) => m.SessionSettingsForm));
const Results = dynamic(() => import("../results/SessionResults").then((m) => m.SessionResults));
const Offline = dynamic(() => import("../offline/SessionOffline").then((m) => m.SessionOffline));
const Insights = dynamic(() => import("./SessionInsights").then((m) => m.SessionInsights));
const Share = dynamic(() => import("../participants/SessionShareDialog").then((m) => m.SessionShareDialog));
export function SessionWorkspace({
  sessionId,
  section = "overview",
}: {
  sessionId: string;
  section?: SessionSection;
}) {
  const t = useTranslations("instructor.sessions"),
    tRoot = useTranslations("instructor"),
    tRich = useTranslations("richText"),
    preview = useInstructorPreview(),
    router = useRouter();
  const [command, setCommand] = useState<SessionCommand | null>(null),
    [share, setShare] = useState(false);
  const session = preview.model.assessmentSessions.find(
    (s) => s.id === sessionId && canReadSession(preview.model, preview.persona, s, preview.userId),
  );
  if (!session)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  if (session.source.kind === "classroom")
    return (
      <Button
        label={t("back")}
        href={CLASSROOM_ROUTES.teachingSession(session.source.parentSessionId ?? session.id)}
      />
    );
  const source = sessionSource(preview.model, session),
    manage = canManageSession(preview.persona),
    actions: SessionAction[] = [];
  if (session.state === S.DRAFT) actions.push(A.SCHEDULE, A.OPEN, A.CANCEL);
  if (session.state === S.SCHEDULED) actions.push(A.OPEN, A.CANCEL);
  if (session.state === S.OPEN) actions.push(A.CLOSE, A.CANCEL);
  if (session.state === S.CLOSED) actions.push(A.ARCHIVE);
  return (
    <section className="min-w-0 space-y-5">
      <Button size="sm" variant="ghost" label={t("back")} href={STUDIO_ROUTES.studioSessions} />
      <header className="flex min-w-0 flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-xs text-fg-brand">
            {t(`states.${session.state}`)} · {t(session.settings.mode)}
          </p>
          <h1 className="mt-2 text-2xl font-semibold break-words">{session.settings.name}</h1>
          <p className="mt-2 text-sm text-fg-muted">
            {source
              ? `${source.course.course.title} · ${source.assessment.title} · v${source.version.number}`
              : deliverySnapshot(preview.model, session)?.title}
          </p>
          <p className="mt-1 text-xs text-fg-muted">{t("revision", { number: session.revision })}</p>
        </div>
        <Button size="sm" variant="secondary" label={t("share")} onClick={() => setShare(true)} />
      </header>
      <Selector
        label={t("section")}
        value={section}
        onChange={(value) => {
          const found = SESSION_SECTIONS.find((s) => s === value);
          if (found) router.push(STUDIO_ROUTES.studioSession(session.id, found));
        }}
        options={SESSION_SECTIONS.filter(
          (value) => session.source.kind === "course" || value !== "offline",
        ).map((value) => ({ value, label: t(value) }))}
      />
      {manage && actions.length ? (
        <div className="flex flex-wrap gap-2">
          {actions.map((kind) => (
            <Button
              key={kind}
              size="sm"
              variant="secondary"
              label={t(`actions.${kind}`)}
              onClick={() => {
                if (
                  kind === A.SCHEDULE ||
                  kind === A.OPEN ||
                  kind === A.CLOSE ||
                  kind === A.CANCEL ||
                  kind === A.ARCHIVE
                )
                  setCommand({
                    kind,
                    sessionId: session.id,
                    expectedRevision: session.revision,
                    reason: "",
                    confirmed: false,
                  });
              }}
            />
          ))}
        </div>
      ) : null}
      {section === "overview" ? (
        <>
          <details className="rounded-control border border-border bg-surface p-4">
            <summary className="cursor-pointer text-sm font-semibold">{t("instructions")}</summary>
            <p className="mt-3 text-sm whitespace-pre-wrap">{session.settings.purpose}</p>
            <p className="mt-3 text-sm whitespace-pre-wrap">{session.settings.paperHeader}</p>
            <RichTextRenderer
              value={session.settings.instructions}
              assets={source ? authoringAssets(source.course, preview.model.revokedAuthoringAssets) : []}
              unavailableLabel={tRich("unavailableAsset")}
              tableLabel={tRich("table")}
            />
            <RichTextRenderer
              value={session.settings.notice}
              assets={source ? authoringAssets(source.course, preview.model.revokedAuthoringAssets) : []}
              unavailableLabel={tRich("unavailableAsset")}
              tableLabel={tRich("table")}
            />
          </details>
          <SessionParticipants session={session} />
        </>
      ) : section === "settings" ? (
        <Settings session={session} />
      ) : section === "results" ? (
        <Results session={session} />
      ) : section === "offline" ? (
        session.source.kind === "course" ? (
          <Offline session={session} />
        ) : null
      ) : (
        <Insights session={session} />
      )}
      {share ? <Share sessionId={session.id} onClose={() => setShare(false)} /> : null}
      {command ? (
        <SessionCommandDialog
          command={command}
          affected={session.participants.flatMap((p) =>
            p.name
              ? [p.name]
              : preview.model.managedLearners.filter((l) => l.id === p.learnerId).map((l) => l.name),
          )}
          onClose={() => setCommand(null)}
        />
      ) : null}
    </section>
  );
}
