# TL-147 — [IAL-001] Workspace-scoped membership and private tutoring classes

Jira: [TL-147](https://tama-nguyen.atlassian.net/browse/TL-147). Jira was not updated or refreshed
for this implementation; last observed status in this session was **To Do**, 2026-12-05.
Repository status: **A–C committed as `d697ed3`; D/E preserved at the owner's `c6a3a92`; F verified for the PR checkpoint**.
The owner authorized committing/pushing F and creating a PR, then implementing G on the same branch.
E's recorded followups remain in its checkpoint; F closes the workbook portion of PAK-02.
No production story completion is claimed.

The owner continued on `feat/TL-140-instructor-completion`; no new branch was created. Earlier
checkpoint `2d2a590` is historical. The D/E checkpoint is `c6a3a92`. The F checkpoint is the commit containing its indexed handoff.

| Document                                                                    | Purpose / current status                                                                                                                       | Affected areas                                                                                                                     | Relevant commit                                          |
| --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [Business workflow requirements](business-workflow-requirements.md)         | Saved owner brief; historical nine-phase context; current delivery scope is in the import-first handoff                                        | Frontend Learning, Teaching, Admin mock boundaries; no backend/contracts                                                           | Baseline `3dfabee`; owner brief added in this checkpoint |
| [Business workflow refinement](business-workflow-refinement.md)             | Historical checkpoint handoff: account/class/bank foundations; its continuation sequence is superseded by the import-first A–C scope           | Authenticated composition, Learning/Studio shell, cohorts/invitations, question bank/course metadata, vi/en/zh                     | Baseline `3dfabee`; historical checkpoint `2d2a590`      |
| [Import-first implementation](import-first-implementation.md)               | A–C checkpoint handoff: implemented requirement IDs, changed owners, actual verification and limitations                                       | Shared content/scoring/runtime/import entities, session/grading adapters, Learning/Teaching UI and vi/en/zh                        | Baseline `2d2a590`; A–C checkpoint `d697ed3`             |
| [Study Packs implementation](study-packs-implementation.md)                 | Current D handoff: pack manifests, versioned shares, licensed copy, guest claim and canonical practice; PAK-02 workbook portion completed by F | Frontend pack/material/assessment entities, unified account workspace, public/Learning/Studio routes, vi/en/zh                     | Baseline `d697ed3`; current D/E checkpoint               |
| [Personal preparation checkpoint](personal-prep-checkpoint.md)              | Current interim E handoff: implemented requirements, real verification and remaining checks                                                    | Existing study-plan/library/recall collection, canonical assessment runtime, reviewed families, Learning UI, vi/en/zh              | Baseline `d697ed3` + D; current D/E checkpoint           |
| [Workbook and revision implementation](workbook-revision-implementation.md) | Current F handoff: WBK-01–06, REV-01–06, workbook composition in packs, verification and limitations                                           | Canonical workbook manifests, question interactions/runtime, existing submissions/grades/releases, authoring/feedback UI, vi/en/zh | Baseline `c6a3a92`; F PR checkpoint                      |

No earlier audit was regenerated. Earlier checkpoint documents remain as history. Backend repositories,
contracts, dependencies, Jira and Confluence were not changed. F adds no social, rooms, media processing,
AI API dependency or multiplayer functionality. The next planned slice is G — Classroom Companion / lightweight
gamification; it is now authorized and follows the F PR checkpoint.
