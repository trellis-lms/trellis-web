# TL-3 — [EPIC-02] Course Authoring & Publishing

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3), To Do observed 2026-12-02.
Branch: `feat/TL-3-instructor-mock`. Owner approved implementation, ticket-scoped commits and pushes,
then expanded learner management and assessment UI on 2026-12-03. All courses are free; no payment UI.

**Repository status: all Instructor mock UI checkpoints I0–I8 passed.** No Jira status, production
integration, backend API, generated contract or real authorization changes. Admin P6 stays deferred.

The [completion amendment](plan-instructor-completion.md) is the current execution scope. The
[original plan](../../../../trellis-backend/docs/tasks/TL-3/plan-instructor-mock-ui.md) remains historical
scope and runtime-policy context; its PLAN ONLY/To Do snapshot does not describe implementation now.
I9 activity was delivered together with I7 and extended by later mutations.

| Document                                                              | Purpose/current status                             | Affected areas/contracts                                                              | Commits                                                                    |
| --------------------------------------------------------------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| [Completion amendment](plan-instructor-completion.md)                 | Owner-approved extension and sequence; implemented | Instructor UI only, no contracts                                                      | `1061795`                                                                  |
| [I0 foundation](verification-instructor-foundation.md)                | Passed                                             | Scope/frame, lesson editing, draft retention                                          | `4829663`                                                                  |
| [I1 versions](verification-instructor-versions.md)                    | Passed                                             | Version snapshots, prerequisites, outcomes, preflight                                 | `fbe4dbf`                                                                  |
| [I2 questions](verification-instructor-questions.md)                  | Passed                                             | Revision payloads and assessment references                                           | `f456cc7`                                                                  |
| [I3 teaching groups](verification-instructor-groups.md)               | Passed                                             | Assigned groups, course editions and deadlines                                        | `ff13a5d`                                                                  |
| [I4 grading](verification-instructor-grading.md)                      | Passed                                             | Delegated responses, private feedback, grade history                                  | `3b120a0`                                                                  |
| [I7 learners/activity](verification-instructor-learners.md)           | Passed; I9 activity included                       | Scoped roster/profile/admission/invitation, read-only activity, provider and vi/en/zh | `8eb0cb1`, `f2678c0`, `cc1c511`; organization `b1debe1`, loading `23cfb95` |
| [I8 assessments](verification-instructor-assessments.md)              | Passed                                             | Five question types, assessment drafts/settings/rehearsal, whole-attempt review       | `78f966e`, `763a4a4`, `9bf3c7e`                                            |
| [I5 materials/access](verification-instructor-materials.md)           | Passed                                             | Private resource review, source links, withdrawal overlay and preflight               | `d2244bc`, `25b5fb3`                                                       |
| [I6 integrations/final gate](verification-instructor-integrations.md) | Passed                                             | Atomic package preview, approved lesson tool picker; final build/bundle checks        | `99c81ce`, `61f4d20`                                                       |

New runtime admission/invitation authority, five-type scoring, manual review/release, document
limits/self-approval, QTI subset and LTI launch policy remain proposals or presets. No email/file/tool
service was called. The detailed verification documents distinguish browser checks from source
review and mechanical gates; they do not claim production security or feature-test coverage.
