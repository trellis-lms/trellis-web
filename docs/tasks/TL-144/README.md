# TL-144 — [AO-3] Control result release and traceable score corrections

Jira: [TL-144](https://tama-nguyen.atlassian.net/browse/TL-144), **To Do**, re-read 2026-12-05.
Repository status: mock UI delivered under [TL-140](../TL-140/README.md).

| Document                                                                     | Purpose/status                                                       | Affected modules/contracts                                                                                                                             | Relevant commits                                                    |
| ---------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| [Operations plan](../TL-140/plan-instructor-assessment-operations.md)        | Current approved mock checkpoint; integration rules remain proposals | Visibility configuration, authorized preview/release, incorrect-answer policy, rubric history and release invalidation; trellis-web only; no contracts | Baseline `955c496`; foundation `2e361cf`; completion in this change |
| [Implementation/evidence](../TL-140/implementation-assessment-operations.md) | Current sample policies, verification and limits                     | Instructor local graph, Studio UI, vi/en/zh                                                                                                            | Branch `codex/TL-140-instructor-completion`                         |

No Jira status, backend/API, production authorization, real grades or external delivery changed.

**2026-12-22 — historical.** The assessment screens were reorganised around exams and rounds by TL-203 (from `a016853`); offline packages and several operations screens described here are no longer routed. Read [TL-203](../TL-203/business-flows-plan.md) for the current screens before using this document.
