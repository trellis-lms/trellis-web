# TL-203 — [Web mock] Exam session hub: results roster and a sectioned settings page

Jira: [TL-203](https://tama-nguyen.atlassian.net/browse/TL-203). Status: To Do (Sprint 02), as last observed; Jira not re-read on 2026-12-22.
Repository: the session hub and the business-flow phases up to FSRS review are merged to `main`
(PR #31, `f2715eb`). Later work (video lessons rebuild, review rounds, teacher home, Ôn bài) is
committed and pushed on `feat/TL-215-personalized-video` (`99cea52`..`6ec6920`, PR #32), not merged. Checked
against the code on 2026-12-22.

| Document                                               | Purpose / status                                                                                                                     | Affected areas                                                                    | Commits                                           |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ------------------------------------------------- |
| [business-flows-plan.md](business-flows-plan.md)       | **Current plan** for the whole mock. Approved 2026-12-19; P0 to P7 built and committed; P8 (introduction for new users) not finished | both sidebars, every studio and learner route; teacher and learner preview stores | `ad184f3`..`3de85f9` (main), `99cea52`..`e8d1b36` |
| [session-hub-mock-plan.md](session-hub-mock-plan.md)   | Built, historical; offline package, leaderboard, grade and activity log in it are not on screen                                      | `features/learning/studio/sessions`, `entities/instructor/sessions`               | `a016853`, `3dc0fe5`, `6c633e1`                   |
| [walkthrough.md](walkthrough.md)                       | First walk of C1–C8 (2026-12-20); no second walk recorded                                                                            | evidence only                                                                     | `3dc0fe5`, `bf5e1ba`                              |
| [plan-review-2026-12-22.md](plan-review-2026-12-22.md) | Review of all plans against the code: findings, changes, open owner questions                                                        | documents only, both repositories                                                 | `dd4ec7f`                                         |
| [handoff-2026-12-22.md](handoff-2026-12-22.md)         | **Start here**: progress up to `6ec6920`, what is left in order, known issues, open decisions, working rules                         | documents only                                                                    | `dd4ec7f`..`6ec6920`                              |
