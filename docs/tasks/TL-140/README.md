# TL-140 — [FE] Instructor assessment delivery and exam operations

Jira: [TL-140](https://tama-nguyen.atlassian.net/browse/TL-140), **To Do**, created/read back 2026-12-04.
Parent: [TL-5 — [EPIC-04] Assessment & Grading](https://tama-nguyen.atlassian.net/browse/TL-5).
Repository status: owner-authorized **mock implementation in progress**. This is a
feature within Instructor, not a new backend module. Existing I0–I8 mock readiness remains historical.

| Document                                                               | Purpose/current status                                                                         | Affected modules/contracts                                                                                                                                 | Relevant commits                                               |
| ---------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| [Assessment operations plan](plan-instructor-assessment-operations.md) | Current I11/AO-0–AO-5 plan, source gap analysis, UX/safety/state matrix and ticket checkpoints | trellis-web Studio assessment sessions/participants/results/offline/insights, Instructor fixtures/local transitions, vi/en/zh; no backend/contract changes | Source baseline `f149576`; plan `cf7caef`; AO-0 in this change |

| [Implementation record](implementation-assessment-operations.md) | Current mock policies, checkpoint status and verification | Instructor fixture graph, Studio session UI and vi/en/zh; no contracts | Completion branch `codex/TL-140-instructor-completion` |

Subtasks: [TL-142](https://tama-nguyen.atlassian.net/browse/TL-142) configuration,
[TL-143](https://tama-nguyen.atlassian.net/browse/TL-143) participant workspace/sharing,
[TL-144](https://tama-nguyen.atlassian.net/browse/TL-144) release/corrections,
[TL-145](https://tama-nguyen.atlassian.net/browse/TL-145) offline reconciliation,
[TL-146](https://tama-nguyen.atlassian.net/browse/TL-146) insights/activity/archive. All To Do verified today.

Related: [Instructor execution index](../TL-3/README.md),
[TL-141 shared editor](https://tama-nguyen.atlassian.net/browse/TL-141), [Learner execution](../TL-9/plan-learner-execution.md).
No real exam operation, scoring, monitoring, upload, result release or status transition was performed.

[Implementation and sample policies](implementation-assessment-operations.md) is the current implementation record; affected areas are the Instructor entity graph, Studio UI and vi/en/zh, with no contract changes.

Checkpoint index: [AO-1 / TL-142](../TL-142/README.md) records configuration and audience delivery.
