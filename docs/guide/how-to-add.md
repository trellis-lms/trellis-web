# How to add things, API contracts and lint rules

Read the matching section before adding an entity, feature, locale, namespace, flag, e2e test or
lint rule, or before changing anything about the contracts. Repo rules: [AGENTS.md](../../AGENTS.md).

## How to add...

**An entity** `entities/<d>/`: `<d>.types.ts`, `<d>.constants.ts` (API paths, `<D>_ERRORS`, enums as
`as const` objects, `<D>_ERROR_MESSAGES`), `<d>.api.ts`, `<d>.queries.ts` (key factory + hooks). Add mock
handlers in `mocks/<d>.handlers.ts`, a seed in `mocks/<d>.seed.ts`, a domain in `mocks/domains.ts` and
its group in `mocks/routes.ts`.

**A feature** `features/<f>/<group>/`: components that call entity hooks; derive the screen state
with `screenStateOf`; add a route `app/[locale]/<path>/page.tsx` that only renders the feature; add
the path to the feature's `shared/constants/routes/<domain>.routes.ts` (one `<DOMAIN>_ROUTES` object
per file, no combined object or barrel; a new domain gets a new file); add a message namespace if
needed (all three locales); add analytics events to `shared/lib/analytics.ts` if the feature needs
them.

**A signed-in page or area**: register it once in `shared/navigation/appAreas.ts`: the area's route
prefix with its release flag, and a nav entry (route, icon key, label in `shell.nav`, permission).
The sidebar, the mode switch, the proxy redirect, the release gate and the post-sign-in landing
all derive from that list; never add the route to another list. `appAreas.test.ts` fails when a
protected page is not covered or a nav entry points at no page.

**A permission**: add it to `PERMISSIONS`, then to `PERMISSION_CATALOG` (`entities/auth/account.constants.ts`)
with its area, and write `account.permissions.<key>.{label,description}` in every locale. Typecheck
fails without the catalog entry and `permissionLabels.test.ts` fails without the text; the account
page shows these labels and keeps raw codes inside "Technical details".

**A locale**: add it to `LOCALES` and `INTL_LOCALES` in `i18n/routing.ts`, create
`messages/<locale>/` with every namespace, add its name to `common.locale` in every locale, run
`npm run i18n:check`.

**A message namespace**: add it to `NAMESPACES` in `i18n/messages.ts` and to `AppMessages` in
`i18n/i18n.types.ts`, create the JSON in every locale.

**A feature flag**: add the key and its safe default to `FeatureFlags` / `DEFAULT_FEATURE_FLAGS` in
`shared/lib/featureFlags.ts`; read it with `useFeatureFlag("key")`. Check the flag-off branch.

**An e2e test**: `e2e/tests/<area>/<name>.spec.ts`, import `test` from `e2e/fixtures/base-test.ts`, use a
page object extending `BasePage`, tag with `TestTag.P0` if it guards the critical path, choose the user
with `test.use({ user: USER_KEYS.ADMIN })`.

## API contracts (decision T22)

**Web generates UI operation types.** `contracts/` belongs to `trellis-backend`, because the
backend produces the OpenAPI document and the GraphQL schema. Its pipeline runs the generators and
builds one npm package as an artifact; registry publication is deferred. This repo will install it at
a pinned, exact version and never copies a schema.

| Thing                               | Where it comes from                                                                  |
| ----------------------------------- | ------------------------------------------------------------------------------------ |
| Package                             | `@trellis/contracts` (OpenAPI client and GraphQL schema)                             |
| Registry                            | Deferred until backend package publication; current CI uses committed snapshots      |
| Version this app is written against | `scripts/contracts.json`, checked by `npm run contracts:check`                       |
| Credentials                         | No registry credential needed in current build CI; future tokens stay in environment |

The package name and version scheme are this repo's assumption until the backend publishes its
first version; reconcile with `trellis-backend` before relying on them. Version scheme: plain
semver, pinned exactly (`"@trellis/contracts": "0.1.0"`, no `^`), bumped when the backend releases
a contract change.

