# User and access mock UI — verification

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124)

Observed 2026-12-01. Scope: P1, TL-127/TL-128 and the prerequisite TL-125 preview shell.
Source baseline `a6771e3`. This is fixture-only UI, independent of real authorization or delivery.

Historical checkpoint: commit `51f49b0`. The [P2 verification](verification-admin-platform-mock.md)
supersedes the development-only import/route guard and horizontal mobile navigation used at this
checkpoint. Current preview routes depend on auth mocks, without a NODE_ENV condition, and use a
right-side mobile navigation drawer. The current preview root renders the dashboard.

## Routes and startup

Run `NEXT_PUBLIC_MOCK_DOMAINS=true npm run dev -- --port 3100`, then open
`/vi/admin-preview/users`. Sign in through the ordinary mock login using the sample account from
`src/mocks/auth.seed.ts`. No credential is added by this feature.

- `/[locale]/admin-preview` and `/admin-preview/users`: user directory.
- `/admin-preview/users/[userId]`: profile, assignments, sessions and activity tabs.
- `/admin-preview/roles` and `/roles/[roleId]`: supported role catalog and assignments.
- `/admin-preview/permissions`: capability vocabulary; not backend permission declarations.
- `/admin-preview/grants`: scoped grant explorer and grant/revoke dialogs.

Paths after the first line omit the locale prefix. Unknown fixture IDs render the not-found state.
The scenario panel selects capability presets, screen states, one-shot mutation outcomes and the
recipient connection. The ordinary `/admin` and real session/permissions are unchanged.

## Gates

The complete FE gate passed on the P1 source before commit: contracts check, TypeScript, ESLint,
Prettier, 76 existing Vitest tests, locale parity (1,112 keys), production build and bundle budget.
No new feature tests were authored under T5. Astryx doctor on `src/features/admin` passed with zero
failures; its raw-layout-element/style warnings were reviewed against AGENTS.md, which explicitly
allows the repository's semantic HTML and token-backed page recipes.

Budget check reports zero hard failures and retains existing budget values. It still reports soft
warnings and routes not yet listed in the budget. A clean baseline build was compared after an
intermediate preview import increased a learning route; development-only imports now exclude
preview components from the production route graph. No budget was raised.

The production route renders Next's not-found boundary and noindex. An HTTP response can be 200
because the existing parent Suspense has started streaming; the response carries the 404 fallback
marker. This is not an HTTP authorization guarantee. Development with auth mocks disabled follows
the same server-layout not-found path.

## Browser review

Opened all seven route patterns, including fixture-backed detail records, in the local app. Reviewed
screenshots of directory, detail and grant dialog; 375px light/dark layouts and dialog bounds; English
and Chinese directory/invitation copy; Vietnamese component labels (including Astryx required/close).
The measured 375px viewport had document scroll width 360px with its scrollbar, and the mobile
Dialog stayed within the viewport. Table overflow remains inside the table region.

Verified through UI actions:

- Grant instructor to Minh Anh, then view the assignment, user summary and personal access-change
  message. Duplicate and old events do not increment visible notifications.
- Revoke while the recipient is offline: the visible snapshot remains old but the simulated current
  access check denies course creation. Reconnect removes the stale action without another login.
- Revoke one session; the other remains active. Session and role changes persist across preview routes.
- Invite with initial instructor: duplicate email is rejected; editing and retrying creates one
  pending-activation account and one assignment. No email or password is transmitted.
- Inject a one-shot service error, preserve all form inputs, then retry successfully without duplicate
  effects. Protected final recovery account suspension is rejected.
- Academy-scoped operator cannot see the global account detail or Learning Lab users. Read-only
  auditor sees no provisioning action. No-access preset sees the forbidden screen.
- Loading, empty, error/retry, not-found and ready scenarios render; reset restores sample data.

Preview capability checks and fixture transitions provide reviewable behavior only. The runtime
stories still need backend scope/delegation, invitation policy, transaction/audit/outbox integration,
real WebSocket/session decisions and their authorized security/regression verification.
