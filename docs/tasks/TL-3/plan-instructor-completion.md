# TL-3 — Instructor UI completion amendment

Jira owner: [TL-3 — [EPIC-02] Course Authoring & Publishing](https://tama-nguyen.atlassian.net/browse/TL-3).
2026-12-03. Owner explicitly authorized all missing Instructor UI after reviewing the scope gaps.
Baseline: `893a06d`. This amendment extends the original thirteen-story mock plan; it does not
claim additional requirements already exist in Jira, create issues or change ticket acceptance.

| Checkpoint                               | User-visible deliverables                                                                                                                                                                             | Ticket relationship and boundary                                                                                                                                                                           |
| ---------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| I7 — Learners and activity               | Scoped roster, profile with progress/results, pending admission review, invitations, cancel/resend, pause/restore learning access; searchable read-only Instructor activity                           | Extends TL-23/37/38 and TL-129/130 concepts. Instructor admission/invitation policy is an owner-requested mock proposal, not approved runtime authorization. Account invitations remain distinct.          |
| I8 — Assessments and five question types | Create/revise single-choice MCQ, multiple-answer MCQ, true/false, short exact-answer and free response; select/pin revisions; student preview; full attempt review and manual score history           | TL-27/91 initially cover two types; owner explicitly extends the mock to five. TL-30/32 scoring presets stay illustrative; no automatic production grading, feedback release or appeal policy is invented. |
| I5 — Documents and lesson withdrawal     | Instructor resource list/detail, sample upload metadata, scan/license review, approve/reject/resubmit, lesson source links; unpublish impact and blocked read/search/AI previews with retained grades | TL-44/64, as originally planned. No real upload, scanning, download or worker actions. Separate current access state from immutable course/grade snapshots.                                                |
| I6 — Integration previews                | Atomic QTI sample staging/import and approved external-tool picker, invalid mapping/trust cases; final cross-flow review                                                                              | TL-60/61. No archive parsing, secret/configuration editor, external launch or claim of standards compliance.                                                                                               |

Execution order is I7 → I8 → I5 → I6, each with a separate passing commit/push. Audit grows with each
checkpoint and records permitted local mutations without answer keys or sensitive payloads. Existing
Instructor revision/grade/version history stays intact. Admin P6 remains deferred.

All screens use the existing Studio shell, Astryx controls, semantic tokens, localized interface
copy in vi/en/zh, 375px responsive layouts and the existing five-state preview frame. Unknown and
out-of-scope details share the unavailable view. Scenario controls remain collapsed and separate.
Each action checks capability, resource scope, expected revision and confirmation in its local
transition, supports failure without dropping input, and avoids repeated pending submissions.
No backend/API/generated contract/auth-token changes. Existing 76 tooling tests plus all FE gates,
production bundle budgets (unchanged), Astryx doctor and browser workflows verify each checkpoint.
All courses are free; no pricing, payment, subscription or upgrade UI is authorized.
T5 remains in force: no new feature test suites.

## Owner-requested extensions — 2026-12-04

The original checkpoints above have passed in the mock implementation; they did not include a
rich text editor or a delivery/session workspace. This additive amendment supersedes only the
assumption that no further Instructor UI was planned:

| Checkpoint                               | Current owning plan/tickets                                              | Status and dependencies                                                                                                                                                                                            |
| ---------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| I10 — Shared rich text authoring         | [TL-141 / RE-0–RE-3](../TL-141/plan-rich-text-authoring.md)              | Mock delivered; existing-course/lesson/assessment instructions, Visual/preview, image edit/alignment, tables/links, validated JSON source; [remaining acceptance](../TL-141/implementation-rich-text-authoring.md) |
| I11 — Assessment delivery and operations | [TL-140 / AO-0–AO-5](../TL-140/plan-instructor-assessment-operations.md) | Mock delivered; TL-142–146 cover settings/audience, participants/sharing, release/corrections, offline reconciliation and insights/activity/archive; reuse TL-27–32, consume TL-141 instead of duplicating editor  |

These are feature additions inside existing contexts, not new backend modules or a second grading
engine. I9 remains the activity work folded into I7. The linked plans own the new detailed scope,
open product policies and phase gates. No point/VIP/payment UI, real proctoring/OCR, raw unsafe HTML,
historical-grade deletion or unapproved app-only capability is included. Learner L2–L5 and deferred
Admin P6 are unchanged. This change updates plans/Jira only, not application source.

2026-12-05 owner priority: Student L0–L1 closed; complete Instructor before Student L2–L5.
I11 scope, chosen presets and verification are recorded in the
[operations implementation](../TL-140/implementation-assessment-operations.md).
