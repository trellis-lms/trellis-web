# TL-147 — Personal preparation checkpoint

2026-12-05. Branch: `feat/TL-140-instructor-completion`. Baseline: `d697ed3` plus the
previously verified, uncommitted Study Packs slice. The owner requested an interim commit and
push of the current D/E work. This document records that checkpoint, not production readiness
or final closure of every E acceptance case. F–G are not implemented.

## Implemented scope

| IDs                    | Current behavior                                                                                                                                                                                                                                                                                            |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-IPL-PRE-01–02       | Course-free exam goals with pinned pack/bank revisions, local exam time/IANA zone, daily availability, per-item estimate, review reserve, optional format/target; invalid/past/DST-ambiguous dates are rejected. Capacity and shortfall expose the assumptions.                                             |
| FR-IPL-PRE-03–04       | Dated tasks extend the existing `studySessions` collection. Replanning retains completed/interrupted work, avoids silent overbooking and reports unscheduled work. Start/pause/resume/finish records active time and item-level manual or submitted completion. Unsaved answer drafts survive pause/resume. |
| FR-IPL-PRE-05–07       | Exclusive coverage counts, insufficient-evidence state, objective accuracy separate from confidence/manual completion, reproducible grouped mock papers and canonical retake history, personal Today/deadline/resume view in existing navigation.                                                           |
| FR-IPL-REC-01–02       | Personal term/definition, concept, hidden-span and ordered recall authoring in the existing library; immutable content revisions separated from scheduling revisions; existing rating log/algorithm uses an injected shared personal clock and idempotent review IDs.                                       |
| FR-IPL-REC-03–05,07–08 | Optional confidence before disclosure; disclosed-response mistake index, private notes/tags/status, immediate retry versus delayed reassessment, reasoned suggestions/configurable quotas, personalization-off fallback and private-evidence deletion. Completed manual work is not mastery evidence.       |
| FR-IPL-REC-06          | Author-reviewed families link exact existing question revisions; eligible alternatives support explicit practice and distinguish delayed transfer from same-question recovery. No semantic variant generation.                                                                                              |

No second bank, grading engine or attempt store was added. Personal deliveries use the canonical
assessment runtime and are excluded from instructor session access and official grades. Study
Packs D remains as documented in the indexed handoff; workbook-dependent PAK-02 is still partial.

## Changed owners

- `entities/learning/personalization/examPrep.*`: goals, source/access checks, dates, scheduling,
  evidence/coverage, frozen practice selection and typed transitions. Existing personalization and
  `LearnerPreviewModel.studySessions` now compose dated tasks with legacy course sessions.
- `entities/learning/library/recallAuthoring.*`, existing `flashcard.*` and `practiceLibrary.*`:
  personal recall/content revisions, clocked review receipts and deletion.
- Existing assessment definition/delivery/runtime types, selectors and transitions; neutral
  `assessmentPractice.preview.ts`; existing instructor session projections and review-attempt type.
  `instructor/questions/questionFamily.*` owns reviewed family metadata.
- `features/learning/shared/personalPrep/*`, `usePersonalPrepWorkspace.ts`, learner/instructor
  provider/context composition; existing Study Plan, home, library, review, question bank and runtime
  surfaces. No second calendar route. Existing language/course views remain available.
- New en/vi/zh `personalPrep.json`, namespace registration and relevant library/runtime labels.
  This checkpoint and the task README update the implementation index.

## Actual verification

- Domain checks passed: 250 items × 1 min, 10 × 45 min, 135 min reserve, 315 min new capacity;
  no overbooking, past/DST validation, command replay/conflict, 900 active seconds across
  pause/resume, same canonical attempt, required item completion, 250 exclusive coverage entries,
  missed-day replanning preserving completed IDs and shortage reporting.
- Further domain checks passed: repeated wrong-response history, immediate correct not marking
  delayed recovery, 24-hour reassessment, approved transfer, grouped deterministic selection,
  shortage/retries/history, all four recall formats, actual-clock review replay/conflict,
  stable content pins, private deletion including note receipts, shared-goal revocation,
  teacher denial of private session access and later master revisions preserving goal pins.
- Chromium passed the real 250-question import → personal plan → save/pause/navigate/resume →
  submit/finish → mistake → immediate/delayed retry → mock/retake journey at desktop and 375px,
  including unsaved draft retention during pause. No observed AI requests or page errors.
- vi/zh browser journeys passed: actual hidden recall authoring/rating, pack pinning, personal goal,
  manual task completion without an accuracy/mastery claim, 375px layout and theme switching.
  Reviewed-family authoring in the existing bank also passed at 375px.
- Pause no longer remounts the answer form: the runtime generation excludes task/learner revisions, so unsaved drafts survive pause/resume. The save/pause/navigate/resume journey passed again after this fix.
- Final gate after the fix: `contracts:check`, `typecheck`, `lint`, `format:check`, `npm test` (87) and `i18n:check` passed. The production build, budget check and Astryx doctor last passed before this fix with identical sources; they were not rerun.

Verification harnesses are temporary `/tmp/trellis-prep-*` artifacts; no repository feature test
suite was added under T5. Backend, generated contracts, dependencies, Jira and Confluence are unchanged.

## Remaining work and limits

This is an interim frontend mock checkpoint. Private state is session-local, public sharing remains
the D same-browser transport, and neither actor checks nor the browser clock provide server security
or persistence. Timing/workload values are explicit estimates; capacity is per goal. Self-ratings
are not objective mastery evidence. PDFs, office/media processing, image occlusion, semantic variants,
workbooks and external calendar integration are unavailable.

Continue E verification before moving to F: review note-draft navigation guards, upfront validation
of scheduled mock-exam eligibility, and multi-goal capacity behavior. Shared-pack alternative-family
transport and shared-recall rating UX need a separate scoped follow-up; no implicit licensing or
copy rights are inferred. Preserve the verified flows and current canonical stores when continuing.
