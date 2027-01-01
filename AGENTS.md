# Trellis Web

Canonical guide for this repo, for every agent (Claude Code, Cursor, Codex, ...) and for humans.
`CLAUDE.md` only imports this file. Nothing here inherits from anywhere else: Trellis is three repos
(decision T21) and each one carries its own rules.

| Repo              | What                                                                                                  |
| ----------------- | ----------------------------------------------------------------------------------------------------- |
| `trellis-backend` | Java, Spring Boot. Owns the database, the business rules, and `contracts/`, `docker/`, `scripts/dev/` |
| `trellis-web`     | **This repo**: the Next.js frontend, which is also the BFF                                            |
| `trellis-ai`      | Python: RAG, Kafka workers, the backend SDK, the `trellis` CLI                                        |

Trellis holds **no business domain**: only the platform skeleton and one tiny sample feature
(`notification`) that shows every layer end to end. The token `trellis` / `TRELLIS_` is what a future
`init` script renames.

Tool versions are pinned in `mise.toml` (`mise install`); `.nvmrc` mirrors the Node version for nvm.

CI reads runtime/tool versions from these files and `package.json.packageManager`; do not repeat
them in workflow YAML. Pin action dependencies by full SHA and update them through Dependabot.

## Code standards

- **Comments explain why**: an external constraint, a warning, a reference. Never restate the code.
  - Bad: `// increment retry count`
  - Good: `// The proxy drops idle sockets at 60 s, so retry once before surfacing the error.`
- **No magic string or number literals** for domain values, codes, statuses, header names, routes,
  storage keys. Put them in a named constant owned by the module (`X.constants.ts`,
  `shared/constants/`). Exempt: UI copy (which goes through i18n anyway), log text, test fixtures.
- **Type everything.** TypeScript `strict`, no `any` (lint error). Prefer `type` over `interface`
  unless declaration merging is required.
- **No barrel files** (`index.ts` that only re-exports). Import the file that owns the thing.
- **Generated files are never hand-edited.** Change the source and regenerate — and since T22 both
  the source and the generator live in `trellis-backend`, so a contract change means a change there
  and a new `@trellis/contracts` version here. Generated output carries a header saying so.
- Validation and authorization live in the backend; a hidden button is never authorization.

## Testing policy (decision T5)

- The infrastructure is in place: Vitest (unit) and Playwright (e2e).
- Tests exist **only for tooling**: ESLint rules, the i18n parity script, the bundle budget logic.
- **Do not write feature tests unless the owner asks.** A deliberate, temporary rule pending the
  owner's decision (`plan/decisions.md` T5 in the working-notes directory).
- When tests are written: a test must be able to catch a real regression. Do not test framework
  behaviour or the exact wording of an error message.

## Commits and confidentiality

- Conventional Commits: `type(scope): description` (`feat(notification): add notification detail page`).
  Types: `feat`, `fix`, `refactor`, `perf`, `docs`, `test`, `build`, `ci`, `chore`.
- Breaking changes: `!` after the type, and say in the body what breaks, written for someone who
  does not read code.
- **Never use `--no-verify`.** A failing hook is a signal to stop and fix, not to skip. Report it
  and ask.
- No real customer names, hostnames, database or table names from real systems, or internal ticket
  IDs in code, tests, fixtures, comments or commit messages. Use `example.test` domains and neutral
  sample data.

## Stack

Next.js 16 App Router, React 19, TypeScript 6 (`strict`, `noImplicitAny`, `noUncheckedIndexedAccess`),
TanStack Query 5, Tailwind CSS 4 with semantic tokens, the Astryx design system (`@astryxdesign/core`,
theme `neutral` extended in `src/styles/trellisTheme.ts`; StyleX is only its peer dependency), our own
`ui/` for what Astryx does not have, next-intl 4 (`vi` default, `en`, `zh`), lucide-react icons, Vitest, Playwright, ESLint 9 flat config, Prettier.
HTTP is native `fetch` behind one client; no axios, no second client.

## Commands

