# F — Workbook and revision implementation

Baseline: owner commit `c6a3a92` on `feat/TL-140-instructor-completion`. This handoff covers the F PR checkpoint. The owner authorized commit/push and a PR before G.
No backend, generated contract, dependency, Jira or Confluence change.

## Implemented requirements

- **FR-IPL-WBK-01–06:** ordered instructional blocks and existing rich editor; add/reorder/duplicate/remove,
  preview, CAS drafts/publication and mode-switch guard; shared matching/ordering evaluation; immutable
  editions delivered through existing personal-class homework or canonical private practice. Reading checks,
  not-assessed/partial/met self-review, objective points and teacher rubric grades stay separate.
- **FR-IPL-REV-01–06:** pinned rubric versions, bounded criterion scores, feedback/tasks/templates and
  confirmation preview; release-gated feedback and deadline-bound homework revision opportunities;
  editable drafts become immutable parent-linked submissions in the existing grading collection. Plain-text
  comparison, addressed/confirmed/reopened task events, append-only corrections, own-class queues and
  actual unmet-criterion counts are included. Exams cannot request revisions.
- **PAK-02 workbook portion:** immutable workbook references resolve in packs; nested questions, licensed
  resources and recall content use the existing published transport and practice runtime. Nested copy
  restrictions, exam-key guards, revoked shares and reading-only workbook metadata are handled.
- **Effective result:** the latest explicitly released submission/grade reference wins. An unreleased V2 or
  correction leaves the prior released result visible. Feedback requires both score and response disclosure
  in the existing policy; private grade-adjustment reasons are never included in learner projections.

## Changed owners

- New domain files: `entities/learning/workbooks/`, `entities/learning/revisions/`,
  `entities/learning/assessment/question.interactions.ts`.
- Extended canonical owners: InstructorModel, question payload/authoring, runtime/delivery/session selectors,
  existing grading submissions/rubrics/grade entries/releases, pack source/transport and content-import JSON
  schema/parser. No independent question bank, grading engine or workbook attempt store.
- New screens/context: `features/learning/shared/workbooks/`, structured authoring/runtime inputs,
  `GradingTasksEditor.tsx`, `SubmissionRevisionPanel.tsx`, `useWorkbookWorkspace.ts`; existing editor,
  grading, session-results, pack viewer and navigation adapters extended.
- Performance: workbook draft validation and learner revision projection load with their feature; course
  thumbnails/catalog metadata and the as-of badge on the existing progress page load separately, preserving
  its figures and grades while keeping the required bundle gate within the hard limit. Budgets were not raised.
- Routes: `/studio/workbooks`, `/learner-preview/workbooks`, `/learner-preview/revisions`.
  Messages retain en/vi/zh parity. Full changed-file manifest is below.

## Actual verification

- TypeScript, ESLint, Prettier, contracts drift check: passed. Existing tooling: **87/87 tests, 10 files**.
  Localization parity: **3,976 keys** in each locale.
- Temporary domain harness: composition including table/image/resource/recall/explanation; stale and duplicate
  references; two independent learners; checklist/self-review resume without marks; matching/ordering IDs and
  malformed JSON; grade maxima; unauthorized access; exam/deadline guards; V1/V2 preservation, task review,
  append-only correction and frozen releases; nested pack parsing/copy rights/revocation and reading-only
  practice; reusable template storage; revision requests/submissions without optional task lists, and task reopening/confirmation without grade changes. All passed.
- Playwright Chromium **159.0.8154.6**: real JSON import → law worksheet → personal class → Taylor's
  save/resume/submission → rubric/tasks preview → release → revision request → V2 comparison/confirmation
  → regrade/release. Original response retained and score changed from 1/2 to 2/2 only on release. Both task-checklist and no-task revision requests/submissions passed.
- Reading worksheet: duplicate/remove/reorder, mode-switch unsaved guard, matching and ordering by keyboard,
  canonical save/resume, 4/4 objective score and retake history. Desktop and 375px checked without horizontal
  overflow; screenshots visually inspected, including dark mode. vi/zh route smoke passed. No page errors
  or AI-provider requests were observed in these runs.
