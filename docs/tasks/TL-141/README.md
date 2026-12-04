# TL-141 — [FE] Rich text authoring for course, lesson and assessment instructions

Jira: [TL-141](https://tama-nguyen.atlassian.net/browse/TL-141), **To Do**, created/read back 2026-12-04.
Parent: [TL-3 — [EPIC-02] Course Authoring & Publishing](https://tama-nguyen.atlassian.net/browse/TL-3).
Repository status: owner-requested plan updated; **editor implementation not started**.

| Document                                                | Purpose/current status                                                                                         | Affected modules/contracts                                                                                                                                              | Relevant commits                                                         |
| ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------ |
| [Rich text authoring plan](plan-rich-text-authoring.md) | Current I10/RE-0–RE-3 plan, shared editor/preview/source-mode requirements, engine/format decisions still open | trellis-web Studio course/lesson/assessment instruction adapters, scoped asset references, document model/renderer, vi/en/zh; no dependency, contract or backend change | Source baseline `f149576`; plan in this change; no implementation commit |

Related: [Instructor completion](../TL-3/plan-instructor-completion.md),
[TL-140 assessment operations](../TL-140/README.md), runtime requirements TL-16/17/18/19/28 and TL-44.
A plain TextArea remains the current source behavior. Prior I0–I8 mock pass status did not include
rich text authoring. Plan creation does not mark any runtime issue Done.
