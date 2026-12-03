# TL-3 — [EPIC-02] Course Authoring & Publishing

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3), To Do observed 2026-12-02.
The owner authorized Instructor mock phases after Admin P5, including passing phase commits/pushes.
No runtime integration or Jira status change is implied. Admin P6 is deferred.

Branch: `feat/TL-3-instructor-mock`. Execution baseline: account correction `bc82cc4`, following
Admin P5 `166abcc` and shell correction `a7a6c95`.
Canonical scope and dependencies: [Instructor plan](../../../../trellis-backend/docs/tasks/TL-3/plan-instructor-mock-ui.md).

| Document                                                 | Purpose/current status                                                                                            | Affected areas                                                                                                                         | Relevant commits                    |
| -------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| [I3 verification](verification-instructor-groups.md)     | Scoped teaching groups and course/version assignments with deadline exceptions and independent notification state | Instructor group model/provider, Studio routes/forms/nav, timezone formatting and vi/en/zh; no contracts                               | Parent `f456cc7`; I3 in this change |
| [I2 verification](verification-instructor-questions.md)  | Revision payloads, question authoring, history/compare and explicit assessment selection                          | Instructor question model/provider, Studio bank/detail/new/assessment, I1 preflight, vi/en/zh; no contracts                            | `f456cc7` (pushed)                  |
| [I1 verification](verification-instructor-versions.md)   | Immutable published snapshots, separate drafts, prerequisite and outcome validation, publish preflight            | Instructor version model/provider, Studio course/versions/publish, vi/en/zh; no contracts                                              | `fbe4dbf` (pushed)                  |
| [I0 verification](verification-instructor-foundation.md) | Scoped session fixture, correct selected-lesson editing, draft retention and passing foundation checkpoint        | Instructor entity/provider, Studio layout/course list/editor, query-owned header identity, responsive frame and vi/en/zh; no contracts | `4829663` (pushed)                  |

| Phase | Scope                                                                   | Repository status                      |
| ----- | ----------------------------------------------------------------------- | -------------------------------------- |
| I0    | Linked course/lesson fixtures, scope presets, local drafts and frame    | Passed and pushed                      |
| I1    | Course versions, prerequisites, learning outcomes and publish preflight | Passed and pushed                      |
| I2    | Revisioned question authoring                                           | Passed and pushed                      |
| I3    | Teaching groups and course assignment                                   | Implemented; checkpoint in this change |
| I4    | Delegated submissions and grading                                       | Planned                                |
| I5    | Document review and safe unpublish/access lifecycle                     | Planned                                |
| I6    | QTI/LTI previews and cross-flow review                                  | Planned                                |

I0 is a foundation checkpoint. It does not mark the thirteen Instructor stories Done.

Owner authorized I3 after the I2 checkpoint. I4 is next; I4–I6 remain planned and Admin P6 stays deferred.
