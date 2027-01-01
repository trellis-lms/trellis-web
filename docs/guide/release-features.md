# Release visibility

The release baseline is frontend PR #24, merged into main at `1fa1011`.

`src/shared/lib/releaseFeatures.ts` owns build-time visibility. The proxy returns 404 for a disabled route before rendering or authentication. Locale-aware links, including Astryx links, hide disabled destinations. API authorization remains enforced by the backend.

Set these variables before building; the `Dockerfile` takes them as build args with the same defaults. VIDEO, REGISTRATION and PASSWORD_RECOVERY are on unless set to `false`; the others are on only for the literal `true`. Rebuild after changing them. `.env.example` and `.env.development` carry the same defaults, so local development matches what ships.

A group is a gate over a URL prefix for screens without a backend. A screen that reads the API has its own open rule in `src/shared/navigation/appAreas.ts` (`INTEGRATED_LEARNER_ROUTES`, `INTEGRATED_STUDIO_ROUTES`) and does not follow its group. `src/shared/navigation/__tests__/releaseRoutes.test.ts` lists the pages that stay closed with the default switches, and fails for any other page, link builder, menu entry or notification that does not open.

| Variable prefix `NEXT_PUBLIC_FEATURE_` | Default | What it still closes when off                                                                     |
| -------------------------------------- | ------- | ------------------------------------------------------------------------------------------------- |
| LEARNING                               | false   | Any `/learn` screen without an open rule, and the home page's learning journey                    |
| STUDIO                                 | false   | Sample teaching screens (learners, activity, grading, question import), `/educators` and its band |
| ADMIN_PREVIEW                          | false   | `/admin-preview`: mock governance, audit, AI and operations screens                               |
| VIDEO                                  | true    | `/video`: the library, study pages and home showcase                                              |
| MESSAGING                              | false   | `/learn/messages`, `/studio/messages`, message notifications and the "message teacher" button     |
| REGISTRATION                           | true    | `/register`, `/verify-email`                                                                      |
| PASSWORD_RECOVERY                      | true    | `/forgot-password`, `/reset-password` and the sign-in page's link to them                         |

The `/admin-preview` screens run on sample data, so only a development build has them: their route
files are `*.preview.tsx` (`pageExtensions` in `next.config.ts`). A production build answers 404
whatever the flag says.

With the defaults, the student and teacher homes, classes, exams and their results, live challenges, review, practice, mistakes, video lessons, the question bank, the score table, notifications, account and admin are open.

Release gates are independent of app-config feature flags and localStorage. For video, both the release gate and the existing app-config flag must be enabled. A cached app-config flag cannot override a disabled release gate.

Production always disables the in-browser mock backend, even when `NEXT_PUBLIC_MOCK_DOMAINS` is accidentally set. For local mock review, explicitly enable the needed release groups and set the relevant mock domains. Existing mock-only layouts still require mock auth.

## Origins the browser needs

The Content-Security-Policy and the public pages are fixed when the app is built. Without the origins below a production
build looks fine and blocks the live challenge and every picture, with nothing on screen.

| Build variable          | Value                                                                                                           |
| ----------------------- | --------------------------------------------------------------------------------------------------------------- |
| `TRELLIS_LIVE_ORIGINS`  | Origin of the backend's `TRELLIS_LIVE_CHALLENGE_PUBLIC_URL`, e.g. `wss://api.example.test`                      |
| `TRELLIS_MEDIA_ORIGINS` | Origin of the backend's `TRELLIS_S3_PUBLIC_ENDPOINT` (`TRELLIS_S3_ENDPOINT` when that is blank)                 |
| `TRELLIS_PUBLIC_ORIGIN` | The address people open, e.g. `https://app.example.test`: canonical links, the sitemap and link pictures use it |
| `TRELLIS_RELEASE_BUILD` | `true` where the result is shipped: the build fails when an origin is missing or is not a bare origin           |

Set `TRELLIS_PUBLIC_ORIGIN` both for the build and for the running server. A build without it gives
shared links no picture and no canonical address.

The same release build also needs the two facts printed on `/privacy` and `/terms`, and fails without
them. Other builds show a marked placeholder instead.

| Build variable              | Value                                             |
| --------------------------- | ------------------------------------------------- |
| `NEXT_PUBLIC_OPERATOR_NAME` | Who runs this deployment                          |
| `NEXT_PUBLIC_CONTACT_EMAIL` | The email address for questions and data requests |

`/about` shows a contact read when the server runs, not at build: `TRELLIS_CONTACT_EMAIL` (unset, the
address above) and `TRELLIS_CONTACT_URL`. With neither and no address above, it has no contact section.

The text of those pages is in `src/i18n/messages/<locale>/legal.json` and describes this application
with its standard backend deployment (retention, backups, outside services). Check it against the
deployment, and move `LEGAL_VERSION_DATE` (`src/features/legal/shared/legal.constants.ts`) with any
change of meaning.

- Docker: pass all of them as `--build-arg` (example in the `Dockerfile`). Such an image belongs to one
  environment.
- Cloudflare: set all of them as build variables of the production build; `cf:build` reads them the same
  way. Previews without a backend leave them unset.
- Laptops and CI leave `TRELLIS_RELEASE_BUILD` unset and build as before.

After every deployment, with the values of the deployed backend:

```bash
TRELLIS_LIVE_CHALLENGE_PUBLIC_URL=wss://api.example.test \
TRELLIS_S3_PUBLIC_ENDPOINT=https://storage.example.test \
  npm run release:check -- https://app.example.test
```

It reads the policy of the deployed sign-in page and fails when it would block either of them. It also
catches a build that was made without `TRELLIS_RELEASE_BUILD`.

## Manual checks

Before building, run `npm run contracts:deployed -- <backend commit that is deployed>` with the backend
checkout alongside (or in `TRELLIS_BACKEND_DIR`). It must pass: a web ahead of or behind the deployed
backend can wait for a field, flag or permission that never comes, with nothing on screen.

1. Build with the default release variables and `NEXT_PUBLIC_MOCK_DOMAINS=false`. Open home in vi/en/zh and check desktop and 375px navigation. Disabled feature links and search UI should be absent.
2. Request `/en/studio/learners`, `/vi/studio/activity`, `/zh/learn/messages`, `/en/educators` and `/en/admin-preview/ai/providers`. Each should return 404, including direct navigation and refresh. `/en/learn/results` asks a signed-out visitor to sign in.
3. Run `e2e/tests/release/navigation-smoke.spec.ts` with a student, a teacher and an administrator against the configured backend.
4. Sign in with a redirect query pointing at `/studio/learners`. The sign-in should land on the role's home instead.
5. In local development, set one release flag true with its required mock domains, restart, and verify that group's routes and links. Restore false afterward.
6. Build production with `NEXT_PUBLIC_MOCK_DOMAINS=true` and confirm mock sign-in is disabled and requests go to the configured backend.

Document the tested SHAs, environment and actual results. Existing integration evidence supports the baseline selection; these instructions do not claim a new full-stack acceptance run.

## Verification of this change

Production build, contract generation check, TypeScript, ESLint, formatting, 102 tooling tests and locale parity passed. Bundle budget completed with zero failures and existing size warnings. Headless Chromium checked disabled direct URLs (including encoded and dotted paths), absent disabled home links and search input for vi/en/zh at 375px, and desktop home rendering. The real backend/AI acceptance flows were not rerun during this visibility change.