- Previous Personal Prep and Study Packs temporary domain regressions passed.
- Optimized Webpack build: passed. Bundle gate: **0 hard failures, 38 soft warnings, 88 routes without
  recorded baselines** (85 already lacked baselines at the owner commit; F adds three routes). The existing
  progress route measures **432.6 KiB** against its **395.6 KiB** baseline, below the 10% hard threshold.
  Astryx built-output doctor: **12 passed, 0 warnings, 0 failures**.
- Production progress-page smoke uses the repository auth handlers as request fixtures; it verifies that
  deferred thumbnails/time labels preserve the course list and grades. Production sign-in without those
  fixtures was unavailable because this build has auth mocks disabled and no backend was configured;
  the full F journeys above ran in the development mock environment.

## Limits and continuation

This is a browser-session mock, not production readiness. Reload/sign-out resets private working state;
shared published projections use the existing browser-session transport. Image references obey the current
CSP and open as licensed links if an external image cannot render. No binary document parser, uploads,
audio/video processing or AI service was added. Matching/ordering import uses actual structured JSON;
the existing plain-text grammar continues to reject unsupported structured input. Feedback still uses the
existing score/response release policy rather than a new independent delivery channel.

F's law-essay and language-reading exit flows are verified. G — Classroom Companion / lightweight
gamification is the next authorized slice, after the F PR checkpoint. E's separately documented followups
are preserved rather than silently declared complete.

<details>
<summary>Changed files (94)</summary>