**Until the package exists**, the last generated output stays committed under
`src/shared/api/generated/` (orval, mutator `shared/api/apiRequest.ts`) and
`src/shared/graphql/generated/` (@graphql-codegen client-preset, `documentMode: string`) so the repo
builds on its own. With the backend checkout alongside web and its pinned codegen tools installed,
`npm run contracts:generate` generates the web operation types. `npm run contracts:check`
validates documents against the exported schema and compares the generated output.

**What flips when the package is published** (the full list is at the top of
`scripts/check-contracts.mjs`): add the dependency, delete the REST snapshot directory, repoint the
REST imports at `@trellis/contracts`, set `"published": true` in `scripts/contracts.json`, and drop the
REST snapshot directory from `.prettierignore` and `eslint.config.mjs`. From then on
`npm run contracts:check` compares the pin, the installed package and `scripts/contracts.json`.

- **Never edit generated files**, in either state. They are excluded from ESLint and Prettier.
- A `graphql(...)` document in an entity (`entities/notification/notification.graphql.ts`) is an input to the
  web generator. Keep UI operation generation in web when switching to the published schema.
- Generated REST functions call `apiRequest` -> `http.ts`, so the token, refresh, `ApiError` and the
  BFF path apply unchanged; pass React Query's signal as the last argument (`{ signal }`).
- GraphQL documents are plain strings (no graphql-js in the bundle) run by
  `shared/graphql/executeGraphql.ts`, which turns `errors[0].extensions` into an `ApiError`
  (`extensions.code` -> HTTP-like status, so NOT_FOUND hits the 404 screen; `extensions.errorCode`
  -> `ApiError.code`, the same code REST returns).
- Entities re-export the generated shapes under domain names (`NotificationSummary`, `NotificationDetail`) and take
  enum values from the generated `as const` objects (`NOTIFICATION_AUDIENCES = NotificationSummaryAudience`), so
  a contract change breaks the build instead of drifting. Mocks build their responses from the same
  types.

## Lint rules

| Rule                                 | Enforces                                                                                           |
| ------------------------------------ | -------------------------------------------------------------------------------------------------- |
| `local/no-hardcoded-colors`          | no hex/rgb/hsl, no `bg-[#...]` / `bg-[var(...)]`, no palette classes; message lists the tokens     |
| `local/ui-boundary`                  | `src/ui` imports nothing from app, features, entities, shared/api, mocks                           |
| `local/source-organization`          | organized multi-capability roots contain capability subfolders and explicitly allowed shared files |
| `local/no-raw-fetch`                 | `fetch` only in `src/shared/api/http.ts`                                                           |
| `i18next/no-literal-string`          | no literal copy in JSX                                                                             |
| `@typescript-eslint/no-explicit-any` | no `any`                                                                                           |
| `consistent-type-definitions`        | `type`, not `interface` (except module augmentation)                                               |
| `no-restricted-imports`              | no barrels, no `next/link`, no axios, no `lucide-react` value imports (use `@/ui/icons/lucide`)    |
| `react-hooks` (v7)                   | rules of hooks + React Compiler checks                                                             |

Local rules live in `eslint-rules/`, each with a RuleTester test in `eslint-rules/__tests__/`.

### Adopting a new rule gradually (git baseline)

`eslint-rules/git-baseline.mjs` (adapted from DataHub's `no-antd-imports`) lets a rule exempt files that
already broke it on the target branch, so a rule can land without fixing the whole codebase at once.
A rule opts in by accepting a `baseline` option (`no-raw-fetch` and `no-hardcoded-colors` do):

```js
"local/no-raw-fetch": ["error", {
  allow: ["src/shared/api/http.ts"],
  baseline: { grep: "fetch\\(", pathspec: "src" },   // git grep -E pattern
}],
```

Files matching `grep` on the baseline ref (`$TRELLIS_LINT_BASELINE_REF`, default `origin/HEAD`) are
exempt, renamed ones included; new files are not. If git cannot answer it fails open, so CI must set
the ref explicitly. Remove the `baseline` option once the last exempt file is fixed.
