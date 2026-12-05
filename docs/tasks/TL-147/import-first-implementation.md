# TL-147 — Import-first implementation handoff

2026-12-05. Baseline: `2d2a5905b3cc113ce9dca646658f2b764cef6815`.
Branch: `feat/TL-140-instructor-completion`. Recorded in the checkpoint containing this handoff; the owner authorized committing before slice D. No push was requested.
Scope: Foundation Refinement, Connected Assessment Runtime and Content Import Engine only,
from `Trellis_Source_Review_Implementation_Plan.md` and
`Trellis_SRS_Import_First_Personal_Learning.md` supplied in Downloads.

## Delivered requirements and changed files

| Requirement IDs  | Implemented behavior                                                                                                                                                                                                                     | Changed files / owners                                                                                                                                                                                                                                                                                                                                                                                    |
| ---------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-IPL-FND-01–02 | One shared mock model across modes; fresh actor/clock checks; explicit writable bank, owner-bound commands, rename/archive preserving references                                                                                         | `studio/shared/preview/{useInstructorModel,InstructorPreviewProvider,InstructorPreviewContext,instructorResourceCommands}`, question/grading workspace hooks; `entities/instructor/questions/questionBank.*`, `questionAuthoring.*`; instructor model fixtures/types                                                                                                                                      |
| FR-IPL-FND-03–04 | Discriminated published-course/standalone sources, immutable definition/rubric snapshots, personal class assignment, publication audience snapshot intersected with current membership, windows/duration/attempt/release/late rules      | `entities/learning/assessment/assessmentDefinition.*`, `assessmentDelivery.selectors.ts`; `entities/instructor/sessions/*`; `StandaloneAssessmentBuilder.tsx`, `AssessmentCatalogPage.tsx`, existing session/participant/result screens                                                                                                                                                                   |
| FR-IPL-FND-05–07 | Canonical start/save/resume/submit/expire/invalidate, attempt history and retry receipts, optimistic revisions and async context guards, existing rubric submissions/append-only grades/releases, exact hundredth scoring                | `assessmentRuntime.*`, `runtimeActor.ts`, `scoring.*`, neutral `question.*`; existing assessment-review/grading types and transitions; explicit published rubric references in `courses/courseVersion.types.ts` and `grading/grading.fixtures.ts`; `useConnectedAssessmentWorkspace.ts`; shared `AssessmentRuntimeContext.tsx`, `LearnerAssessmentRuntime.tsx`; learner home/preview provider and context |
| FR-IPL-IMP-01–03 | Actual UTF-8 text/JSON v1 parsing, all five kinds, groups/passages, stable local IDs/order/source locations, Unicode/content-language metadata                                                                                           | New `entities/learning/contentImport/{contentImport.constants,contentImport.types,contentImport.json,contentImport.text,contentImport.parser,contentImport.protocol}.ts`; question payload/form/provenance extensions                                                                                                                                                                                     |
| FR-IPL-IMP-04–06 | Missing/conflicting/unknown answers block affected rows; explicit repair, error filtering, selection, bulk points/topic, duplicate checks, exact review, atomic existing question commands, bank revision checks and idempotent receipts | `contentImport.preview.ts`; shared `ContentImportWorkspace.tsx`, `ContentImportSource.tsx`, `ContentImportRows.tsx`; existing `QuestionImportPage.tsx` entry; `PersonalContentLibrary.tsx`, `LearnerLibrary.tsx`                                                                                                                                                                                          |
| FR-IPL-IMP-07–08 | Actual schema/example and copyable external authoring prompt; no internal AI; inert strings; 500-row, 10 MB/source and 100 MB/account-session imported-source caps                                                                       | Import protocol/parser/transition/source UI above                                                                                                                                                                                                                                                                                                                                                         |

Objective grading compares complete stable option-ID sets; short answers use trimmed NFC text
with case and accents preserved. Essays require the pinned manual rubric.

Question-bank UI was moved from `studio/questions/` into `shared/content/` and reused by both
modes: `QuestionBankWorkspace` (formerly `InstructorQuestionBank`), `QuestionBankManager`,
`QuestionAuthoringForm`, `QuestionPayloadView`. Direct callers were updated; no forwarding files
or second content/attempt/grade store was added. Grading routes decode encoded resource IDs in
`app/[locale]/(protected)/studio/grading/[submissionId]/page.tsx`. Language-learning screens remain.
Localization changes: new `importFirst.json` in en/vi/zh, updated `instructor.json`, namespace
registration in `i18n/messages.ts` and `i18n/i18n.types.ts`.

## Actual verification

- Contracts check, typecheck, lint, formatting and production build passed. Tooling suites: **87 tests / 10 files**. Locale parity: **3,553 keys**, matching placeholders. No repository feature tests were added under T5.
- Bundle check: **0 failures, 38 warnings, 82 routes absent from the existing budget file**. Budgets were not raised. Astryx built-output doctor: 12 pass, 0 warning/failure; its source-purity check was not performed on compiled output.
- Foundation browser: explicit A/B selection, 0.25-point questions, exact 10/3 allocation, rename/archive history, same bank from Learning, institutional session regression; no page errors.
- Runtime browser: native mock teacher assigns a course-free mixed assessment to a personal class; Taylor developer learner persona saves/resumes/submits the same attempt; teacher records 4.25 rubric points and releases 9.25/10; learner receives the same attempt ID and score, with no open-exam key. Keyboard submission and 375px layout passed.
- Transition checks: retry receipt/body conflict, stale revisions, expiry, retake history, removal/unrelated access, active invalidation, expired close/archive, historical grading after removal, new master question/rubric revisions preserving old results, institutional unpublished-source rejection, fresh course delivery excluding unassigned fixture attempts, legacy-pointer retake history, and immutable published-course rubric pins passed.
- Import browser: 250 mixed questions into B only, bulk edits, keyboard approval, same-receipt replay, inline B/table C reconciliation, actual `.json` and `.txt` files, unsupported PDF and oversized file retaining the draft, inert script text, Learning/Teaching bank reuse; zero observed AI requests/page errors. Preview renders 20 rows/page.
- vi/zh browser imports passed by keyboard at desktop and 375px in light/dark themes; screenshots inspected. en runtime/import mobile layouts also passed.
- Observed on MacBookPro18,1 / Apple M1 Pro, Node 24.20.0, Chromium 159.0.8154.6: 250-question JSON fixture (49,947 bytes), Node parse approximately 3.38 ms / commit 7.95 ms; latest browser source-to-preview observation 170 ms. These are local single-run observations, not production p95/SLO evidence.

Verification harnesses/screenshots are temporary `/tmp/trellis-ipl-*` artifacts. Backend repositories,
generated contracts, dependencies, Jira and Confluence were not modified.

## Limits and next slice

This is an in-memory mock: reload/logout discards committed mock data. Actor checks, quotas,
clock and concurrency simulate application rules; they provide no server security, durable or
cross-device/multi-user persistence. The distinct learner journey uses an explicitly selected
developer fixture, not two real authenticated clients. Only documented structured text and JSON
are supported; CSV/XLSX/DOCX/PDF/scans/media have no parser and are rejected. Later result-revision,
sharing, retention and study-planning workflows are outside this change. No production readiness
is claimed.

Next authorized implementation slice would be **D — Study Packs**: personal subject/pack manifests
referencing the same banks and pinned revisions, scoped sharing/copy/revocation and private learner
histories. It has not been implemented or given placeholder menus here.