| Command                           | What                                                                                 |
| --------------------------------- | ------------------------------------------------------------------------------------ |
| `npm run dev`                     | Dev server at `http://localhost:3000` with the in-browser mock backend               |
| `npm run build` / `start`         | Webpack production build (keeps route chunk manifests for bundle budgets) / serve it |
| `npm run typecheck`               | `tsc --noEmit`                                                                       |
| `npm run lint` / `lint:fix`       | ESLint, zero warnings allowed                                                        |
| `npm run format` / `format:check` | Prettier (Tailwind classes sorted by the plugin)                                     |
| `npm run test:coverage`           | Vitest with coverage: `coverage/cobertura-coverage.xml` for CI                       |
| `npm test`                        | Vitest: tooling tests (lint rules, scripts)                                          |
| `npm run test:e2e`                | Playwright; starts `npm run dev` on port 3100. `-- --grep @p0` for the core set      |
| `npm run i18n:check`              | Locale parity (keys and `{placeholders}`)                                            |
| `npm run budget:check`            | Bundle budget, after `npm run build`                                                 |
| `npm run contracts:check`         | This app and `@trellis/contracts` agree on a version (see below)                     |

Gate before pushing: `npm run contracts:check && npm run typecheck && npm run lint && npm run format:check && npm test && npm run i18n:check && npm run build && npm run budget:check`.
CI (`.github/workflows/ci.yml`) runs these scripts; setup and the manual `run_tests` switch are
documented in `docs/ci.md`.

## Agent tooling

Portable skills live in `.agent-skills/` — one folder per skill, readable by any agent
(`.agent-skills/README.md` explains the shape and how Cursor or Codex consume them).
`.agent-skills/review/` is the code-review skill for this repo; its rules are in
`.agent-skills/review/standards/typescript.md` and restate nothing that is not already here.
`.agent-skills/mock-ui/` is how a screen mock gets built here (fixtures instead of handlers, tokens,
i18n, the layer direction); its worked example is the learning mock.
`.claude/` holds only Claude Code-specific things: the read-only command allowlist in
`settings.json` and the `--no-verify` hook.

## Layout and dependency direction

```text
src/
  app/[locale]/   routes only: thin pages that render a feature; _components/ = app chrome
  features/<f>/   one vertical slice per feature, grouped into subfolders (see below)
  entities/<d>/   one domain: <d>.types.ts, <d>.constants.ts, <d>.api.ts, <d>.queries.ts
  shared/         api/ (http, errors, queryClient), hooks/, lib/, constants/, types/
  ui/             design system on Radix + tokens; knows nothing about the app
  i18n/           next-intl routing, request config, messages/<locale>/<namespace>.json
  mocks/          in-browser mock backend, per domain
  styles/         tokens.css (raw colours, light + dark), globals.css (Tailwind theme)
```

A feature is never a flat folder of files. Group them by role, one level deep, and import by the
full path (`@/features/learning/studio/course/CourseStudioPage`): there are no barrels.

### Growing a feature or entity

- Group by the responsibility a maintainer is looking for, before adding another capability to
  a directory. Keep one capability's types, constants, fixtures, selectors and transitions together;
  do not create domain-wide `types/`, `fixtures/` or `utils/` dumping grounds.
- A small entity with one capability can keep its `<d>.*` files together. A multi-capability entity
  uses explicit subfolders, for example `entities/instructor/{model,courses,questions,grading,sessions}`
  and `entities/learning/{assessment,courses,library,preview,progress}`. `model/` owns only the
  composition model and shared vocabulary, not unrelated behavior.
- Keep feature folders focused too: Studio has `course/`, `lessons/`, `versions/`, `publishing/`,
  `questions/`, `assessments/` and `sessions/`. Preview composition and workspace hooks live in
  `studio/shared/preview/` and `studio/shared/workspaces/`; `shared/` is not a default destination.
- Use the existing capability folder when it fits. Add another level only for an actual distinct
  responsibility; do not create empty folders or move a small cohesive module just to hit a file count.
