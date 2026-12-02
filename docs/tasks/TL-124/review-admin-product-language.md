# Admin UI content and workflow audit

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124), especially
[TL-131](https://tama-nguyen.atlassian.net/browse/TL-131).

Observed 2026-12-02. Baseline: P2 `a656dcf` plus the uncommitted P3 operations mock.
Owner requested a product-oriented content review during P3. The Jira status remains separate;
this document does not change Jira requirements or add runtime functionality.

## Findings before changes

| Area                     | Problem                                                                                           | Required correction                                                                                                                  |
| ------------------------ | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Dashboard                | Snapshot, source and correlation vocabulary dominates; operational counts have no business impact | Name affected features and pending work, keep unavailable distinct from zero, link to the next action                                |
| Users / sessions         | Revoke session, provisioning and capability wording describe internal mechanisms                  | Assign/remove roles, sign out a device, explain effect and next sign-in                                                              |
| Access                   | Backend permission contracts and raw capability codes appear in product descriptions              | Describe responsibilities and allowed actions; codes belong in authorized diagnostics                                                |
| Organization / course    | Entitlement and pinned versions appear without explaining the learning effect                     | Explain paused course access and preserved attempts; keep technical version evidence secondary                                       |
| Audit / privacy          | Actor, resource, correlation and redaction terms assume specialist knowledge                      | Lead with who changed what, when and why; put diagnostic IDs in permission-scoped details                                            |
| Operations               | Event IDs, consumer names and outbox states are the primary table columns                         | Lead with feature, status, affected area, last update and recommended action                                                         |
| Synchronization          | Every projection has generic rebuild/reindex buttons and version columns                          | Feature-specific supported actions; synchronized/outdated/in-progress summaries; technical details collapsed                         |
| Recovery                 | Confirmation describes offset and payload mechanics; worker controls read as product actions      | Explain background processing, impact, source-data preservation and cancellation limits; put simulation controls in the review panel |
| Health                   | Consumer lag and worker heartbeat dominate; missing signals could be mistaken for health          | Explain affected functions and pending updates; expose telemetry only to technical operators                                         |
| Settings / announcements | Feature flags, allowlist, immutable version and delivery-service language leaks implementation    | Feature availability, previous values, audience and delivery status in natural product language                                      |
| All states               | Empty/denied/error copy tells users to manipulate developer scenarios                             | Give a relevant next step; keep scenario controls explicitly separate as a demonstration tool                                        |

## Approved direction

The owner's request supplies the UX direction: business-first, progressive disclosure, actionable
feedback, responsibility-based access, safe actions and automatic recovery first. The mock must not
claim automatic retry or live monitoring that its fixtures cannot demonstrate. Ordinary management
presets receive no recovery or advanced diagnostics capability. The full review preset remains an
explicit demonstration of all capabilities, not a newly defined production role.

Terminology and future-screen rules are maintained in
[Admin UI content guidelines](../../guide/admin-ui-content.md). Implementation evidence, modified files and remaining limitations are recorded in
[P3 verification](verification-admin-operations-mock.md). The original technical table was replaced
with a responsive synchronization list; other existing screens received clearer copy, human-readable
activity targets, contextual consequence text and permission-scoped diagnostic disclosure.
