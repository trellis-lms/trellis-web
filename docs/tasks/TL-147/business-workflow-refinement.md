# TL-147 — Business workflow refinement implementation

Branch: `feat/TL-140-instructor-completion`. Baseline:
`3dfabeeb240af6fbce1bfc7ec17dff6ee57e9009` (the previously pushed Instructor/Student checkpoint).
Approved brief: [Business workflow requirements](business-workflow-requirements.md).

This is the first coherent implementation checkpoint of the nine-phase brief, **not completion of
all nine phases**. The owner authorized commit and push after verification on 2026-12-05. Scope
remains frontend mock UI: no backend, schema, generated contract, dependency, Jira or Confluence
changes. No existing portal was rebuilt.

## Implemented business changes

| Phase                               | This checkpoint                                                                                                                                                                                                                                                                             | Exact remaining work                                                                                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1 — Unified account                 | Authenticated account dropdown, desktop/mobile Learning/Teaching actions, current context, settings/sign-out; mock Learning destination; first-use personal empty state; session/account-bound models; form-exit confirmation                                                               | A real eligibility/age/restriction policy is not implemented; durable/refresh persistence remains runtime work                                                          |
| 2 — Personal/institutional contexts | Personal classes reuse teaching cohorts: create, edit, archive, optional course, learner list, single-use scoped invite codes, pending/accepted/expired/revoked display, acceptance on Learning, member removal with retained former-member history; institutional examples remain separate | Private homework/assessment assignment, class progress and material sharing depend on phases 5–6/9; no connected grading history scenario yet                           |
| 3 — Subjects and banks              | Independent personal/scoped example banks; subject/topic/objective metadata; optional language/skill; subject/topic/difficulty/type filters; existing question create/edit/revisions/keys; subject-aware course creation without mandatory CEFR/HSK for general subjects                    | Bank metadata editing/archiving and a richer taxonomy picker remain refinements; free-text subjects are extensible sample vocabulary                                    |
| 4 — Import and variants             | Existing course-based import/Admin family capabilities retained                                                                                                                                                                                                                             | Implement bank import review for JSON/CSV/XLSX/DOCX/PDF samples, key reconciliation/exception approval and reviewed deterministic/semantic variants                     |
| 5 — Unified delivery                | Existing institutional session operations retained                                                                                                                                                                                                                                          | Extend existing assessment/session sources to independent banks/classes, selected learners, pinned content and private homework without a published course              |
| 6 — Connected attempts/results      | Class membership/invitations now share canonical records across areas                                                                                                                                                                                                                       | Connect assignment → learner attempt/save/submit → teacher grading/release → learner result through the existing assessment/grading models; sanitized learner selectors |
| 7 — Classroom activities            | Existing Exam/Practice behavior retained                                                                                                                                                                                                                                                    | Teacher/self-paced classroom policies, join code, shared responses, hints/help, pause/resume and distributions; preserve official-exam deadlines                        |
| 8 — Adaptive homework               | Existing Learner L2–L5 capabilities retained                                                                                                                                                                                                                                                | Connect objective evidence, guided steps and reviewed equivalent variants to the new homework records; missing evidence must remain unknown                             |
| 9 — Materials/storage               | Existing material lifecycle retained                                                                                                                                                                                                                                                        | Class/assignment sharing, quotas/file-size/type errors and honest upload/scan/download samples with one canonical material record                                       |

The current account's Teaching model begins empty. Institutional fixture personas are behind
**Preview scenarios**, not account role controls. Selecting an example context retains the separate
personal model. Mode links never mutate tokens, user IDs or global roles. The same authenticated
name is used in normal Learning/Teaching headers; a different learner identity is an explicit developer
scenario for invitation acceptance, not a second login or automatic self-enrollment.

The existing question bank array and validation/revision transitions remain authoritative. New bank
metadata supplies ownership/scope and optional course association. CEFR/HSK-related course fields
remain available for language study. Personal teaching does not acquire public publication authority.

## Existing capabilities reused and source map

| Area / routes                                                      | Main source changes                                                                                                                                                                                                                                           |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| All protected mock routes                                          | [Authenticated layout](../../../src/app/[locale]/%28protected%29/layout.tsx), [lazy shared workspace](../../../src/features/learning/shared/UnifiedMockWorkspace.tsx), [navigation protection](../../../src/features/learning/shared/WorkspaceNavigation.tsx) |
| Shell on `/studio`, `/learner-preview` and existing Learning pages | [Account menu](../../../src/features/learning/shell/LearningAccountMenu.tsx), [mode links](../../../src/features/learning/shell/LearningModeLinks.tsx), existing shell/mobile navigation; vi/en/zh `teaching` namespace                                       |
| `/studio`                                                          | [Personal welcome](../../../src/features/learning/studio/course/PersonalTeachingWelcome.tsx), existing course dashboard/empty state                                                                                                                           |
| `/studio/cohorts` and `/studio/cohorts/[id]`                       | Existing group page/model plus [class transitions](../../../src/entities/instructor/groups/personalClass.preview.ts), class editor/management components                                                                                                      |
| `/learner-preview`                                                 | [Class enrollment](../../../src/features/learning/learner/courses/PersonalClassEnrollment.tsx), existing learner home/provider                                                                                                                                |
| `/studio/question-bank`, `/new`, `/[id]`                           | Existing bank/editor/detail/views and [bank metadata transitions](../../../src/entities/instructor/questions/questionBank.preview.ts); existing payload validation and sealed revisions                                                                       |
| `/studio/courses/new`, `/studio/courses/[slug]`                    | Existing course form/create transition, optional subject/language metadata and conditional level fields                                                                                                                                                       |

