# TL-195 — [ADM-014a] Platform maintenance mode end to end

Jira: [TL-195](https://tama-nguyen.atlassian.net/browse/TL-195) (Sprint 01). Web part, branch `feat/TL-195-maintenance-mode` (worktree, not committed, not pushed). Backend part: `docs/tasks/TL-195/` in trellis-backend.

| Document    | Purpose and status                           | Affected                                                                                                     | Commits  |
| ----------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ | -------- |
| This README | Web change summary, deviations, E2E evidence | `entities/maintenance`, `MaintenanceGate`, admin maintenance page, `http.ts`, mocks, `e2e/tests/maintenance` | none yet |

## What changed

- `entities/maintenance/`: `maintenance.api.ts`, `.queries.ts` (key factory, 60 s poll, refetch on focus, `staleTime` 30 s, update mutation sending `expectedVersion`, invalidates on settle), `.types.ts`, `.utils.ts` (409 to the conflict message). The localStorage preview, `MAINTENANCE_STORAGE_KEY` and `isMaintenanceAdmin` are gone; the admin check is `useCan().can(PERMISSIONS.MAINTENANCE_MANAGE)`.
- Server render: `entities/maintenance/maintenance.server.ts` reads the state in the locale layout through `maintenanceApi` -> `http.ts` (`next: { revalidate: 5 }`, no new fetch caller) and passes it to `Providers` -> `MaintenanceGate` as `initialData`, so the first paint is already the maintenance page or the app. The gate is no longer `ssr: false`. A failed read (or an unset backend URL in real mode) renders the app (fail open) until the browser answers; a mocked `maintenance` domain skips the server read, so a bare `npm run dev` is unchanged. Before hydration the gate treats everyone as a visitor, so server and client agree; a signed-in admin sees the verifying screen, then the app. `initialDataUpdatedAt: 0` makes the server copy stale at once, so the browser re-confirms on mount.
- `http.ts`: a 503 `MAINTENANCE_MODE` makes the gate re-read the state, at most once per `Retry-After` window (30 s when absent); `useApiErrorHandler` shows no toast for it.
- Mock mode: new mock domain `maintenance` (in-memory state, `guard` by permission, seed admin has the permission). A bare `npm run dev` still works.
- Gate now wraps the app in every mode (it was mock-only). It fails open when the state cannot be read.
- Admin page history list dropped: the web has no audit client yet (the `/api/platform/audit-events` types exist but nothing calls them). The backend writes the `maintenance.*` audit rows regardless.

## Deviations

- `scripts/contracts.json` `schemaRevision` is pinned to the backend commit `bc98a8e530c79944ebdf6fc24a10af609169432a`, and `src/shared/api/generated/openapi.ts` was regenerated from it. The temporary `TRELLIS_CONTRACTS_FROM_WORKTREE` switch in `scripts/generate-operations.mjs` is removed; `npm run contracts:check` passes without it.
- The maintenance screen lived in the admin preview area, which answers 404 unless the auth mock is on. It moved to its own route group `(protected)/(admin-live)` (same URL, same UI) with a layout without the mock guard, so it works on a real backend.
- An anonymous call to a protected API answers 401 (authentication runs before the gate); the 503 is for signed-in users without the permission, which the spec checks with the seed reader.

## Gate

`contracts:check`, `typecheck`, `lint`, `format:check`, `npm test` (102 passed), `i18n:check` (4540 keys), `build`, `budget:check` (0 failing, warnings only for growth; budgets not updated) all pass.

## E2E on the real stack

Commands (credentials are the dev seed accounts, passed through `E2E_ADMIN_PASSWORD` and `E2E_READER_PASSWORD`, not recorded here):

```bash
docker compose -p tl195-e2e -f build-logic/docker/compose.yml --profile minimal up -d --wait postgres   # TRELLIS_PG_PORT=25432
TRELLIS_DB_URL=jdbc:postgresql://localhost:25432/trellis SERVER_PORT=28080 MANAGEMENT_SERVER_PORT=28081 ./gradlew :trellis-app:bootRun
TRELLIS_BACKEND_URL=http://localhost:28080 NEXT_PUBLIC_MOCK_DOMAINS=false npm run dev -- --port 3100
E2E_BASE_URL=http://localhost:3100 E2E_REAL_BACKEND=true E2E_ADMIN_EMAIL=admin@example.test \
  E2E_ADMIN_PASSWORD=... E2E_READER_PASSWORD=... npx playwright test e2e/tests/maintenance
docker compose -p tl195-e2e -f build-logic/docker/compose.yml --profile '*' down -v
```

`trellis-dev.sh` always names the project `trellis`/`trellis-sN`, so compose was called directly with `-p tl195-e2e`. Only Postgres was needed (events in memory, rate limit in memory).

| Case                                                                                                                                                               | Result |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ |
| 1. Admin signs in and enables the mode with a message                                                                                                              | pass   |
| 2. Fresh-context visitor sees the maintenance page; signed-in reader gets 503 `MAINTENANCE_MODE` with `Retry-After`; anonymous gets 401; status endpoint stays 200 | pass   |
| 3. Admin still navigates normally (home, admin page, API not 503)                                                                                                  | pass   |
| 4. Stale save gets the conflict message                                                                                                                            | pass   |
| 5. Admin disables the mode                                                                                                                                         | pass   |
| 6. Visitor back to normal, reader API no longer 503                                                                                                                | pass   |

Final run: 6 passed. Audit rows seen in the throwaway database across the runs: `maintenance.enabled` 3, `maintenance.disabled` 3, `maintenance.updated` 1.
Teardown: web and backend processes stopped, `tl195-e2e` containers, network and volume removed.

### Follow-up run (server-rendered status)

Same stack and commands (backend on 28080, web on 3100). Final run: 6 passed. A first attempt failed case 2 because the server copy was a few seconds old and the client trusted it for 30 s; fixed with `initialDataUpdatedAt: 0`.

SSR check, maintenance ON, plain `curl` of `/vi` and `/en/courses` with no cookies: the HTML already contains the title and message. Next's `revalidate` is stale-while-revalidate: the first request after the 5 s window can still get the previous state (the browser corrects it on mount); the next request is right. Same on the way back (maintenance OFF: no maintenance text in the HTML). Mode left OFF; processes stopped, `tl195-e2e` containers, network and volume removed.
