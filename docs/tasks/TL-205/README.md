# TL-205 — [Research] Embedded video sources and transcripts for shadowing lessons

Jira: [TL-205](https://tama-nguyen.atlassian.net/browse/TL-205). Status: To Do, unassigned, no sprint.
Repository: the plan is committed on the web branches; no research branch (phase R is not recorded as done).
Follow-up tickets (phase P0): [TL-206](https://tama-nguyen.atlassian.net/browse/TL-206) web mock, [TL-207](https://tama-nguyen.atlassian.net/browse/TL-207) backend, [TL-208](https://tama-nguyen.atlassian.net/browse/TL-208) trellis-ai.

| Document                               | Purpose / status                                                     | Affected areas                                                                                    | Commits                            |
| -------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ---------------------------------- |
| [shadowing-plan.md](shadowing-plan.md) | Current plan, 2026-12-20: decisions, sources, errors, phases, checks | web video lessons and review; trellis-ai transcript workers; backend transcript model and library | see `git log -- docs/tasks/TL-205` |

Since the plan was written (2026-12-22): teacher edits, script and pronunciation belong to the video
**lesson** (TL-197), not to the shared transcript; missed sentences become FSRS review cards (TL-215),
not review-game questions; caption keys are entered by an admin on screen and stored encrypted on the
backend (TL-207 plan), which replaces the "token only in trellis-ai" line of §2. The web mock of P0 is
built (TL-206).
