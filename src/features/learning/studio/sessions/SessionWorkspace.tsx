"use client";
import { CLASSROOM_ROUTES } from "@/shared/constants/routes/classroom.routes";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import dynamic from "next/dynamic";
import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@astryxdesign/core/Button";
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
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { SessionCommandDialog } from "./SessionCommandDialog";
import { SessionRail } from "./hub/SessionRail";
import { ResultsRoster } from "./hub/ResultsRoster";
const Settings = dynamic(() => import("./SessionSettingsForm").then((m) => m.SessionSettingsForm));
const Results = dynamic(() => import("../results/SessionResults").then((m) => m.SessionResults));
const Insights = dynamic(() => import("./SessionInsights").then((m) => m.SessionInsights));
const Share = dynamic(() => import("../participants/SessionShareDialog").then((m) => m.SessionShareDialog));

const LIFECYCLE = new Set<SessionAction>([A.SCHEDULE, A.OPEN, A.CLOSE, A.CANCEL, A.ARCHIVE]);

export function SessionWorkspace({
  sessionId,
  section = "overview",
}: {
  sessionId: string;
  section?: SessionSection;
}) {
  const t = useTranslations("instructor.sessions"),
    tHub = useTranslations("instructor.sessions.hub"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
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
    actions: SessionAction[] = [];
  if (canManageSession(preview.persona)) {
    if (session.state === S.DRAFT) actions.push(A.SCHEDULE, A.OPEN, A.CANCEL);
    if (session.state === S.SCHEDULED) actions.push(A.OPEN, A.CANCEL);
    if (session.state === S.OPEN) actions.push(A.CLOSE, A.CANCEL);
    if (session.state === S.CLOSED) actions.push(A.ARCHIVE);
  }
  const sourceTitle = source
    ? `${source.course.course.title} · ${source.assessment.title} · v${source.version.number}`
    : (deliverySnapshot(preview.model, session)?.title ?? "");
  const sections = [...SESSION_SECTIONS];
  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <SessionRail
        session={session}
        section={section}
        sections={sections}
        sourceTitle={sourceTitle}
        actions={actions}
        onShare={() => setShare(true)}
        onAction={(kind) => {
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
      <main className="min-w-0 space-y-5">
        {section !== "overview" ? (
          <header>
            <h2 className="text-xl font-semibold">{tHub(`nav.${section}`)}</h2>
            <p className="mt-1 text-sm text-fg-muted">{tHub(`intro.${section}`)}</p>
          </header>
        ) : null}
        {section === "overview" ? (
          <ResultsRoster session={session} />
        ) : section === "settings" ? (
          <Settings session={session} />
        ) : section === "results" ? (
          <Results session={session} />
        ) : (
          <Insights session={session} />
        )}
      </main>
      {share ? <Share sessionId={session.id} onClose={() => setShare(false)} /> : null}
      {command && LIFECYCLE.has(command.kind) ? (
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
    </div>
  );
}
