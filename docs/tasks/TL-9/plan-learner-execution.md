# TL-9 — Learner mock UI execution

Jira: [TL-9 — [EPIC-08] Practice, Personalization & Analytics](https://tama-nguyen.atlassian.net/browse/TL-9).
Verified 2026-12-04: To Do. Owner authorized Learner implementation after pushing the Instructor
history-message update. One branch, `feat/TL-9-learner-mock`, holds the Learner checkpoints; no branch
per phase. Baseline: Instructor `6ee5b79`, with unchanged production source from its verified UI.

The [original Learner plan](../../../../trellis-backend/docs/tasks/TL-9/plan-learner-mock-ui.md) defines
scope and open policies. This execution note supersedes its PLAN ONLY instruction for implementation;
it does not change Jira requirements or imply runtime approval. Human messaging remains separate.

| Phase | Deliverable                                                                                                                                       | Status                          |
| ----- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| L0    | Shared LearningShell with scoped preview navigation; typed learner/enrollment/course/lesson/source graph, privacy defaults, reset and five states | Pass — 2026-12-04               |
| L1    | Personal vocabulary/grammar library, due list, reveal/rating sessions, append-only scheduling history                                             | Pass — TL-50/51, 2026-12-04     |
| L2    | Next-lesson reasons, fallback study path and uncertain skill evidence; official results separate                                                  | Pass — 2026-12-05 — TL-53/54/55 |
| L3    | Lesson-scoped Tutor examples, sources/history, refusal/quota/failure and reports                                                                  | Pass — 2026-12-05 — TL-46/47    |
| L4    | Pronunciation sample workflow, consent, evidence/feedback, retry and device/error states                                                          | Pass — 2026-12-05 — TL-58/59    |
| L5    | Preferences, personal privacy-request samples and complete route/state review                                                                     | Pass — 2026-12-05 — TL-62       |

All preview routes live under `/learner-preview` in the existing protected group and are available
only with auth mocking enabled. Existing `/learn`, real catalog, Studio and account compositions
remain separate. New-only navigation is inert until a route works. Every dynamic detail validates
actual IDs and ownership; expired/revoked access is unavailable. Source availability is rechecked
before presenting content or excerpts. No Instructor answer-key fixture is imported.

Use Astryx controls, semantic tokens and the existing right-side mobile Menu. Phone widths, long
identities, dark mode and vi/en/zh are checked in each phase. No pricing, payment or upgrades: every
course is free. No new API/handler/generated DTO, backend change, real AI, microphone, upload,
message delivery, privacy fulfillment or official-grade/completion mutation. Sample algorithms and
retention rules are review presets. Data stays in memory, never browser storage.

Commit each passing behavior with its Jira code and keep tooling tests under T5; no feature tests
unless the owner separately asks. Run all FE pre-push gates and unchanged bundle budgets, inspect
browser workflows, then update the task index/evidence. No Jira writes are authorized.

Owner follow-ups: account visual refinement `b9aad8e` is separate from Learner (`TL-124`).
On 2026-12-04 the owner also identified the missing Instructor rich-text authoring surface; the
current lesson/course descriptions use plain TextArea. Track its implementation separately from
Learner practice and preserve Instructor draft/version save behavior.

## Owner sequencing — 2026-12-05

L0–L1 is closed at the existing verified mock checkpoint. Complete Instructor configuration/I11
before beginning L2–L5 or connecting Student assessment delivery. This amendment authorizes no
new Student functionality and does not change runtime Jira status.

## Owner authorization — Student completion, 2026-12-05

The owner now authorizes L2–L5 mock UI implementation, with complete interactions and consistency
with Instructor features. This supersedes the previous sequencing hold. At the owner's explicit
request, continue on `codex/TL-140-instructor-completion` rather than creating more branches.
Source organization is committed as `3c2f823`; the working tree was clean before Student work.

Jira re-read 2026-12-05: TL-9, TL-46/47, TL-53/54/55, TL-58/59 and TL-62 remain To Do with the
same exact titles/parents as the original plan. No Jira writes or runtime completion are implied.
Implement L2 recommendations/planning/evidence, L3 scoped Tutor/citations/reports, L4 simulated
pronunciation/feedback and L5 preferences/privacy requests. Reuse learner access/source checks,
pinned editions and prerequisite rules; keep Instructor publication, manual result release,
official grades and historical corrections authoritative. No active-assessment keys, hidden
cross-provider imports, real AI/audio/privacy fulfillment or feature tests.

Current completion coverage and verification: [Student L2–L5 record](implementation-student-completion.md).
The scoped Tutor and pronunciation history detail routes use session records; a reload correctly
returns unavailable for records created only in that prior session. Privacy detail follows the
original `/settings/privacy/requests/[requestId]` route map. No real Student examination connection
is implied by the practice phases.
