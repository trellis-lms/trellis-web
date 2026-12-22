# TL-9 — [EPIC-08] Practice, Personalization & Analytics

Jira: [TL-9](https://tama-nguyen.atlassian.net/browse/TL-9), To Do rechecked 2026-12-04.
The owner requested the human Chat rebuild after Admin P4 and before Admin P5.
This is an owner-requested UI extension; no human messaging story was found in the focused Jira
search, and this checkpoint does not change Jira scope or status. General Learner Portal work
and AI Tutor remain separate plans.

Canonical planning: [backend task index](../../../../trellis-backend/docs/tasks/TL-9/README.md)
and [Chat plan](../../../../trellis-backend/docs/tasks/TL-9/plan-messaging-mock-ui.md).
Branch: `feat/TL-9-messaging-mock`. Parent: Admin P4 `d1f5c1c`.

| Document                                            | Purpose/status                                                                                        | Affected areas                                                                                                                                                            | Relevant commits                 |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------- |
| [Chat verification](verification-messaging-mock.md) | Current human messaging mock and owner-requested compact/mobile corrections; review and gate evidence | messaging entity/UI, existing protected learn/messages route, LearningShell mobile drawer, selected Astryx locale table, vi/en/zh and bundled fixture media; no contracts | Parent `d1f5c1c`; Chat `9b038d1` |

Sequence: Admin P4 → Chat C0–C3 → Admin P5. Other learner phases remain plan only.

## Learner implementation — owner authorized 2026-12-04

Current branch: `feat/TL-9-learner-mock`, baseline `6ee5b79`. Human Chat is complete and remains separate.

| Document                                       | Purpose/current status                                         | Affected areas/contracts                                                                             | Commits                                                                 |
| ---------------------------------------------- | -------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------- |
| [Learner execution](plan-learner-execution.md) | Current implementation sequence; L0–L5 mock checkpoints passed | Learner preview routes, LearningShell navigation, typed course/source/privacy fixtures; no contracts | Parent `6ee5b79`; L0 `21d3ee2`; library `2e24aa1`; TL-51 in this change |

| [Learner verification](verification-learner-mock.md) | Current L0/L1 evidence and mock boundaries | Protected learner preview, scoped fixtures, shared navigation and vi/en/zh; no contracts | L0 `21d3ee2`; TL-50 `2e24aa1`; TL-51 in this change |

The original Learner plan-only status is historical. No Jira status or runtime scope changed.

2026-12-05: owner explicitly closed L0–L1 and prioritized Instructor completion; do not start L2–L5
as part of that work. Browser smoke rechecked library and review entry/unrevealed-card state;
full L0/L1 evidence remains in [verification](verification-learner-mock.md). No Student source changed.
Cross-workspace production gates for this checkpoint are recorded under [TL-140](../TL-140/README.md).

2026-12-05 owner amendment: L2–L5 mock implementation is now authorized after Instructor completion.
The owner explicitly requested the existing `codex/TL-140-instructor-completion` branch. See the
[current execution amendment](plan-learner-execution.md#owner-authorization--student-completion-2026-12-05).
Jira scope/status remains unchanged; Instructor release/access semantics remain authoritative.

| Document                                                   | Purpose/current status                                                                  | Affected modules/contracts                                                                                                                 | Relevant commits                              |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------- |
| [Student completion](implementation-student-completion.md) | L2–L5 mock delivered; Instructor consistency boundaries and browser/mechanical evidence | Learner personalization/Tutor/pronunciation/privacy entities and UI, preview routes, shared action hook, vi/en/zh; no backend or contracts | Baseline `3c2f823`; completion in this change |

**2026-12-22 — historical.** The student extras recorded here were removed (TL-203 D3, `2b3b8c6`) and messaging is hidden until after go-live (`df2dc69`). `/learn/practice` now means "Ôn bài", a student's own question sets. Current plan: [TL-203](../TL-203/business-flows-plan.md).
