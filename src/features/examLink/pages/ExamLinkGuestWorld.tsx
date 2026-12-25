"use client";
import { RUNTIME_ACTIONS, RUNTIME_ERRORS } from "@/entities/learning/assessment/assessmentRuntime.constants";
import type { RuntimeError } from "@/entities/learning/assessment/assessmentRuntime.types";
import { examLinkActor, joinRoundByLink } from "@/entities/learning/assessment/examLink.preview";
import { examLinkView } from "@/entities/learning/assessment/examLink.selectors";
import type { ExamLinkTaker } from "@/entities/learning/assessment/examLink.types";
import { AssessmentRuntimeContext } from "@/features/learning/shared/assessment/AssessmentRuntimeContext";
import { assessmentRuntimeWorkspace } from "@/features/learning/studio/shared/workspaces/useConnectedAssessmentWorkspace";
import { rememberExamLinkGuest, useExamLinkGuest } from "../hooks/useExamLinkGuest";
import { useExamLinkStore, type ExamLinkStore } from "../hooks/useExamLinkStore";
import { ExamLinkBody } from "./ExamLinkBody";
import { EXAM_LINK_SCREENS, type ExamLinkScreen } from "./examLink.constants";
import { ExamLinkTake } from "./ExamLinkTake";
import { ExamLinkNotFound } from "./LinkSummary";

/** The same constant for every render: the link page has one store and never replays a stale command. */
const LINK_GENERATION = "link";

export function ExamLinkGuestWorld({ code, screen }: { code: string; screen: ExamLinkScreen }) {
  const store = useExamLinkStore();
  return store ? <GuestSession code={code} store={store} screen={screen} /> : <ExamLinkNotFound />;
}

function GuestSession({
  code,
  store,
  screen,
}: {
  code: string;
  store: ExamLinkStore;
  screen: ExamLinkScreen;
}) {
  const guest = useExamLinkGuest(code);
  const taker: ExamLinkTaker | null = guest
    ? { userId: guest.id, name: guest.name, email: guest.email, guest: true }
    : null;
  const actor = taker ? examLinkActor(taker, store.now) : null;
  // Without a taker there is no actor yet, and an unavailable one sees no round.
  const runtime = assessmentRuntimeWorkspace(
    store,
    () => actor ?? { ...examLinkActor({ userId: "", name: "", guest: true }, store.now), available: false },
    () => LINK_GENERATION,
  );
  async function enter(entry: { name: string; email: string }): Promise<RuntimeError | null> {
    const view = examLinkView(store.getModel(), code, store.now);
    const remembered = rememberExamLinkGuest(code, entry);
    const person: ExamLinkTaker = {
      userId: remembered.id,
      name: remembered.name,
      email: remembered.email,
      guest: true,
    };
    const joined = joinRoundByLink(store.getModel(), { code, taker: person }, store.now);
    if (!joined.ok) return joined.error;
    store.commit(joined.model);
    if (!view) return RUNTIME_ERRORS.ACCESS;
    const direct = assessmentRuntimeWorkspace(
      store,
      () => examLinkActor(person, store.now),
      () => LINK_GENERATION,
    );
    const started = await direct.run(
      { kind: RUNTIME_ACTIONS.START, sessionId: view.sessionId, expectedSessionRevision: view.revision },
      LINK_GENERATION,
    );
    return started.ok ? null : started.error;
  }
  return (
    <AssessmentRuntimeContext.Provider value={runtime}>
      {screen === EXAM_LINK_SCREENS.TAKE ? (
        <ExamLinkTake code={code} model={store.model} now={store.now} />
      ) : (
        <ExamLinkBody code={code} model={store.model} now={store.now} memberName={null} enter={enter} />
      )}
    </AssessmentRuntimeContext.Provider>
  );
}
