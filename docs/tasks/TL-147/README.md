# TL-147 — [IAL-001] Workspace-scoped membership and private tutoring classes

Jira: [TL-147](https://tama-nguyen.atlassian.net/browse/TL-147). Jira was not updated or refreshed
for this implementation; last observed status in this session was **To Do**, 2026-12-05.
Repository status: **A–C committed as `d697ed3`; D and E included in the current interim mock checkpoint**.
The owner requested committing and pushing this snapshot. E has verified core journeys, with the
remaining checks listed in its checkpoint handoff. Workbook-dependent PAK-02 remains partial until F.
No production story completion is claimed.

The owner continued on `feat/TL-140-instructor-completion`; no new branch was created. Earlier
checkpoint `2d2a590` is historical. The current D/E checkpoint is the commit containing this index.

| Document                                                            | Purpose / current status                                                                                                                           | Affected areas                                                                                                        | Relevant commit                                          |
| ------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------- |
| [Business workflow requirements](business-workflow-requirements.md) | Saved owner brief; historical nine-phase context; current delivery scope is in the import-first handoff                                            | Frontend Learning, Teaching, Admin mock boundaries; no backend/contracts                                              | Baseline `3dfabee`; owner brief added in this checkpoint |
| [Business workflow refinement](business-workflow-refinement.md)     | Historical checkpoint handoff: account/class/bank foundations; its continuation sequence is superseded by the import-first A–C scope               | Authenticated composition, Learning/Studio shell, cohorts/invitations, question bank/course metadata, vi/en/zh        | Baseline `3dfabee`; historical checkpoint `2d2a590`      |
| [Import-first implementation](import-first-implementation.md)       | A–C checkpoint handoff: implemented requirement IDs, changed owners, actual verification and limitations                                           | Shared content/scoring/runtime/import entities, session/grading adapters, Learning/Teaching UI and vi/en/zh           | Baseline `2d2a590`; A–C checkpoint `d697ed3`             |
| [Study Packs implementation](study-packs-implementation.md)         | Current D handoff: pack manifests, versioned shares, licensed copy, guest claim and canonical practice; PAK-02 workbook dependency remains partial | Frontend pack/material/assessment entities, unified account workspace, public/Learning/Studio routes, vi/en/zh        | Baseline `d697ed3`; current D/E checkpoint               |
| [Personal preparation checkpoint](personal-prep-checkpoint.md)      | Current interim E handoff: implemented requirements, real verification and remaining checks                                                        | Existing study-plan/library/recall collection, canonical assessment runtime, reviewed families, Learning UI, vi/en/zh | Baseline `d697ed3` + D; current D/E checkpoint           |

No earlier audit was regenerated. Earlier checkpoint documents are retained as history; their
continuation sequence is superseded by the indexed implementation handoffs. Backend schemas, contracts, dependencies,
Jira and Confluence remain unchanged. The next step is to finish the listed E checks before F — Workbook/Revision. No F–G feature was
implemented in this checkpoint.
