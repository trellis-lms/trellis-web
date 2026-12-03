# TL-3 — [EPIC-02] Course Authoring & Publishing

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3), To Do observed 2026-12-02.
The owner authorized Instructor mock phases after Admin P5, including passing phase commits/pushes.
No runtime integration or Jira status change is implied. Admin P6 is deferred.

Branch: `feat/TL-3-instructor-mock`. Execution baseline: account correction `bc82cc4`, following
Admin P5 `166abcc` and shell correction `a7a6c95`.
Canonical scope and dependencies: [Instructor plan](../../../../trellis-backend/docs/tasks/TL-3/plan-instructor-mock-ui.md).

| Document                                                 | Purpose/current status                                                                                            | Affected areas                                                                                                                         | Relevant commits   |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ------------------ |
| [I4 verification](verification-instructor-grading.md)    | Scoped delegated submissions, private feedback drafts and append-only rubric grading; passing checkpoint          | Instructor submission/rubric model/provider, Studio queue/detail/dialog and vi/en/zh; no contracts                                     | `3b120a0` (pushed) |
| [I3 verification](verification-instructor-groups.md)     | Scoped teaching groups and course/version assignments with deadline exceptions and independent notification state | Instructor group model/provider, Studio routes/forms/nav, timezone formatting and vi/en/zh; no contracts                               | `ff13a5d` (pushed) |
| [I2 verification](verification-instructor-questions.md)  | Revision payloads, question authoring, history/compare and explicit assessment selection                          | Instructor question model/provider, Studio bank/detail/new/assessment, I1 preflight, vi/en/zh; no contracts                            | `f456cc7` (pushed) |
| [I1 verification](verification-instructor-versions.md)   | Immutable published snapshots, separate drafts, prerequisite and outcome validation, publish preflight            | Instructor version model/provider, Studio course/versions/publish, vi/en/zh; no contracts                                              | `fbe4dbf` (pushed) |
| [I0 verification](verification-instructor-foundation.md) | Scoped session fixture, correct selected-lesson editing, draft retention and passing foundation checkpoint        | Instructor entity/provider, Studio layout/course list/editor, query-owned header identity, responsive frame and vi/en/zh; no contracts | `4829663` (pushed) |

| Phase | Scope                                                                   | Repository status |
| ----- | ----------------------------------------------------------------------- | ----------------- |
| I0    | Linked course/lesson fixtures, scope presets, local drafts and frame    | Passed and pushed |
| I1    | Course versions, prerequisites, learning outcomes and publish preflight | Passed and pushed |
| I2    | Revisioned question authoring                                           | Passed and pushed |
| I3    | Teaching groups and course assignment                                   | Passed and pushed |
| I4    | Delegated submissions and grading                                       | Passed and pushed |
| I5    | Document review and safe unpublish/access lifecycle                     | Planned           |
| I6    | QTI/LTI previews and cross-flow review                                  | Planned           |

I0 is a foundation checkpoint. It does not mark the thirteen Instructor stories Done.

Owner authorized continuation after each passing Instructor checkpoint. I5 is next; I5–I6 remain
planned and Admin P6 stays deferred.

Owner scope amendment: [Instructor UI completion](plan-instructor-completion.md). This is the current execution plan for remaining UI; original I5/I6 scope is retained and extended with I7/I8.

| Completion document                                                   | Purpose/status                                    | Affected areas                                                                  | Commits                                                                    |
| --------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Completion amendment](plan-instructor-completion.md)                 | Current owner-approved scope and sequence         | Instructor UI only; original I5/I6 retained                                     | This documentation change                                                  |
| [Learners/activity verification](verification-instructor-learners.md) | I7 passed; learner management and scoped activity | Instructor model/provider, learner/profile/activity routes, shell nav, vi/en/zh | `8eb0cb1`, `f2678c0`, `cc1c511`; organization `b1debe1`, context `23cfb95` |

I7 is complete. I8 (five question types and full assessment review) passed. All courses remain free; payment UI is explicitly excluded by the owner.

| [Assessments verification](verification-instructor-assessments.md) | I8 passed; five question types, catalog/settings/rehearsal and full attempt review | Instructor questions/attempt fixtures, course draft settings, Studio catalog/preview/review, vi/en/zh | `78f966e`, `763a4a4`, `9bf3c7e` |

I5 document review and lesson withdrawal are next; original I6 integration previews remain planned.

| [Materials verification](verification-instructor-materials.md) | I5 passed; private document review and selected-lesson withdrawal | Instructor document/access model, resource routes, course source/preflight and vi/en/zh | `d2244bc`, `25b5fb3` |

I5 passed. I6 integration previews remain planned.
