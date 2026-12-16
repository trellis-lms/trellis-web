# TL-127 — [ADM-003] Manage user directory and session lifecycle

Jira: [TL-127](https://tama-nguyen.atlassian.net/browse/TL-127). Web part, branch `feat/TL-127-admin-user-directory` (worktree, one local commit, not pushed). Jira was not written. Backend part: merged on `main` (`/api/admin/users*`, `/api/platform/role-grants`).

| Document    | Purpose and status                           | Affected                                                                                                                                                                | Commits       |
| ----------- | -------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| This README | Web change summary, deviations, E2E evidence | `entities/identityAdmin/{users,grants}`, `features/admin/users`, `(admin-live)` routes, `AdminShell`, `RequirePermission`, mocks, `e2e/tests/admin`, `e2e/real-backend` | see `git log` |

## What changed

- Routes: `users` and `users/[userId]` moved from `(protected)/(admin-preview)` to `(protected)/(admin-live)/admin-preview/` (same URLs, same screens). The `(admin-live)` layout has no mock guard, so they work on a real backend. Promoting `(admin-live)` to `/admin` is a later ticket. The roles, permissions and grants screens are still mocks.
- Permissions: `PERMISSIONS` gains `USER_READ`, `USER_MANAGE`, `ROLE_GRANTS_MANAGE` and `AUDIT_READ`. The admin entry (the `/admin` layout and the header link) opens for any of `notification:manage`, `user:read`, `platform.audit:read`, `platform.maintenance:manage` (`ADMIN_ENTRY_PERMISSIONS`); `RequirePermission` accepts one permission or a list; `useCan` gains `canAny`. `AdminShell` filters each item by its own permission and gains Users (`user:read`) and Maintenance entries, which is the only way into them on a real backend.
- `entities/identityAdmin/users/`: `adminUsers.{api,queries,types,constants,utils}.ts`. `adminUserKeys` factory; list, detail and sessions are `useInfiniteQuery` cursor pages with "load more"; suspend, restore, revoke all sessions and revoke one session each take an `Idempotency-Key` from `useAttemptKey` plus a reason and invalidate `adminUserKeys.all`. The four 409 codes (`LAST_ADMIN_ACCOUNT`, `SELF_SUSPEND`, `USER_ALREADY_DISABLED`, `USER_NOT_DISABLED`) map in `ADMIN_USER_ERROR_MESSAGES`.
- `entities/identityAdmin/grants/`: `roleGrants.{api,queries,types,constants}.ts`. Grants of one account are read by `subjectType` + `subjectId`; grant and revoke invalidate the grants and the directory (the detail carries `globalRoles`).
- Screens (`features/admin/users/`): `AdminUsersPage` (filters `q`, `status`, `type` in the URL, only the search is debounced, `keepPreviousData` so typing does not flash a skeleton), `AdminUserDetailPage` (profile, security summary, Access tab, Sessions tab with active/ended and the end reason), reason dialogs (`UserActionDialog`, Astryx `Dialog`), `RoleGrantDialogs`. Every action sits behind `useCan`; five screen states on both pages; errors are mapped inline with `getApiErrorMessage` (no toast, so no Astryx toast code in the page bundle). Nothing of `identityAdmin.preview` or `adminPreview.commands` is used by these screens; the fixture and preview files stay because the roles and grants mocks use them.
- Mock mode: domain `identityAdmin` (`mocks/identityAdmin.handlers.ts`, registered in `mocks/domains.ts` and `mocks/routes.ts`, typed with the generated types, `guard(request, path, permission)`, in-memory state). 404 for an unknown user, session or grant, 409 on self-suspend, already suspended, not suspended and the last administrator (suspend and revoke of the last `platform-admin` grant), the backend's check order, 422 for a blank reason. The seed admin gets `user:read`, `user:manage`, `platform.role-grants:manage`.
- i18n: `adminAccess.userDirectory.*` and `admin.nav.{users,maintenance}` in vi, en, zh.

## Deviations and gaps

- Revoking a role grant asks for a confirmation only: the contract's `DELETE /api/platform/role-grants/{id}` takes no reason and no `Idempotency-Key`. Granting a role has a key but no reason field either.
- No UI for: creating or inviting users (no endpoint in this ticket), the old Activity tab and the status counters (no audit or totals client yet), scoped (non-global) grants and grant expiry (a grant made here is global, no expiry; a scoped grant made elsewhere is listed read-only with its scope). The role list a grant can pick from is a constant (`GRANTABLE_ROLES`): the backend has no endpoint that lists roles.
- `e2e/real-backend/compose.yaml`: the published port is `${E2E_PG_PORT:-55432}` so a second isolated stack can run beside the first; the project name comes from `-p`.
- `scripts/budget.json` is untouched (budgets are not raised). The two moved routes show as "new: not in budget" (543.2 KiB list, 571.5 KiB detail, both smaller than their old entries 568.7 and 586.9 KiB) and the three old keys as "gone".

## Gate

`contracts:check`, `typecheck`, `lint`, `format:check`, `npm test` (102 passed), `i18n:check` (4669 keys), `build`, `budget:check` all exit 0: 0 failing, 18 warnings "grew". The same warnings, with the same sizes (within 0.5 KiB), appear on a clean build of `origin/main` (19 there); none is caused by this change.

## E2E on an isolated real-backend stack

Backend `origin/main` (`6c2a0d8`) built in a throwaway worktree, Postgres 17 in compose project `tl127-e2e` on `127.0.0.1:57432`, backend on 27080 (actuator 27081), web dev server on 3127. The default stack (`trellis-*` containers, ports 15432 and 18080) was not touched. Credentials are the committed dev seed (`admin@example.test`, `reader@example.test`).

```bash
# Postgres, then one-shot Liquibase setup, then the backend
E2E_PG_PORT=57432 docker compose -p tl127-e2e -f e2e/real-backend/compose.yaml up -d --wait
export SPRING_PROFILES_ACTIVE=dev TRELLIS_DB_URL=jdbc:postgresql://localhost:57432/trellis
TRELLIS_SETUP_ENABLED=true SPRING_MAIN_WEB_APPLICATION_TYPE=none java -jar trellis-app.jar
SPRING_APPLICATION_JSON='{"trellis":{"rate-limit":{"policies":{"identity-login":"1000/PT1M"}}}}' \
  TRELLIS_SERVER_PORT=27080 TRELLIS_MANAGEMENT_PORT=27081 java -jar trellis-app.jar &
# The suite (Playwright starts the web dev server itself)
TRELLIS_E2E_REAL_BACKEND=1 TRELLIS_BACKEND_URL=http://localhost:27080 E2E_PORT=3127 npx playwright test e2e/tests/admin
# Teardown
docker compose -p tl127-e2e -f e2e/real-backend/compose.yaml down -v
```

The login rate limit is raised only because the suite signs the same accounts in many times.

| Case                                                                                                             | Result |
| ---------------------------------------------------------------------------------------------------------------- | ------ |
| 1. The administrator searches for the reader (URL `q`, row, status, 375 px has no sideways scroll, detail opens) | pass   |
| 2. Suspending the reader (empty reason refused first): "Suspended", reader's next page load lands on sign-in     | pass   |
| 3. Restoring the reader: "Active", the reader can sign in again                                                  | pass   |
| 4. The administrator ends one session: shown as ended by an administrator, the reader's token answers 401        | pass   |
| 5. Self-suspend shows the 409 message and the administrator stays signed in                                      | pass   |
| 6. Assign then remove a role (staff) from the Access tab                                                         | pass   |
| 7. A reader opening `/admin-preview/users`: API 403, the page shows "You do not have access here" and no data    | pass   |

Final run: 7 passed (about 22 s), re-run against the same database more than once (the `afterAll` restores the reader if a case fails halfway). Teardown: backend and web processes stopped, `tl127-e2e` container, network and volume removed, backend worktree removed.