No new URL or fake production API was added. Capability transitions stay in entities and existing
workspace hooks. Providers only compose state and delegate commands. Account menu and mock models
load dynamically; bundle budgets were not increased.

## Connected workflows demonstrated

- Create a private class with **no course or organization**, generate a code, switch to Learning,
  explicitly preview a distinct eligible learner, accept the code, return to Teaching and see the
  same member and accepted invitation. Remove the member and retain the former-member entry.
- Pending, revoked and expired invitations; archive becomes read-only and disables new invitations.
  Invitation time travel is isolated in developer controls and does not change exam deadlines.
- Create a Mathematics bank and a valid keyed question without any course; switch modes and retain
  both; create a Mathematics course without a language framework.
- Unsaved course form: stay keeps inputs; discard continues to Learning. The auth token is unchanged.
- Sign out and sign in as another mock account: the previous account's personal class is absent.
- A personal context's direct institutional cohort URL shows unavailable. This is a mock check,
  not evidence of production authorization or the full examination-integrity scenario.

## Verification

Verified 2026-12-05 on the final application source:

- Passed: `contracts:check`, TypeScript, zero-warning ESLint, Prettier, production build and bundle budget.
- Existing Vitest tooling: **10 files, 87 tests passed**. No new feature-test suite was introduced.
- Locale parity: **3,375 keys/placeholders** in English, Vietnamese and Chinese.
- Bundle budget: **2 within budget, 38 soft warnings, 0 hard failures, 82 unbudgeted existing routes**.
  No limit was raised and no route was added. Lazy model/account-menu boundaries removed the initial
  bundle regression found during this checkpoint.
- Browser: class creation/invitation acceptance by a distinct sample learner, round-trip membership,
  retained former member, pending/revoked/expired invitations, archive read-only, independent Math
  bank/question, retained question after mode switch and Math course without language levels passed.
- Browser guards: unsaved form stay/discard, unchanged auth token on mode switch, cleared private
  state after sign-out/account change and unavailable institutional cohort in personal context passed.
- Browser UX: 375px viewport stayed 375px wide; menu keyboard open/Escape/focus return, dark theme,
  Vietnamese and Chinese menus/onboarding passed. No page errors in the exercised scenarios.
- Institutional regression smoke: nine original bank questions and the original open exam session
  with three participants remained visible in the explicit example context, with no page error.
- Astryx Studio doctor: **12 pass, 1 source-composition warning, 0 failures**. This is not a claim
  that every source-composition recommendation or all existing workflows were exhaustively checked.

Browser checks used temporary Playwright scripts outside the repository and real UI controls on the
local mock server. Full A–I acceptance and production security remain unverified.

## Limitations and next continuation

Committed mock records survive Learning/Teaching navigation within the authenticated layout, not
full reloads, signing out or a locale-layout remount. New-account initialization clears private state.
Existing lesson/question drafts remain in their workspace providers; the course creation form has
explicit discard confirmation. Cross-context developer switches clear editor workspaces intentionally.

Legacy learner practice/history fixtures still exist separately from the new class records. There is
**no connected homework/attempt/grading/result lifecycle yet**. The import/homework welcome entries
lead to the existing capabilities, which retain course prerequisites until phases 4–5 extend them.
No arbitrary document parsing, AI generation, real-time service, upload/storage service or production
security is claimed. Full acceptance A–I remains incomplete.

The sample signed-in accounts are treated as eligible; no real-user age or eligibility decision is
made by this mock. Before real rollout, resolve account/teaching restrictions, OIDC parity, minor/guardian eligibility,
privacy, institutional revocation and active-exam candidate/author conflicts. UI mode is never an
authorization credential. A learner cannot accept the invitation to their own class in this mock.

Continue with **phase 4**, using the existing bank/editor/import model: review supported source
fixtures and reconcile keys before approved rows enter the bank; then freeze reviewed variants when
assigned. Phase 5 must extend `AssessmentSession` and its source selectors rather than create a second
homework engine. Phase 6 must bind learner-safe records to those exact sessions and grading records.
Only then proceed to classroom/adaptive/material workflows and full A–I acceptance.

Jira mapping (no external updates): TL-147 owns account/context/class membership; TL-16/TL-21 own
subject-aware courses/banks; TL-37/TL-38 retain institutional cohorts/assignments; TL-149/TL-150/TL-154
cover import/variants; TL-140–146/TL-151 delivery; TL-152 classroom; TL-153 adaptive learning; TL-148
materials/storage. Mock checkpoints do not complete runtime Jira stories.