- `docs/tasks/TL-147/README.md`
- `docs/tasks/TL-147/workbook-revision-implementation.md`
- `src/app/[locale]/(protected)/(learner-preview)/learner-preview/revisions/page.tsx`
- `src/app/[locale]/(protected)/(learner-preview)/learner-preview/workbooks/page.tsx`
- `src/app/[locale]/(protected)/studio/workbooks/page.tsx`
- `src/entities/instructor/assessmentReview/assessmentReview.preview.ts`
- `src/entities/instructor/assessmentReview/assessmentReview.types.ts`
- `src/entities/instructor/grading/grading.preview.ts`
- `src/entities/instructor/grading/grading.types.ts`
- `src/entities/instructor/model/instructor.fixtures.ts`
- `src/entities/instructor/model/instructor.types.ts`
- `src/entities/instructor/questions/questionAuthoring.validation.ts`
- `src/entities/instructor/sessions/assessmentSession.constants.ts`
- `src/entities/instructor/sessions/assessmentSession.defaults.ts`
- `src/entities/instructor/sessions/assessmentSession.selectors.ts`
- `src/entities/instructor/sessions/assessmentSession.types.ts`
- `src/entities/instructor/sessions/sessionGradeActivity.preview.ts`
- `src/entities/instructor/sessions/sessionResults.preview.ts`
- `src/entities/learning/assessment/assessmentDefinition.constants.ts`
- `src/entities/learning/assessment/assessmentDefinition.types.ts`
- `src/entities/learning/assessment/assessmentDelivery.selectors.ts`
- `src/entities/learning/assessment/assessmentPractice.preview.ts`
- `src/entities/learning/assessment/assessmentRuntime.preview.ts`
- `src/entities/learning/assessment/assessmentRuntime.selectors.ts`
- `src/entities/learning/assessment/assessmentRuntime.types.ts`
- `src/entities/learning/assessment/question.interactions.ts`
- `src/entities/learning/assessment/question.types.ts`
- `src/entities/learning/assessment/question.validation.ts`
- `src/entities/learning/contentImport/contentImport.parser.ts`
- `src/entities/learning/contentImport/contentImport.protocol.ts`
- `src/entities/learning/revisions/revision.preview.ts`
- `src/entities/learning/revisions/revision.selectors.ts`
- `src/entities/learning/revisions/revision.types.ts`
- `src/entities/learning/revisions/revision.views.ts`
- `src/entities/learning/studio/studio.constants.ts`
- `src/entities/learning/studyPacks/studyPack.fixtures.ts`
- `src/entities/learning/studyPacks/studyPack.preview.ts`
- `src/entities/learning/studyPacks/studyPack.selectors.ts`
- `src/entities/learning/studyPacks/studyPack.sources.ts`
- `src/entities/learning/studyPacks/studyPack.transport.ts`
- `src/entities/learning/workbooks/workbook.constants.ts`
- `src/entities/learning/workbooks/workbook.preview.ts`
- `src/entities/learning/workbooks/workbook.selectors.ts`
- `src/entities/learning/workbooks/workbook.sources.ts`
- `src/entities/learning/workbooks/workbook.transport.ts`
- `src/entities/learning/workbooks/workbook.types.ts`
- `src/entities/learning/workbooks/workbook.validation.ts`
- `src/features/learning/learner/progress/CourseProgressArtwork.tsx`
- `src/features/learning/learner/progress/LearnerProgressPage.tsx`
- `src/features/learning/learner/shared/learnerPreview.navigation.ts`
- `src/features/learning/shared/assessment/LearnerAssessmentRuntime.tsx`
- `src/features/learning/shared/assessment/StructuredResponseInput.tsx`
- `src/features/learning/shared/content/QuestionAuthoringForm.tsx`
- `src/features/learning/shared/content/QuestionBankWorkspace.tsx`
- `src/features/learning/shared/content/QuestionPayloadView.tsx`
- `src/features/learning/shared/content/StructuredQuestionEditor.tsx`
- `src/features/learning/shared/studyPacks/StudyPackContext.tsx`
- `src/features/learning/shared/studyPacks/StudyPackLibrary.tsx`
- `src/features/learning/shared/studyPacks/StudyPackViewer.tsx`
- `src/features/learning/shared/studyPacks/studyPackShareCache.ts`
- `src/features/learning/shared/workbooks/LearnerRevisions.tsx`
- `src/features/learning/shared/workbooks/WorkbookBlockEditor.tsx`
- `src/features/learning/shared/workbooks/WorkbookBlocks.tsx`
- `src/features/learning/shared/workbooks/WorkbookContext.tsx`
- `src/features/learning/shared/workbooks/WorkbookEditor.tsx`
- `src/features/learning/shared/workbooks/WorkbookLibrary.tsx`
- `src/features/learning/shared/workbooks/WorkbookRubricEditor.tsx`
- `src/features/learning/shell/LearningShell.tsx`
- `src/features/learning/studio/grading/ConfirmGradeDialog.tsx`
- `src/features/learning/studio/grading/GradingTasksEditor.tsx`
- `src/features/learning/studio/grading/InstructorGradingQueue.tsx`
- `src/features/learning/studio/grading/InstructorSubmissionPage.tsx`
- `src/features/learning/studio/grading/SubmissionGradingEditor.tsx`
- `src/features/learning/studio/grading/SubmissionRevisionPanel.tsx`
- `src/features/learning/studio/results/SessionResults.tsx`
- `src/features/learning/studio/shared/preview/InstructorPreviewEnvironment.tsx`
- `src/features/learning/studio/shared/preview/InstructorPreviewProvider.tsx`
- `src/features/learning/studio/shared/preview/instructorResourceCommands.ts`
- `src/features/learning/studio/shared/workspaces/useConnectedAssessmentWorkspace.ts`
- `src/features/learning/studio/shared/workspaces/useInstructorGradingWorkspace.ts`
- `src/features/learning/studio/shared/workspaces/useStudyPackWorkspace.ts`
- `src/features/learning/studio/shared/workspaces/useWorkbookWorkspace.ts`
- `src/i18n/i18n.types.ts`
- `src/i18n/messages.ts`
- `src/i18n/messages/en/instructor.json`
- `src/i18n/messages/en/learning.json`
- `src/i18n/messages/en/workbooks.json`
- `src/i18n/messages/vi/instructor.json`
- `src/i18n/messages/vi/learning.json`
- `src/i18n/messages/vi/workbooks.json`
- `src/i18n/messages/zh/instructor.json`
- `src/i18n/messages/zh/learning.json`
- `src/i18n/messages/zh/workbooks.json`
- `src/shared/constants/routes/workbook.routes.ts`

</details>
