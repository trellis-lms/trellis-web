# TL-124 — [EPIC-10] Admin Control Center & AI/Data Governance

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124)

Observed 2026-12-01: Jira To Do. P1 User & Access and P2 Platform Governance are **Mock UI ready**;
the preview foundation is included. Runtime implementation and P3–P6 remain separate.
Branch: `feat/TL-124-admin-access-mock` (local).

The canonical cross-repository plan and phase definitions remain in
[the backend task index](../../../../trellis-backend/docs/tasks/TL-124/README.md).

| Document                                             | Purpose and status                                                       | Affected areas                                                                                                                              | Relevant commits                                     |
| ---------------------------------------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| [P1 verification](verification-admin-access-mock.md) | Historical passing P1 checkpoint; P2 supersedes the preview environment and mobile navigation behavior | identityAdmin fixtures, user/session/access UI, private access reconciliation simulation, preview shell, Astryx, locale messages | Baseline `a6771e3`; P1 `51f49b0` |
| [P2 verification](verification-admin-platform-mock.md) | Current platform governance coverage, passing gates and browser review | adminWorkspace fixtures, dashboard, organizations/cohorts/courses, enrollment actions, audit/privacy, settings/flags/announcements; responsive shell and compact locale control; no contract change | Parent `51f49b0`; P2 implementation in this change |
