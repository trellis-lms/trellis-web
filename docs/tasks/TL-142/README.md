# TL-142 — [AO-1] Configure assessment sessions and eligible audiences

Jira: [TL-142](https://tama-nguyen.atlassian.net/browse/TL-142), To Do re-read 2026-12-05.
Repository status: AO-1 mock configuration completed, including unified visibility settings, audience search and preview; no runtime Jira DoD claim.

| Document                                                              | Purpose/status                                    | Affected areas                                                     | Commits             |
| --------------------------------------------------------------------- | ------------------------------------------------- | ------------------------------------------------------------------ | ------------------- |
| [Operations plan](../TL-140/plan-instructor-assessment-operations.md) | Current parent scope and acceptance               | Studio sessions; Instructor local graph; no contracts              | Baseline `955c496`  |
| [Implementation](../TL-140/implementation-assessment-operations.md)   | Current policies, evidence and integration limits | Source/preflight/transitions, eligible audience, rich instructions | AO-1 in this change |

Observed: blank name blocked creation; selecting a frozen source and eligible audience, entering
mixed Chinese/Vietnamese instructions and confirming created a real session draft with those
instructions restored. Session timing/audience were locked after an attempt existed. A simulated
in-progress attempt blocked closing; failure preserved the confirmation reason. Scope and revision
checks run in the local transition as well as UI. Existing global scenarios remain available.

**2026-12-22 — historical.** The assessment screens were reorganised around exams and rounds by TL-203 (from `a016853`); offline packages and several operations screens described here are no longer routed. Read [TL-203](../TL-203/business-flows-plan.md) for the current screens before using this document.
