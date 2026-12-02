# TL-124 — [EPIC-10] Admin Control Center & AI/Data Governance

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124)

Jira To Do observed 2026-12-01; implementation verified 2026-12-02. P1 User & Access, P2 Platform Governance and P3 Operations are **Mock UI ready**.
The owner-requested product-language review is included in P3. Runtime implementation and P4–P6
remain separate. P2 was committed by the owner as `a656dcf`; its history is preserved.
Branch: `feat/TL-124-admin-access-mock`.

The canonical cross-repository plan and phase definitions remain in
[the backend task index](../../../../trellis-backend/docs/tasks/TL-124/README.md).

| Document                                                            | Purpose and status                                                                                     | Affected areas                                                                                                                                                                                      | Relevant commits                                   |
| ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| [P1 verification](verification-admin-access-mock.md)                | Historical passing P1 checkpoint; P2 supersedes the preview environment and mobile navigation behavior | identityAdmin fixtures, user/session/access UI, private access reconciliation simulation, preview shell, Astryx, locale messages                                                                    | Baseline `a6771e3`; P1 `51f49b0`                   |
| [P2 verification](verification-admin-platform-mock.md)              | Passing P2 checkpoint; P3 updates product wording and diagnostic disclosure                            | adminWorkspace fixtures, dashboard, organizations/cohorts/courses, enrollment actions, audit/privacy, settings/flags/announcements; responsive shell and compact locale control; no contract change | P2 `a656dcf`; parent `51f49b0`                     |
| [P3 verification](verification-admin-operations-mock.md)            | Current operations, synchronization, responsibility-based UX and gate/browser evidence                 | adminOperations, shared diagnostics, seven preview routes, dashboard/audit composition, locale messages and prior-screen content; no contract change                                                | Parent `a656dcf`; P3 implementation in this change |
| [Product-language audit](review-admin-product-language.md)          | Findings before implementation and the owner's epic-wide UX direction                                  | All implemented Admin screens; responsibilities, progressive disclosure and safe actions                                                                                                            | P2 baseline `a656dcf`; implemented with P3         |
| [Reusable Admin content guideline](../../guide/admin-ui-content.md) | Current glossary and content/interaction rules for existing and future Admin mock screens              | FE mock UI skill and all Admin groups                                                                                                                                                               | Introduced with P3                                 |