- Import the owning file directly, including dynamic and type-only imports. When moving files,
  update all callers, relative imports, tooling paths and current documentation. Do not leave
  forwarding files, compatibility barrels or TypeScript path aliases for the old layout.
- `local/source-organization` rejects new root files in the organized areas listed in
  `eslint.config.mjs`. Root exceptions are explicit shared vocabulary/components, not a way to
  bypass capability ownership. Register a new multi-capability root when applying this convention
  elsewhere. Review structure again when a folder starts mixing responsibilities.

See [source organization](docs/guide/source-organization.md) for the current map and move checks.

Feature groups are `pages/`, `sections/`, `components/`, `hooks/`, `shared/`, or a name for what
the files are (`forms/`, `guards/`, `cards/`). `features/learning` groups by who uses the screen:
`shell/`, `catalog/`, `learner/`, `assessment/`, `studio/`, `hooks/`, `shared/`. A feature may
import another feature's `shared/` or `hooks/` (marketing uses `learning/shared/CourseThumbnail`
and `learning/hooks/useDurationLabel`); it never reaches into another feature's `pages/` or
`studio/`. What each group holds: [source organization](docs/guide/source-organization.md#feature-groups).

`app -> features -> entities -> shared -> ui`. Never the other way. `ui/` may not import `app`,
`features`, `entities`, `shared/api` or `mocks` (lint: `local/ui-boundary`).

## Data pipeline

```text
component -> entity hook (<d>.queries.ts) -> entity api (<d>.api.ts)
          -> generated client (shared/api/generated) -> http (shared/api/http.ts)
```

- `http.ts` is the only caller of `fetch` in client code (lint: `local/no-raw-fetch`; the server side is
  `shared/api/bff.server.ts`). It holds no token: the BFF adds the bearer header from the session
  cookie. It runs the browser-led refresh (below), sends `FormData` untouched, and throws `ApiError`.
  Build URLs with `pathParams` / `params`, never by concatenation.
- `<d>.api.ts`: thin typed wrappers, no caching, no UI. Pass React Query's `signal` through.
- `<d>.queries.ts`: a **query-key factory** (`notificationKeys.all / list(params) / detail(id)`) and the hooks.
  Never inline a key; invalidate through the factory (`notificationKeys.all` clears the domain).
- Server state is never copied into `useState` or a store. The browser holds **no token**: the only
  client-held auth state is "signed in" plus the access token's expected expiry
  (`entities/auth/auth.session.ts`, a hint, nothing secret); the user comes from `useMe()`.
- Errors: `getApiErrorMessage(error, t, { codeMessages })` for inline/page errors,
  `useApiErrorHandler()` for toasts. The server's text is shown **only** for a validation problem
  (`type` = `PROBLEM_TYPES.VALIDATION`); everything else maps code -> status -> generic message.
  Per-code messages live in the entity: `AUTH_ERROR_MESSAGES`.
- Idempotent actions take their key from `useAttemptKey(scope)`: `current()` when submitting,
  `settle(!isOutcomeUnknown(err))` on error, `settle(true)` on success.
- Paged responses of the real backend are keyset pages, `CursorPage<T>` (`items`, `nextCursor`,
  `hasNext`; request with `first` + `after`). Use `useInfiniteQuery` and a "load more" control: there
  is no page number or total. `Page<T>` (0-based `page`) remains for offset endpoints (admin tables).
- REST is the only transport. A screen that needs two resources reads them in parallel in `<d>.api.ts`.

## API contracts (decision T22)

`contracts/` belongs to `trellis-backend`. This repo
will install it at a pinned, exact version and never copies a schema: `@trellis/contracts`, no `^`.
The version this app is written against is in `scripts/contracts.json`, checked by
`npm run contracts:check`. Future registry credentials stay in the environment.

**Until the package exists**, generated output stays committed under `src/shared/api/generated/`;
`npm run contracts:generate` (backend checkout alongside) rebuilds it.

- **Never edit generated files**, in either state. They are excluded from ESLint and Prettier.
- Generated REST functions go through `apiRequest` -> `http.ts`; pass React Query's signal as the
  last argument (`{ signal }`).
- Entities re-export the generated shapes under domain names and take enum values from the generated
  `as const` objects, so a contract change breaks the build instead of drifting. Mocks use the same
  types.

`contracts:check` also runs `scripts/check-backend-names.mjs`: every permission, problem code,
feature flag and `/api/` path written in `src/` must be one the pinned backend contract lists. It
reads problem codes from `ErrorMessageMap` objects, `*_ERRORS`, `*_ERROR_CODES`,
`*_ERROR_MESSAGES` and `*_CODE` constants and `ApiError.is`, so declare them there. A pin too old to
list a kind of name prints `NOT CHECKED` for it.

Before a release, `npm run contracts:deployed -- <backend commit that is deployed>` fails when the
REST contract there is not the pinned one, and says which side is behind. After a deployment,
`npm run release:check -- <web url>` fails when the deployed page's policy would block the live
connection or the pictures ([release visibility](docs/guide/release-features.md#origins-the-browser-needs)).

Before changing contract wiring or publishing the package, read
[API contracts](docs/guide/how-to-add.md#api-contracts-decision-t22).

## Backend access and deployment

- **No backend URL is baked into the build.** The server reads `TRELLIS_BACKEND_URL` at runtime
  (`shared/api/backend.ts`); never add a `NEXT_PUBLIC_` backend URL, it would tie the image to one
  environment.
- **Session secret:** `TRELLIS_SESSION_SECRET` (base64, 32 bytes) seals the session cookie, read only in
  `shared/api/backend.ts`, never `NEXT_PUBLIC_`. Missing: every `/api` call answers 503
  `WEB_SESSION_NOT_CONFIGURED`. `TRELLIS_SESSION_SECRET_PREVIOUS` (optional) is accepted for
  decryption during a rotation; `TRELLIS_ACCESS_TOKEN_TTL_SECONDS` (optional, default 900) must match
  the backend's access-token lifetime. `TRELLIS_PUBLIC_ORIGIN` (optional, e.g. `https://app.example.test`) is the
  app origin for the write CSRF check; unset, `X-Forwarded-Proto/Host` are used. `.env.development` carries a dev-only key; see `.env.example`.
- **Browser:** calls same-origin `/api/...`. `app/api/[...path]/route.ts` proxies it to the backend
  (BFF), so there is no CORS and no backend origin in the bundle. It decrypts the session cookie and
  adds `Authorization: Bearer`; a client `Authorization`, every cookie, and a backend `Set-Cookie`
  never cross it. `Trellis-Preview` and other headers pass through. Missing config answers 503
  `WEB_PROXY_NOT_CONFIGURED`, an unreachable backend 502 `WEB_PROXY_UNREACHABLE` (SCREAMING_SNAKE
  like the backend's `ErrorCode`s).
- **Server (Server Components, route handlers):** `http.ts` prefixes requests with the backend origin.
- `GET /api/health` is the container liveness probe: 200, no auth, no backend call.
- Container build: `TRELLIS_NEXT_OUTPUT=standalone` switches `next.config.ts` to `output: "standalone"`
  (`Dockerfile`, context = repo root, filtered by `.dockerignore`); leave it unset locally so
  `npm start` works.

### Running locally (decision T23)

This repo has **no infrastructure compose file**. Postgres, Kafka, Redis, MinIO and Keycloak belong
to the backend's stack, so there are exactly two ways to run the UI:

1. `NEXT_PUBLIC_MOCK_DOMAINS=true npm run dev` — the in-browser mock backend, nothing else running.
   This is what `.env.development` does, so a bare `npm run dev` already works on port 3000.
2. A real backend started from the `trellis-backend` repo (`scripts/dev/trellis-dev.sh up` there),
   with `TRELLIS_BACKEND_URL=http://localhost:8080` and `NEXT_PUBLIC_MOCK_DOMAINS=false` in
   `.env.local`.

### CI

`.github/workflows/ci.yml` verifies source, contracts, Vitest, production
build, bundle budget and local Docker packaging. Automatic events run tests; manual dispatch can
set `run_tests=false`. No images/packages are published or deployed. Tool versions come from
`mise.toml` and package manifests. Setup and limitations: [docs/ci.md](docs/ci.md).

## Mock backend

`NEXT_PUBLIC_MOCK_DOMAINS` = `true` | `false` | comma list (`auth,notification,config`), read only in
`mocks/domains.ts`. Handlers answer with the backend's contract, typed with the generated types:
`problem(path, status, CODE, detail)`, `pageOf(items, page, size, view)` for offset pages, cursor
pages built like `notification.handlers.ts`, and `guard(request, path, permission?)` for auth (it reads the
mock session stand-in, not a header; see [mock mode and the session](docs/guide/mock-session.md)). A resource
the caller may not see (another user's, or a STAFF notice for a non-staff reader) answers **404, not
403**. Mocks use the same
constants as the app, never bare literals. Sample accounts: `mocks/auth.seed.ts` (the member has
`notification:read`; the admin also `notification:read-staff` and `notification:manage`).

## React rules

- **No `useEffect` for derived state**, user-event reactions or state chaining. Compute during render;
  react in the event handler. Effects are only for external systems (navigation, analytics, storage
  events, subscriptions). The React Compiler lint rules (`react-hooks` v7) enforce much of this.
- **Five screen states** for every data-driven screen: loading (skeleton shaped like the content), empty
  (says how to move forward), error (mapped message + retry), not found (also used for "not yours"),
  ready. Use `PageShell` with `state={screenStateOf(query, { isEmpty })}`.
- **One loading system:** shapes in `ui/loading/` (`SkeletonBlocks`, `SkeletonShapes`). Every route has exactly one
  `loading.tsx` (`shared/loading/RouteLoading`) above its page, so a page with child routes sits in an
  `(index)` group: a second boundary higher up is prefetched in its place. A section's first load draws the
  same shape (`shared/loading/LoadingRegion`); data already shown stays while refetching
  (`keepPreviousData`). A `dynamic()` drawn after its screen needs `loading:`, or it replaces the screen
  with the route's skeleton.
- Hooks in `shared/hooks/`: `useDebouncedCallback` (debounce only the expensive part),
  `useStableValue`, `useLatest`, `usePagination` / `useUrlPagination` (needs `<Suspense>`),
  `useAttemptKey`, `useFeatureFlag(key)` (typed keys, safe defaults, localStorage cache).
- **Server flags** (`shared/lib/featureFlags.ts`, `GET /api/app-config`): a new flag starts in the backend
  contract. A feature is done only when it was opened in a production build, without mocks, against the real
  backend. A change to flags, navigation or routes is merged only after the navigation smoke passed
  (`e2e/tests/release/navigation-smoke.spec.ts`).
- Gate UI with `useCan().can(PERMISSIONS.X)` or `<RequirePermission>`. Hiding is not authorization.
- `"use client"` only where browser APIs or hooks require it. Pages stay server components.

## Auth

The BFF holds the session (TL-114; record in `docs/tasks/TL-114/`). Browser JavaScript never sees an
access or refresh token.

- **Cookie:** `__Host-trellis-session` over https (`trellis-session` over plain-http dev), `HttpOnly;
Secure; SameSite=Lax; Path=/`, holding `{accessToken, accessExpiresAt, refreshToken}` sealed with
  AES-256-GCM (WebCrypto, so Node and Workers alike). The name is chosen only in
  `shared/session/session.server.ts`; crypto is `session.crypto.ts` (pure, tested).
- **Device cookie:** `__Host-trellis-device` (`trellis-device` over plain-http dev), `HttpOnly`,
  `SameSite=Lax`, a random token that outlives sign-out. The BFF sends it as `Trellis-Device` on every
  proxied call and drops any the browser sent; the backend uses it to tie a timed exam to one browser
  (`shared/session/deviceToken.server.ts`; created by the proxies and with protected and exam-link
  pages).
- **Routes** under `app/api/auth/`: `login` (backend login + `me`, answers the user view and
  `accessExpiresAt`, sets the cookie), `refresh` (rotates, answers `accessExpiresAt`), `logout`
  (revokes on the backend, always clears the cookie), `reset-password` (clears the cookie on
  success). Everything else under `/api` goes through the catch-all proxy.
- **Google:** `oauth/start` and the `oauth` callback are top-level navigations; state, nonce, PKCE
  verifier and the account link token live in short sealed cookies, one purpose each. Each attempt
  has its own cookie (at most three), so tabs do not break each other; a callback that finds a
  session signed in after the attempt began keeps it instead of opening another. The callback
  opens the same session as `login`, and `oauth/completion` then tells the page. The catch-all
  refuses `auth/login`, `auth/refresh` and `auth/oauth/**` however the path is encoded, so no
  backend token answer can reach page JavaScript, and it refuses any `.` or `..` segment.
- **Refresh is led by the browser**, never the proxy: the backend revokes a session when a refresh
  token is reused, and instances cannot share a lock. `http.ts` refreshes shortly before
  `accessExpiresAt` and on a 401 `UNAUTHENTICATED`, under `navigator.locks` (single-flight in a tab,
  serialized across tabs; the expiry is re-read after the lock so a waiting tab does not rotate
  again), then replays the request once. A 401 `REFRESH_TOKEN_INVALID` / `SESSION_REPLACED`, or a
  failed refresh, ends the session; `REFRESH_TOKEN_SUPERSEDED` (a sibling just rotated) does not.
- **CSRF:** every unsafe `/api/**` method needs `Origin` equal to the app origin (or
  `Sec-Fetch-Site: same-origin`), else 403; auth routes also need `Content-Type: application/json`.
- **Gating:** `src/proxy.ts` redirects `(protected)` routes to sign-in when the cookie is absent or
  does not open. `PROTECTED_SEGMENTS` is derived from the area registry
  (`shared/navigation/appAreas.ts`): register a new top-level protected folder there. `RequireAuth` stays as UX; the backend authorizes.
- **Entry:** a signed-in visitor on `/login` is redirected by `LoginForm` (not the proxy: the cookie can
  outlive a session the backend ended, which would loop) to the same-origin `redirect` path, else the
  first open area. Every "get started" target (header button, hero, sign-in
  success, account back link) comes from `landingFor` in the area registry, never a hand-written route.
- **Mock mode:** see [mock mode and the session](docs/guide/mock-session.md).

## i18n

- All user-visible copy goes through next-intl. Lint: `i18next/no-literal-string` (jsx-only mode, with
  an allow-list of non-copy attributes in `eslint.config.mjs`).
- One file per namespace per locale: `src/i18n/messages/<locale>/<namespace>.json`. Namespaces are named
  by area (`common`, `errors`, `auth`, `notification`), not by page. English is the reference shape and gives
  type-checked keys (`i18n/i18n.types.ts`).
- Placeholders are ICU: `{name}`, plurals `{count, plural, one {...} other {...}}`. Never build sentences
  by concatenation.
- The viewer's zone comes from `shared/lib/timeZone.ts` only: never read `Intl`'s resolved zone or
  write a zone name elsewhere. The zone the backend stores for study days is adopted by one
  `TimeZoneSync` in the protected layout.
- Times are stored and sent as UTC instants. They are shown in the viewer's local time zone (the browser's)
  through `shared/lib/format.ts`, and a time the user types is read in that zone. `APP_TIME_ZONE`
  (`Asia/Ho_Chi_Minh`) is only the fallback when no viewer zone is known (server render).
- Date-times sent to the backend always carry an offset: use `toApiDateTime`.
- Dates and numbers through `shared/lib/format.ts` with the current locale; never hardcode a locale.
- Link with `Link` / `useRouter` from `@/i18n/navigation` (keeps the locale prefix); `next/link` is
  banned by lint.

## Design tokens

All tokens live in `src/styles/tokens.css` (raw colour values, light `:root` + `.dark`) and
`src/styles/globals.css` (`@theme`: Tailwind utilities). Components use the utilities, never raw
values; `local/no-hardcoded-colors` rejects hex/rgb, palette classes, arbitrary colours and also
arbitrary or raw values that bypass the scales below (`z-[999]`, `z-50`, `duration-[350ms]`,
`duration-300`, `ease-[...]`, `animate-[...]`, `font-['Arial']`), naming the token to use.

- `rounded-full` only for things that are circles and the pill buttons inside the closing banner.
- No component adds a shadow (`shadow-raised` and `shadow-float` are `none`).
- Put `reveal` on a wrapper, never on an element that also moves on hover (both own `translate`).
- Design for 375px first.
- Noto Sans SC is loaded only on zh pages (`ZhFontLoader`, a client `next/dynamic`), so /vi and /en
  never reference its files; snippets there fall back to system CJK fonts.

Token names, values and behaviour: [design tokens](docs/guide/design-tokens.md) (read before styling).
Who owns the surface and the column width: [surface layering and width](docs/guide/astryx-ui.md#surface-layering-and-width).

Adding a token: put the value in `tokens.css` (colours) or the `@theme` block (others), add a
`@utility` in `globals.css` when Tailwind has no theme namespace for it (z-index, duration), and
document it in [design tokens](docs/guide/design-tokens.md). The lint rule reads the token names from
`globals.css`.

## Astryx and ui/

Controls come from **Astryx** (`@astryxdesign/core`); `src/ui/` holds only what Astryx does not have.
Do not write a button, input, dialog or toast by hand: use the Astryx one. **Before building or
changing a screen, read [Astryx, ui/ and page composition](docs/guide/astryx-ui.md)** (component map,
wiring, public page recipe), and read a component's props (`npm exec -- astryx component <Name>`)
before using it. The managed block at the end of this file has the CLI workflow; it overrides nothing
above: where it says "no `<div>`" or "Badge = counts only", this repo's page recipes and rules win.

Wiring (do not undo it):

- **Cascade layers:** Never import a stylesheet above it (`globals.css`), and never add an unlayered
  reset: it would beat every Astryx style.
- **Theme:** source is `src/styles/trellisTheme.ts`. Rebuild after changing the source; never
  hand-edit generated theme files. Change tokens in the source or `tokens.css`; never override Astryx
  tokens on `:root`.
- **Links:** Do not pass `as={Link}`: a Server Component cannot hand a component to a Client
  Component. `LinkProvider` already routes every `href` through next-intl.
- **Icons:** import from `@/ui/icons/lucide` (a Server Component cannot pass a plain function to a
  Client Component).
- **StyleX:** There is no StyleX compiler in the build, so do not use `xstyle`.
- **i18n lint:** Variant-like Astryx props (`statusVariant`, `startIcon`, `width`, `purpose`,
  `variant`, `size`...) are allow-listed as non-copy; `label`, `title`, `description`, `placeholder`
  are copy and must come from `t()`.

`src/ui/` and public pages:

- Components take **already-translated** text via props; `ui/` never calls `useTranslations`.
- Add a `ui/` group only when three or more components would share it.
- Colours only through semantic tokens; page columns use `Container`; check every layout at 375px
  (`document.documentElement.scrollWidth` must stay 375).
- Flat only: no gradients, glows, glass or shadows. One closing band per page. Sections use `variant`
  `canvas`, then `surface`, alternating; never two alike in a row.
- Text over a photo uses `text-on-overlay`, never `text-on-brand`. No arbitrary type sizes and no
  letter-spacing hacks.
- Time-based motion that must wait until a block is seen (a chat that types, bars that rise) goes
  through `ui/motion/InView` (arms on mount, `visible` on first sight) with the `IN_VIEW_*` classes,
  and `ui/motion/TypedText` / `features/home/components/CountUp` for text and numbers. Never pass a
  function as a child of `InView`: it is a client component and its parent may be a server one.

## File naming

- Components `PascalCase.tsx`; hooks `useThing.ts`; DataHub suffixes for the rest: `X.types.ts`,
  `X.constants.ts`, `X.api.ts`, `X.queries.ts`, `X.utils.ts`, `X.hooks.ts`.
- **No barrel files** (`index.ts`). Import the owning file.
- Tests in `__tests__/X.test.ts(x)` next to the code (tooling only for now, see "Testing policy" above).
- Generated files end in `.generated.ts`, are ignored by lint and never edited by hand.

## Lint rules

Local rules live in `eslint-rules/`, each with a RuleTester test in `eslint-rules/__tests__/`. A new
rule can exempt already-broken files through a git baseline. If git cannot answer it fails open, so
CI must set the ref explicitly (`TRELLIS_LINT_BASELINE_REF`). The rule table and baseline usage:
[lint rules](docs/guide/how-to-add.md#lint-rules).

## Bundle budget

`scripts/budget.json` holds First Load JS (gzip, root + layouts + page) per route. Over the slack: warning;
over 10%: failure; shrunk beyond the slack: a notice to ratchet the budget down. Feature changes do not
raise budgets; record intended growth with `npm run budget:check -- --update` in its own change.

## How to add...

Read [how to add](docs/guide/how-to-add.md) before adding an entity, feature, locale, message
namespace, feature flag or e2e test. Rules that always apply: a route page only renders its feature;
route constants are one `<DOMAIN>_ROUTES` object per file in `shared/constants/routes/`, with no
combined object or barrel; a message namespace exists in all three locales.

<!-- ASTRYX:START -->

Astryx v0.7.16 · 174 components
CLI: run every command as `npm exec -- astryx <cmd>` (shown below as `astryx ...`).

SETUP (once, in app entry e.g. main.tsx) — without these, components render unstyled:
import "@astryxdesign/core/reset.css";
import "@astryxdesign/core/astryx.css";

WORKFLOW — start every page from a template, never from scratch:

1. `astryx build "<idea>"` — names the template to scaffold from and the parts it lacks.
2. `astryx template <name> <path>` — scaffold it; keep its frame, gap and padding; replace the content.
3. `astryx template <Block>` for parts it lacks; `astryx component <Name>` to read props before using one.
   Changing an existing page? Keep it: skip step 2 and add blocks/components inside its sections.
   Before you deliver a build, run `astryx doctor --built <dir>`; don't deliver it if it fails.

RULES:

- No <div> — components handle all layout and spacing.
- Read `astryx docs layout` before changing a template's frame.
- Dense data = rows (Table, List/Item), not Card-wrapped lists. Badge = counts only.
- Style with component props first, then Tailwind utilities backed by tokens. No raw hex/px.
- THEMES: palettes and custom colors go through the theme, never :root overrides. To make or change a theme (colors, fonts, corners, spacing, a look from a picture), prefer the experimental theme editor over hand-written theme files: `astryx experimental theme editor new <name> --like neutral`, then `editor set <name> <thing> <value>` or `editor how "<what you want>"`; wire it with `astryx theme add <name>`; after each change look at it with `astryx experimental theme editor show <name> --png` and open the PNGs it writes (changes nothing in the app); a theme change is not done until you have looked at the pictures. In code, extend an imported theme to customize it; `theme eject <slug>` only forks source. See `astryx docs theme`.
- SELF-CHECK: re-read the file; replace any style={{…}}, raw <div>/<span>, imported .css/@apply, or hardcoded/arbitrary value (bg-[#fff], p-[13px]) with the component or a token-backed utility.

`astryx help` lists every command. Key ones beyond the workflow:
search "<query>" find any component / hook / doc / template
discover <words> integrations you could add
docs <topic> getting-started, principles, tokens, theme … (`astryx docs` lists all)
docs cli commands and API reference
docs authoring build an integration package, and every field it holds
upgrade --from <old version> --apply run after a dependency bump
<!-- ASTRYX:END -->

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
