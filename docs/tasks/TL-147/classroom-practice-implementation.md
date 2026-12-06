# G — Classroom companion and optional practice modes

Baseline: `0a2d108` (F checkpoint), branch `feat/TL-140-instructor-completion`.
[PR #12](https://github.com/tama-nguyen/trellis-web/pull/12) is the delivery PR for the F/G branch work.
The owner authorized splitting G into feature commits and pushing the existing branch.
Classroom Companion is `d802645`; practice modes and optional milestones are the commit containing
this final handoff. No existing published history was rewritten.
No backend, generated contract, dependency, Jira or Confluence changes.

## Implemented requirements

| Requirement   | Implemented behavior                                                                                                                                                                                                                                                                                                                            |
| ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-IPL-CLS-01 | Owner-authorized personal/institutional classroom sessions, pinned roster, roster-only or roster-plus-code joining, one active check, understanding reports or objective questions. One response/attempt per round; teacher counts and aggregates. Live membership and participant restrictions are rechecked below the UI.                     |
| FR-IPL-CLS-02 | Short question inbox, anonymous-to-class display with teacher attribution, bounded upvotes, exact duplicate vote replay, resolved/hidden/reopened moderation. Learner DTOs omit sender IDs, voter lists and peer exit answers.                                                                                                                  |
| FR-IPL-CLS-03 | Versioned exit prompts, one submission per learner/edition, explicit reject-late or accept-late-while-open policy, teacher counts/answers and unresolved inbox count. Close rejects new work; only the owning teacher can reopen within the original bounded window.                                                                            |
| FR-IPL-CLS-04 | Visible/open polling, abort and timer cleanup on hide/unmount, bounded payload/pages/rate/session length, error backoff and explicit refresh. Closed sessions stop automatic updates; a manual refresh can discover a teacher reopening. Local mock labeling and failure simulation stay separate from classroom actions.                       |
| FR-IPL-CLS-05 | Mastery, mistake recovery and optional timed practice start canonical personal-practice deliveries and attempts, using the existing evaluator, source rights and released-evidence selectors. New/unseen questions are selected before older practice; immediate retry and delayed verification remain distinct. Academic grades are unchanged. |
| FR-IPL-CLS-06 | Optional independent-completion and delayed-recovery milestones, hidden/off by default. XP is separately optional. At most one receipt per owner/milestone prevents repeated completion farming. No daily streak or missed-day penalty. Private-evidence deletion also removes these receipts.                                                  |

Objective classroom rounds are child entries in the existing `assessmentSessions` collection.
Their attempts live only in `assessmentAttempts`; closing a round expires unfinished attempts and
uses the canonical release projection for submitted results. Keys remain withheld until closure.
Self-reported understanding, inbox and exit responses are session metadata and never grading records.
Personal modes reuse the neutral personal-practice builder extracted from the existing prep flow;
no duplicate bank, assessment engine, grader or attempt store was introduced.

## Pilot bounds

- Classroom: 30 sessions per teacher, one active session per class, 50 roster participants,
  120 minutes from creation including reopening, 20 rounds, 15 minutes per round.
- Inbox: 20 questions, 500 characters each, 5 votes per learner, 5 questions per response page.
- Exit: at most 2 prompts and 5 editions, 500 characters per answer, 3 teacher tickets per page.
- Updates: 3-second polls, exponential backoff capped at 30 seconds, 32 KiB per DTO,
  40 reads and 20 successful non-replay actions per actor/session/minute. UI reads use wall time;
  pure transitions use the existing injected personal clock.
- Personal modes: 30 runs per account, 1–20 objective questions/run, timed mode 1–60 minutes,
  one canonical attempt/run. Milestones award at most 10 + 20 optional XP per account.

## Actual verification

- Passed: `contracts:check`, `typecheck`, `lint`, `format:check`, `npm test` (**87 tooling tests / 10 files**),
  `i18n:check` (**4121 keys**), and the webpack production build.
- Bundle budget: **0 failures, 38 soft warnings, 91 unbaselined routes**. Existing `/learn/progress`
  remains **432.6 KiB / 395.6 KiB baseline**, below the 10% hard limit; budgets were not raised.
  New classroom routes measure 445.1–446.6 KiB and practice modes 443.5 KiB, with no existing baseline.
- Astryx built-output doctor: **12 pass / 0 warning / 0 fail**. The additional whole-project source
  inspection reports **12 pass / 1 advisory / 0 fail** (7047 styling/component/icon findings across
  the source tree); these advisories are not represented as a clean source-purity result.
- Temporary domain checks passed for personal and institutional roster/owner authorization,
  outsider/code denial, live membership withdrawal, once-per-round responses, canonical attempt
  identity, withheld/released keys and aggregates, exact duplicate vote replay, private DTOs,
  moderation, explicit exit lateness, close/reopen and rate limits. Reverse exam-key protection passed.
- Domain checks passed for all three practice modes, shared released evidence, real 24-hour delayed
  recovery versus immediate retry, timed expiry without completion, optional preferences, idempotent
  XP receipts and no academic-grade mutation. Existing D/E/F domain harnesses also passed after the
  shared personal-practice extraction.
- Poll-controller checks passed for hidden-page abort, retry/backoff capped at 30 seconds, closed-session
  stop, unmount cleanup, discarded late responses and no remaining scheduled poll after stopping.
- Chromium **159.0.8154.6** passed the real UI journey: create personal class → invitation → Taylor
  membership → actual JSON question import → code join → understanding report → anonymous question/
  teacher resolution → objective attempt → exit ticket → teacher aggregates → close/release.
  The UI also passed simulated read failure/backoff and visibility pause/resume.
- Chromium passed mastery → optional milestone/XP → hide gamification → timed wrong answer → immediate
  recovery, retaining canonical history and preventing a delayed-recovery award. No observed page
  errors or AI-service requests. Desktop (1440px), mobile (375px), and actual theme-toggle dark mode
  were checked; all three routes rendered in vi/en/zh without horizontal overflow at both sizes.

The isolated Classroom-only commit tree also passed typecheck, lint, vi/en/zh parity (4079 keys)
and the classroom authorization/round/inbox/exit domain harness before the practice commit was added.
The final production source matches the previously verified G source; only delivery documentation changed.

Verification harnesses and screenshots stay in `/tmp/trellis-g-*`; no repository feature test suite
was added under decision T5. Browser flows exercised the local mock, not backend integration.

## Limitations and next slice

This remains a browser-session mock. Reload/sign-out resets private state; there is no durable
storage, cross-tab/user synchronization, server authorization, production polling endpoint or AI API
requirement. Join codes do not enroll outsiders. Rosters are pinned on creation; newly invited members
need a new session. Anonymous means anonymous to classmates, not to the teacher. A closed round stays
closed after session reopening; exit deadlines and prior submissions remain in effect. The learner can
refresh a closed session explicitly to discover reopening. Only objective questions enter these modes;
written/rubric work stays in the existing workbook/grading flows.

G completes the A–G mock implementation sequence, without claiming production readiness. Next:
review the Classroom Companion and practice-mode feature commits in PR #12. The independently recorded
E follow-ups remain scoped in its checkpoint; this phase did not reopen them. A later integration
slice would define durable classroom/session and private-practice contracts and replace the mock
adapters while preserving the canonical runtime and projections; backend work needs separate scope.

## Changed files

See the exact list below; the existing task README indexes this handoff with F's checkpoint.

<details>
<summary>Exact G file list (63 files)</summary>

- `docs/tasks/TL-147/README.md`
- `docs/tasks/TL-147/classroom-practice-implementation.md`
- `src/app/[locale]/(protected)/(learner-preview)/learner-preview/classroom/page.tsx`
- `src/app/[locale]/(protected)/(learner-preview)/learner-preview/practice-modes/page.tsx`
- `src/app/[locale]/(protected)/studio/classroom/page.tsx`
- `src/entities/instructor/model/instructor.fixtures.ts`
- `src/entities/instructor/model/instructor.types.ts`
- `src/entities/instructor/sessions/assessmentSession.selectors.ts`
- `src/entities/instructor/sessions/assessmentSession.types.ts`
- `src/entities/learning/assessment/assessmentDefinition.constants.ts`
- `src/entities/learning/assessment/assessmentDefinition.types.ts`
- `src/entities/learning/assessment/assessmentDelivery.selectors.ts`
- `src/entities/learning/assessment/assessmentRuntime.preview.ts`
- `src/entities/learning/assessment/assessmentRuntime.selectors.ts`
- `src/entities/learning/assessment/personalPractice.preview.ts`
- `src/entities/learning/classroom/classroom.access.ts`
- `src/entities/learning/classroom/classroom.constants.ts`
- `src/entities/learning/classroom/classroom.delivery.ts`
- `src/entities/learning/classroom/classroom.polling.ts`
- `src/entities/learning/classroom/classroom.preview.ts`
- `src/entities/learning/classroom/classroom.selectors.ts`
- `src/entities/learning/classroom/classroom.types.ts`
- `src/entities/learning/personalization/examPrep.constants.ts`
- `src/entities/learning/personalization/examPrep.practice.ts`
- `src/entities/learning/personalization/examPrep.preview.ts`
- `src/entities/learning/personalization/examPrep.types.ts`
- `src/entities/learning/practiceModes/practiceMode.constants.ts`
- `src/entities/learning/practiceModes/practiceMode.preview.ts`
- `src/entities/learning/practiceModes/practiceMode.selectors.ts`
- `src/entities/learning/practiceModes/practiceMode.types.ts`
- `src/entities/learning/studyPacks/studyPack.fixtures.ts`
- `src/entities/learning/studyPacks/studyPack.sources.ts`
- `src/features/learning/learner/shared/learnerPreview.navigation.ts`
- `src/features/learning/shared/classroom/ClassroomContext.tsx`
- `src/features/learning/shared/classroom/ClassroomExit.tsx`
- `src/features/learning/shared/classroom/ClassroomInbox.tsx`
- `src/features/learning/shared/classroom/ClassroomLibrary.tsx`
- `src/features/learning/shared/classroom/ClassroomRounds.tsx`
- `src/features/learning/shared/classroom/ClassroomSession.tsx`
- `src/features/learning/shared/classroom/useClassroomAction.ts`
- `src/features/learning/shared/classroom/useClassroomPolling.ts`
- `src/features/learning/shared/practiceModes/PracticeModeContext.tsx`
- `src/features/learning/shared/practiceModes/PracticeModeWorkspace.tsx`
- `src/features/learning/shell/LearningShell.tsx`
- `src/features/learning/studio/sessions/SessionListPage.tsx`
- `src/features/learning/studio/sessions/SessionWorkspace.tsx`
- `src/features/learning/studio/shared/preview/InstructorPreviewProvider.tsx`
- `src/features/learning/studio/shared/workspaces/useClassroomWorkspace.ts`
- `src/features/learning/studio/shared/workspaces/useConnectedAssessmentWorkspace.ts`
- `src/features/learning/studio/shared/workspaces/usePracticeModeWorkspace.ts`
- `src/i18n/i18n.types.ts`
- `src/i18n/messages.ts`
- `src/i18n/messages/en/classroom.json`
- `src/i18n/messages/en/learning.json`
- `src/i18n/messages/en/practiceModes.json`
- `src/i18n/messages/vi/classroom.json`
- `src/i18n/messages/vi/learning.json`
- `src/i18n/messages/vi/practiceModes.json`
- `src/i18n/messages/zh/classroom.json`
- `src/i18n/messages/zh/learning.json`
- `src/i18n/messages/zh/practiceModes.json`
- `src/shared/constants/routes/classroom.routes.ts`
- `src/shared/constants/routes/practiceMode.routes.ts`

</details>
