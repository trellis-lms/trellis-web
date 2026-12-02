# TL-9 — [EPIC-08] Practice, Personalization & Analytics

Jira: [TL-9](https://tama-nguyen.atlassian.net/browse/TL-9), To Do observed 2026-12-02.
The owner requested the human Chat rebuild after Admin P4 and before Admin P5.
This is an owner-requested UI extension; no human messaging story was found in the focused Jira
search, and this checkpoint does not change Jira scope or status. General Learner Portal work
and AI Tutor remain separate plans.

Canonical planning: [backend task index](../../../../trellis-backend/docs/tasks/TL-9/README.md)
and [Chat plan](../../../../trellis-backend/docs/tasks/TL-9/plan-messaging-mock-ui.md).
Branch: `feat/TL-9-messaging-mock`. Parent: Admin P4 `d1f5c1c`.

| Document                                            | Purpose/status                                                                                        | Affected areas                                                                                                                                                            | Relevant commits                                     |
| --------------------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [Chat verification](verification-messaging-mock.md) | Current human messaging mock and owner-requested compact/mobile corrections; review and gate evidence | messaging entity/UI, existing protected learn/messages route, LearningShell mobile drawer, selected Astryx locale table, vi/en/zh and bundled fixture media; no contracts | Parent `d1f5c1c`; Chat implementation in this change |

Sequence: Admin P4 → Chat C0–C3 → Admin P5. Other learner phases remain plan only.
