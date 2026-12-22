# TL-138 — [ADM-014] Manage platform configuration, flags and announcements

Jira: [TL-138](https://tama-nguyen.atlassian.net/browse/TL-138), exact title and To Do status verified 2026-12-04.
Repository status: owner-requested browser-local Maintenance Mode mock implementation checkpoint verified.
The owner explicitly selected mock UI and flow, rather than backend enforcement, on 2026-12-04.

| Document                                      | Purpose/status                                               | Affected modules/contracts                                                                                             | Relevant commits                                                          |
| --------------------------------------------- | ------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| [Maintenance preview](maintenance-preview.md) | Current implemented scope, layout amendment and verification | Admin settings, mock application gate, public maintenance notice, browser storage, vi/en/zh; no API or backend changes | Baseline `64f5f14`; initial `351e6c0`; root gate hardening in this change |

Related: [Admin task index](../TL-124/README.md). Admin P6 remains deferred; this is a targeted owner amendment.
No Jira status, backend authorization, generated contract or infrastructure changes are implied.

**2026-12-22 — historical.** The browser-local maintenance preview was replaced by the real feature of [TL-195](../TL-195/README.md) (`f0d8482`).
