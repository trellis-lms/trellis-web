"use client";
import { deliverySnapshot } from "@/entities/learning/assessment/assessmentDelivery.selectors";
import dynamic from "next/dynamic";
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { EmptyState } from "@astryxdesign/core/EmptyState";
import { canReadSession, canManageSession } from "@/entities/instructor/sessions/assessmentSession.selectors";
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
import type { InstructorError } from "@/entities/instructor/model/instructor.types";
import { useInstructorPreview } from "../shared/preview/InstructorPreviewContext";
import { SessionCommandDialog } from "./SessionCommandDialog";
import { SessionRail } from "./hub/SessionRail";
import { ResultsRoster } from "./hub/ResultsRoster";
import { TrailName } from "@/shared/navigation/TrailName";
import { LoadingRegion } from "@/shared/loading/LoadingRegion";
import { BlockSkeleton } from "@/ui/loading/SkeletonBlocks";
const Settings = dynamic(() => import("./SessionSettingsForm").then((m) => m.SessionSettingsForm), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-64" />
    </LoadingRegion>
  ),
});
const Results = dynamic(() => import("../results/SessionResults").then((m) => m.SessionResults), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-64" />
    </LoadingRegion>
  ),
});
const Insights = dynamic(() => import("./SessionInsights").then((m) => m.SessionInsights), {
  loading: () => (
    <LoadingRegion>
      <BlockSkeleton className="h-64" />
    </LoadingRegion>
  ),
});
const Share = dynamic(() => import("../participants/SessionShareDialog").then((m) => m.SessionShareDialog), {
  loading: () => null,
});

const LIFECYCLE = new Set<SessionAction>([A.SCHEDULE, A.OPEN, A.CLOSE, A.CANCEL, A.ARCHIVE]);

export function SessionWorkspace({
  sessionId,
  section = "overview",
}: {
  sessionId: string;
  section?: SessionSection;
}) {
  const tHub = useTranslations("instructor.sessions.hub"),
    tRoot = useTranslations("instructor"),
    preview = useInstructorPreview();
  const [command, setCommand] = useState<SessionCommand | null>(null),
    [share, setShare] = useState(false),
    [openError, setOpenError] = useState<InstructorError | null>(null);
  const opening = useRef(false);
  const session = preview.model.assessmentSessions.find(
    (s) => s.id === sessionId && canReadSession(preview.model, preview.persona, s, preview.userId),
  );
  if (!session)
    return <EmptyState title={tRoot("states.notFound")} description={tRoot("states.notFoundDescription")} />;
  const actions: SessionAction[] = [];
  if (canManageSession(preview.persona)) {
    if (session.state === S.DRAFT) actions.push(A.SCHEDULE, A.OPEN, A.CANCEL);
    if (session.state === S.SCHEDULED) actions.push(A.OPEN, A.CANCEL);
    if (session.state === S.OPEN) actions.push(A.CLOSE, A.CANCEL);
    if (session.state === S.CLOSED) actions.push(A.ARCHIVE);
  }
  // Opening or scheduling a round nobody has started changes no one's work, so it needs no reason.
  async function openWithoutReason(kind: typeof A.OPEN | typeof A.SCHEDULE) {
    if (!session || opening.current) return;
    opening.current = true;
    setOpenError(null);
    const result = await preview.applySession(
      { kind, sessionId: session.id, expectedRevision: session.revision, reason: "", confirmed: true },
      preview.generation,
    );
    opening.current = false;
    if (!result.ok) setOpenError(result.error);
  }
  const sourceTitle = deliverySnapshot(preview.model, session)?.title ?? "";
  const sections = [...SESSION_SECTIONS];
  return (
    <div className="grid min-w-0 gap-5 lg:grid-cols-[17rem_minmax(0,1fr)]">
      <TrailName name={session.settings.name} />
      <SessionRail
        session={session}
        section={section}
        sections={sections}
        sourceTitle={sourceTitle}
        actions={actions}
        onShare={() => setShare(true)}
        onAction={(kind) => {
          if (kind === A.SCHEDULE || kind === A.OPEN) {
            void openWithoutReason(kind);
            return;
          }
          if (kind === A.CLOSE || kind === A.CANCEL || kind === A.ARCHIVE)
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
        {openError ? (
          <p role="alert" className="rounded-control bg-danger-subtle p-3 text-sm text-danger">
            {tRoot(`errors.${openError}`)}
          </p>
        ) : null}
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
          affected={session.participants.flatMap((p) => (p.name ? [p.name] : []))}
          onClose={() => setCommand(null)}
        />
      ) : null}
    </div>
  );
}
