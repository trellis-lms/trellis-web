# TL-147 — [IAL-001] Workspace-scoped membership and private tutoring classes

Jira: [TL-147](https://tama-nguyen.atlassian.net/browse/TL-147). Jira was not updated or refreshed
for this implementation; last observed status in this session was **To Do**, 2026-12-05.
Repository status: **import-first phases A–C implemented and verified as mock UI**. Later study-pack,
planning, revision and companion slices remain pending; no production story completion is claimed.

The owner continued on `feat/TL-140-instructor-completion`. The earlier checkpoint was committed
and pushed as `2d2a5905b3cc113ce9dca646658f2b764cef6815`; the current implementation starts there
and is recorded in the checkpoint containing this index. The owner authorized this commit before
continuing with slice D; no push was requested.

| Document                                                            | Purpose / current status                                                                                                             | Affected areas                                                                                                 | Relevant commit                                          |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [Business workflow requirements](business-workflow-requirements.md) | Saved owner brief; historical nine-phase context; current delivery scope is in the import-first handoff                              | Frontend Learning, Teaching, Admin mock boundaries; no backend/contracts                                       | Baseline `3dfabee`; owner brief added in this checkpoint |
| [Business workflow refinement](business-workflow-refinement.md)     | Historical checkpoint handoff: account/class/bank foundations; its continuation sequence is superseded by the import-first A–C scope | Authenticated composition, Learning/Studio shell, cohorts/invitations, question bank/course metadata, vi/en/zh | Baseline `3dfabee`; historical checkpoint `2d2a590`      |
| [Import-first implementation](import-first-implementation.md)       | Current handoff: implemented A–C, requirement IDs, changed owners, actual verification and limitations                               | Shared content/scoring/runtime/import entities, session/grading adapters, Learning/Teaching UI and vi/en/zh    | Baseline `2d2a590`; checkpoint containing this index     |

No earlier audit was regenerated. Earlier checkpoint documents are retained as history; their
continuation sequence is superseded by the current handoff. Backend schemas, contracts, dependencies,
Jira and Confluence remain unchanged. The next proposed slice is D — Study Packs. No later slice was
implemented in this change.
