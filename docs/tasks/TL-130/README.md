# TL-130 — [ADM-006] Audit explorer: web

Jira: [TL-130](https://tama-nguyen.atlassian.net/browse/TL-130) (Sprint 01). Web part; the backend part is `docs/tasks/TL-130/` in trellis-backend.

| Document    | Purpose and status       | Affected                                                                                                        | Commits     |
| ----------- | ------------------------ | --------------------------------------------------------------------------------------------------------------- | ----------- |
| This README | Web change and decisions | `entities/audit`, `features/admin/audit`, `/admin/audit`, maintenance page, `http.ts`, nav registry, audit mock | this commit |

## What changed

- `/admin/audit` (`platform.audit:read`) has two tabs, business events and security events. Tab and filters live in the URL; keyset pages use "load more". It replaces the sample screen under `/admin-preview/audit`.
- CSV export of business events needs `platform.audit:export` and uses the list's filters. `http.ts` gained `asBlob` for file answers. `AUDIT_EXPORT_TOO_LARGE` (422) and `RATE_LIMITED` (429) have their own message.
- The log holds ids only. Names come from `GET /api/admin/users/:userId`, one cached read per distinct account, and only with `user:read`; otherwise "Another account". The person filter searches `GET /api/admin/users?q=`. Ids appear only under the technical details of a record.
- The retention line reads `GET /api/platform/audit-settings`.
- The maintenance page shows its last five changes (aggregate type `PlatformMaintenance`) to callers with `platform.audit:read`, restoring the history dropped by TL-195.
- Mock domain `audit`.

## Limits

- Action and item-type labels are a list in `audit.constants.ts`; a new backend code shows as "Other action" until added.
- Only accounts are named. Other items (class, exam round...) show their type, not their title.
- Without `user:read` there is no person search; "See everything this person did" in a record still filters.
