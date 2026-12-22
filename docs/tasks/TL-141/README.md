# TL-141 — [FE] Rich text authoring for course, lesson and assessment instructions

Jira: [TL-141](https://tama-nguyen.atlassian.net/browse/TL-141), **To Do**, created/read back 2026-12-04.
Parent: [TL-3 — [EPIC-02] Course Authoring & Publishing](https://tama-nguyen.atlassian.net/browse/TL-3).
Repository status: **I10 mock UI completed for the documented JSON/approved-media subset**; format/media decisions and verification limits are recorded below.

| Document                                                           | Purpose/current status                                                                                                                   | Affected modules/contracts                                                                                                                                                             | Relevant commits                                                          |
| ------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Rich text authoring plan](plan-rich-text-authoring.md)            | Current I10/RE-0–RE-3 plan, shared editor/preview/source-mode requirements, engine/format decision recorded in implementation checkpoint | trellis-web Studio course/lesson/assessment instruction adapters, scoped asset references, document model/renderer, vi/en/zh; Tiptap dependencies added; no contract or backend change | Source baseline `f149576`; plans `64f5f14`; implementation in this change |
| [Implementation checkpoint](implementation-rich-text-authoring.md) | Current engine/format decision, provider ownership, browser evidence and remaining acceptance                                            | Shared editor, Instructor adapters/provider, vi/en/zh; no API changes                                                                                                                  | Initial `7271089`; completion in this change                              |

Related: [Instructor completion](../TL-3/plan-instructor-completion.md),
[TL-140 assessment operations](../TL-140/README.md), runtime requirements TL-16/17/18/19/28 and TL-44.
Existing-course overview, lesson description and assessment instructions now use the shared rich editor.
Course creation, legacy read-only details, rehearsal and independent learner instruction rendering now share the document model. This does not mark Jira Done.

Current completion validation and shared bundle optimization: [TL-140 gate record](../TL-140/README.md).
Engine/adapters `7f4bfa8`; completion integration is cross-indexed there. Jira remains To Do
(re-read 2026-12-05); no runtime story is closed by this mock.

**2026-12-22 — historical.** Course and lesson editing was removed with courses (TL-203 D1); only the parts of the shared editor used by exam and round instructions remain in the product.
