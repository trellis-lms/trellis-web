# TL-147 — Study Packs implementation handoff

2026-12-05. Baseline: `d697ed3` (`feat(learning): connect assessment runtime and content import`).
The owner authorized committing A–C and continuing with D on `feat/TL-140-instructor-completion`.
A–C is committed. The owner subsequently requested an interim commit and push of D/E; this D
handoff is included in that checkpoint. See the task index and personal-prep checkpoint for current status.
This is frontend mock implementation, with no production-readiness claim.

## Delivered scope

| Requirement            | Behavior and acceptance evidence                                                                                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-IPL-PAK-01          | Personal subjects/topics without enrollment; Civil Law workflows verified. Existing HSK/CEFR data and language-learning flows retained.                                                                                                                                                           |
| FR-IPL-PAK-02, partial | Manifests reference exact canonical question, recall and material revisions; two packs reuse one bank/resource; archive preserves banks. Workbook references remain unavailable until F and cannot be published as successful content.                                                            |
| FR-IPL-PAK-03          | Private draft create/edit/discard, private published snapshots, owner preview, revision selection for shares, archive. Changing draft title/content or resource versions preserves previously pinned content.                                                                                     |
| FR-IPL-PAK-04          | Private by default, revocable opaque links, guest preview, optional licensed copy. Institutional questions and private class-exam references are blocked; active shared questions cannot subsequently enter a private exam. No public catalog.                                                    |
| FR-IPL-PAK-05          | Fixed saved references and licensed private copies with attribution; independent canonical practice attempts and visible claimed sample history. Withdrawal makes resource references unavailable.                                                                                                |
| FR-IPL-PAK-06          | Anonymous public/share sample of at most three objective questions; actual submission and scoring; explicit sign-in claim revalidates/re-evaluates responses and records an idempotent claim receipt. No implicit anonymous account progress.                                                     |
| FR-IPL-PAK-07          | Existing LearningDocument lifecycle extended for personal resources. Actual bounded UTF-8 `.txt`/`.md` decoding, notes, http/https links, SHA-256 and license/copy checks, download, revision editing, withdraw/restore. Canonical resource storage and quota accounting are shared across packs. |

Practice uses the existing assessment session, attempt, evaluator and disclosure machinery. It never
adds official class grades; written responses remain ungraded and objective totals are labeled as
practice. No second bank, assessment engine, grading engine or attempt store was introduced.

## Changed files

Paths below are relative to `src/` unless specified otherwise.

- Domain: new `entities/learning/studyPacks/studyPack.{constants,types,sources,resources,preview,practice,selectors,fixtures,transport}.ts`.
- Canonical adapters: `entities/instructor/model/instructor.{constants,types,fixtures}.ts`, `questions/questionBank.preview.ts`, `questions/questionAuthoring.preview.ts`, `materials/material.types.ts`, `sessions/assessmentSession.{types,selectors}.ts`; `entities/learning/assessment/assessmentDefinition.{constants,types}.ts`, `assessmentDelivery.selectors.ts`, `assessmentRuntime.{preview,selectors}.ts`.
- Workspace: `features/learning/studio/shared/preview/useInstructorModel.ts`, `InstructorPreviewProvider.tsx`, `workspaces/{useConnectedAssessmentWorkspace,useStudyPackWorkspace}.ts`; `features/learning/learner/shared/{LearnerPreviewContext,LearnerPreviewProvider}.tsx`, `features/learning/shared/{MockWorkspaceBoundary,UnifiedMockEnvironment}.tsx` and `assessment/LearnerAssessmentRuntime.tsx`.
- UI: new `features/learning/shared/studyPacks/{StudyPackContext,StudyPackLibrary,StudyPackEditor,PackResourceManager,StudyPackViewer,StudyPackSharing,PublicStudyPackPage}.tsx` and `studyPackShareCache.ts`; entry points in `learner/library/LearnerLibrary.tsx` and `shared/content/QuestionBankWorkspace.tsx`.
- Routes: protected Learning and Studio `study-packs/page.tsx`, public `(study-share)/study-packs/shared/[token]/page.tsx`, `shared/constants/routes/studyPack.routes.ts`; protected layout and root `_components/Providers.tsx`; question-detail route decodes resource IDs once at its boundary.
- Localization: new en/vi/zh `studyPacks.json`, runtime labels in each `importFirst.json`, registration in `i18n/{messages,i18n.types}.ts`. This handoff and the task README are the documentation changes.

The mock model now lives above the protected/public route boundary, keyed to the native account.
Public preview navigation preserves the account workspace; logout/account replacement destroys
private state. New content IDs use an opaque workspace namespace so counter resets cannot collide
with another account's published sources. Existing fixture IDs and canonical references are retained.

## Actual verification

- Domain checks passed: composition/pinning, licensed copy and replay, separate recipient histories, revoke, guest claim and replay/conflict, resource withdrawal, revision-name/body preservation through public transport, stale writes, unsafe URLs, private-exam/institutional guards, archive without bank deletion, and multiple material revisions stored in one canonical record.
- Chromium desktop/mobile passed: actual UTF-8 resource read/download with byte-content check, inert embedded script text, publish/share/guest preview/practice, pinned title after editing, saved references, discard confirmation, public preview return preserving private state, revoke blocking later fetches. No observed AI requests or page errors.
- Anonymous mobile passed: public route without registration, three-question submission, explicit login redirect, one-time claim, private result display and saved revision, claim ticket removed after success.
- Account replacement passed: logout clears private model; another signed-in account creates its own bank/pack, opens the published link and copies it without ID collision or replacement of existing private packs.
- en/vi/zh public practice passed at 375px and 1440px with theme switching and no horizontal overflow or page errors. Desktop/mobile screenshots were inspected.
- A–C regression passed: foundation browser workflows and canonical mixed assessment/save/resume/submit/manual grading/release; existing runtime transition checks also passed, including legacy history and published question/rubric pins.
- Final gates passed: contracts check, typecheck, lint, full formatting check, **87 tooling tests / 10 files**, locale parity (**3,661 keys** with matching placeholders), and production build.
- Bundle budget passed with **0 failures, 38 warnings and 85 routes absent from the existing budget file**. Budgets were not raised. Astryx built-output doctor: **12 pass, 0 warning/failure**; its source-purity check was not performed on compiled output.

Verification scripts/logs/screenshots are temporary `/tmp/trellis-packs-*` and
`/tmp/trellis-study-packs-domain.*` artifacts. No repository feature tests were added under T5.

## Limits and next slice

This is session-scoped mock state. Reload/logout discards private authoring/progress. Explicitly
published, sanitized projections and an explicitly requested claim command ticket use sessionStorage
as a same-browser transport; they are not server authorization, durable attempt storage, cross-tab
synchronization or cross-device sharing. The claim re-evaluates responses; it does not trust a cached
score. Claim receipts are idempotent within the live account workspace.

Material quota counts distinct checksums in the canonical resource model; browser transport caches
have their own storage limits and fail without committing a share mutation when full. Plaintext
validation and mock material lifecycle flags provide no antivirus scanning or external URL health
check. PDF/office/media parsing, file hosting and workbook implementation are unavailable.
Workbook-dependent FR-IPL-PAK-02 remains partial. Social, Study Rooms, media processing and later
studios/games are excluded. Backend repositories, contracts, dependencies, Jira and Confluence were
not changed.

Next implementation slice: **E — Personal Exam Preparation**, composing existing pack, assessment,
practice and progress capabilities; then F supplies workbook/revision references. No E–G feature or
placeholder menu was added here.
