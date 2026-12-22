# TL-3 — [EPIC-02] Course Authoring & Publishing

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3), To Do observed 2026-12-02.
Branch: `feat/TL-3-instructor-mock`. Owner approved implementation, ticket-scoped commits and pushes,
then expanded learner management and assessment UI on 2026-12-03. All courses are free; no payment UI.

**Repository status: original Instructor mock UI checkpoints I0–I8 passed; I10 rich authoring delivered; I11 AO-0–AO-5 mock UI delivered.** No Jira status, production
integration, backend API, generated contract or real authorization changes. Admin P6 stays deferred.

The [completion amendment](plan-instructor-completion.md) is the current execution scope. The
[original plan](../../../../trellis-backend/docs/tasks/TL-3/plan-instructor-mock-ui.md) remains historical
scope and runtime-policy context; its PLAN ONLY/To Do snapshot does not describe implementation now.
I9 activity was delivered together with I7 and extended by later mutations.

| Document                                                                        | Purpose/current status                                                                              | Affected areas/contracts                                                                                           | Commits                                                                    |
| ------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------- |
| [Completion amendment](plan-instructor-completion.md)                           | Original checkpoints delivered; I10 and I11 mock capabilities delivered                             | Instructor UI only, no contracts                                                                                   | `ca410ef`                                                                  |
| [I0 foundation](verification-instructor-foundation.md)                          | Passed                                                                                              | Scope/frame, lesson editing, draft retention                                                                       | `ede061f`                                                                  |
| [I1 versions](verification-instructor-versions.md)                              | Passed                                                                                              | Version snapshots, prerequisites, outcomes, preflight                                                              | `20d25a1`                                                                  |
| [I2 questions](verification-instructor-questions.md)                            | Passed                                                                                              | Revision payloads and assessment references                                                                        | `f7a0249`                                                                  |
| [I3 teaching groups](verification-instructor-groups.md)                         | Passed                                                                                              | Assigned groups, course editions and deadlines                                                                     | `ee71906`                                                                  |
| [I4 grading](verification-instructor-grading.md)                                | Passed                                                                                              | Delegated responses, private feedback, grade history                                                               | `893a06d`                                                                  |
| [I7 learners/activity](verification-instructor-learners.md)                     | Passed; I9 activity included                                                                        | Scoped roster/profile/admission/invitation, read-only activity, provider and vi/en/zh                              | `68b7b80`, `7139a81`, `71f0fb7`; organization `436917d`, loading `4383d73` |
| [I8 assessments](verification-instructor-assessments.md)                        | Passed                                                                                              | Five question types, assessment drafts/settings/rehearsal, whole-attempt review                                    | `6db728f`, `00c74c6`, `23121d3`                                            |
| [I5 materials/access](verification-instructor-materials.md)                     | Passed                                                                                              | Private resource review, source links, withdrawal overlay and preflight                                            | `90d0370`, `b92586a`                                                       |
| [I6 integrations/final gate](verification-instructor-integrations.md)           | Passed                                                                                              | Atomic package preview, approved lesson tool picker; final build/bundle checks                                     | `0e1dc4d`, `9ed44c5`                                                       |
| [I10 rich text editor](../TL-141/plan-rich-text-authoring.md)                   | Mock delivered — [evidence and integration limits](../TL-141/implementation-rich-text-authoring.md) | Shared course/lesson/assessment-instruction editor, preview, media/source rules; no contracts yet                  | Source baseline `f149576`; plan in this change                             |
| [I11 assessment operations](../TL-140/plan-instructor-assessment-operations.md) | Mock delivered — TL-140 and subtasks TL-142–146                                                     | Delivery settings/audience, roster/sharing, result release/corrections, offline staging, insights/activity/archive | Source baseline `f149576`; assessment plan `cf7caef`                       |

New runtime admission/invitation authority, five-type scoring, manual review/release, document
limits/self-approval, QTI subset and LTI launch policy remain proposals or presets. No email/file/tool
service was called. The detailed verification documents distinguish browser checks from source
review and mechanical gates; they do not claim production security or feature-test coverage.

Owner amendment 2026-12-04: the linked I10/I11 plans extend this index; the original plan and
completion amendment retain their historical scope. Jira creation and updates for these new
features are now explicitly authorized by the owner. TL-141 belongs to TL-3; TL-140 belongs to
TL-5 and is cross-indexed here because it is an Instructor workspace. No existing runtime story
was moved or marked Done. All courses stay free. Learner L0–L1 passed; L2–L5 stay planned.

Owner sequencing confirmed 2026-12-05: Student L0–L1 is closed; L2–L5 stays planned.
Instructor I10/I11 is completed within its documented mock subset. See the
[current I11 implementation and verification](../TL-140/implementation-assessment-operations.md).
Completion baseline `e2b841b`; this change contains AO-2–AO-5 and configuration refinements.

**2026-12-22 — historical.** Courses are retired from the product (TL-203 D1): the course, version, course assignment and course exam screens recorded here were removed from the learner and teacher areas (`2b3b8c6`). Current plan: [TL-203](../TL-203/business-flows-plan.md).
