"use client";
import { useSyncExternalStore, type ComponentProps } from "react";
import { useLocale } from "next-intl";
import { InternationalizationProvider } from "@astryxdesign/core/i18n";
import { Skeleton } from "@astryxdesign/core/Skeleton";
import { useSession } from "@/entities/auth/auth.session";
import { RUNTIME_ACTIONS, RUNTIME_ERRORS } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { RuntimeError } from "@/entities/learning/assessment/assessmentRuntime.types";
import { examLinkView, isRoundOwner } from "@/entities/learning/assessment/examLink.selectors";
import { useAssessmentRuntime } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import {
  useOptionalInstructorPreview,
  type InstructorContextValue,
} from "@/features/learning/studio/shared/preview/InstructorPreviewContext";
import { CONTAINER_WIDTHS, Container } from "@/ui/layout/Container";
import { ExamLinkBody } from "./ExamLinkBody";
import { EXAM_LINK_SCREENS, type ExamLinkScreen } from "./examLink.constants";
import { ExamLinkTake } from "./ExamLinkTake";

// The signed-out path seeds a sample store; only that visitor pays for it.
import { ExamLinkGuestWorld as GuestWorld } from "./ExamLinkGuestWorld";
const noopSubscribe = () => () => {};

/**
 * The public page of a round: anyone with the link takes the exam here. The sample lives in this
 * browser, so the page waits for the browser before it opens it.
 */
export function ExamLinkPage({
  code,
  screen = EXAM_LINK_SCREENS.SUMMARY,
  componentMessages,
}: {
  code: string;
  screen?: ExamLinkScreen;
  componentMessages: ComponentProps<typeof InternationalizationProvider>["messages"];
}) {
  const locale = useLocale();
  const hydrated = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return (
    <InternationalizationProvider locale={locale} messages={componentMessages}>
      {screen === EXAM_LINK_SCREENS.TAKE ? (
        hydrated ? (
          <ExamLinkLoaded code={code} screen={screen} />
        ) : (
          <Skeleton className="h-48 w-full" />
        )
      ) : (
        <Container width={CONTAINER_WIDTHS.NARROW} className="py-8">
          {hydrated ? (
            <ExamLinkLoaded code={code} screen={screen} />
          ) : (
            <Skeleton className="h-48 w-full rounded-card" />
          )}
        </Container>
      )}
    </InternationalizationProvider>
  );
}

/**
 * In the sample, a signed-in visitor already has the shared workspace (the same store the teacher
 * writes to), so the page must use it: a second store on the page would overwrite its saves. Only
 * a signed-out visitor, who has no workspace, gets the page's own store.
 */
function ExamLinkLoaded({ code, screen }: { code: string; screen: ExamLinkScreen }) {
  const { signedIn, hydrated } = useSession(),
    preview = useOptionalInstructorPreview();
  if (!hydrated) return <Skeleton className="h-48 w-full rounded-card" />;
  if (!signedIn) return <GuestWorld code={code} screen={screen} />;
  return preview ? (
    <MemberWorld code={code} preview={preview} screen={screen} />
  ) : (
    <Skeleton className="h-48 w-full rounded-card" />
  );
}

function MemberWorld({
  code,
  preview,
  screen,
}: {
  code: string;
  preview: InstructorContextValue;
  screen: ExamLinkScreen;
}) {
  const runtime = useAssessmentRuntime();
  async function enter(): Promise<RuntimeError | null> {
    const view = examLinkView(preview.model, code, preview.classNow);
    const joined = preview.joinExamLink(code);
    if (!joined.ok) return joined.error;
    if (!view) return RUNTIME_ERRORS.ACCESS;
    const started = await runtime.run(
      { kind: RUNTIME_ACTIONS.START, sessionId: view.sessionId, expectedSessionRevision: view.revision },
      runtime.generation,
    );
    return started.ok ? null : started.error;
  }
  // The round's own teacher gets a preview on both screens: no seat, no attempt, nothing recorded.
  const ownerPreview = isRoundOwner(preview.model, code, preview.userId);
  if (screen === EXAM_LINK_SCREENS.TAKE && !ownerPreview)
    return <ExamLinkTake code={code} model={preview.model} now={preview.classNow} />;
  const body = (
    <ExamLinkBody
      code={code}
      model={preview.model}
      now={preview.classNow}
      memberName={preview.learnerIdentity.name}
      ownerPreview={ownerPreview}
      enter={enter}
    />
  );
  return screen === EXAM_LINK_SCREENS.TAKE ? (
    <Container width={CONTAINER_WIDTHS.NARROW} className="py-8">
      {body}
    </Container>
  ) : (
    body
  );
}
