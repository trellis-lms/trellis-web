# Release visibility

The release baseline is frontend PR #24, merged into main at `1fa1011`.

`src/shared/lib/releaseFeatures.ts` owns build-time visibility. The proxy returns 404 for a disabled route before rendering or authentication. Locale-aware links, including Astryx links, hide disabled destinations. API authorization remains enforced by the backend.

Set these variables before building. Only the literal `true` enables a group, except VIDEO, which is on unless set to `false`. Missing values and `false` keep the other groups hidden. Rebuild after changing them. `.env.example` and `.env.development` set every group to false except VIDEO (true), so local development matches what ships.

| Variable prefix `NEXT_PUBLIC_FEATURE_` | Routes                                           | Reason for default false                                                                          |
| -------------------------------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| LEARNING                               | `/learn`, `/assessments`, `/study-packs`         | Fixture-backed learner and assessment workflows                                                   |
| STUDIO                                 | `/studio`, `/preview`, `/educators`              | Authoring and preview still include fixture-backed workflows                                      |
| LEARNER_PREVIEW                        | `/learner-preview`                               | Includes mock AI tutor, pronunciation and practice screens                                        |
| ADMIN_PREVIEW                          | `/admin-preview` except users and maintenance    | Mock governance, audit, AI and operations screens                                                 |
| OVERVIEW                               | `/home`                                          | Mock overview read model                                                                          |
| VIDEO                                  | `/video`                                         | Default true: integrated end to end. Set false to hide the library, study pages and home showcase |
| CATALOG                                | `/courses`, `/catalog`, `/pricing`, `/resources` | Sample catalog and marketing data                                                                 |
| SEARCH                                 | `/search`                                        | Sample search data                                                                                |
| REGISTRATION                           | `/register`, `/verify-email`                     | Full current end-to-end delivery not verified in the sign-in evidence                             |
| PASSWORD_RECOVERY                      | `/forgot-password`, `/reset-password`            | Full current end-to-end delivery not verified in the sign-in evidence                             |

Enabled baseline includes video, home, native login/account, notifications, admin entry, user directory and maintenance. Sources include web PRs #5, #20–22 and #24, backend PRs #17–18, and `docs/tasks/TL-115/evidence-native-sign-in.md`. Registration and recovery are conservative release decisions pending verification. Static home content remains, while learning and educator sections follow their release gates.

Release gates are independent of app-config feature flags and localStorage. For video, both the release gate and the existing app-config flag must be enabled. A cached app-config flag cannot override a disabled release gate.

Production always disables the in-browser mock backend, even when `NEXT_PUBLIC_MOCK_DOMAINS` is accidentally set. For local mock review, explicitly enable the needed release groups and set the relevant mock domains. Existing mock-only layouts still require mock auth.

## Manual checks

1. Build with all release variables false (VIDEO included) and `NEXT_PUBLIC_MOCK_DOMAINS=false`. Open home in vi/en/zh and check desktop and 375px navigation. Disabled feature links and search UI should be absent.
2. Request `/en/learn`, `/vi/studio`, `/zh/learner-preview/tutor`, `/video`, `/en/admin-preview/ai/providers`, and `/en/learn/courses/example.test`. Each should return 404, including direct navigation and refresh.
3. Sign in and verify account, notifications, admin users and maintenance still work against the configured backend. Follow permissions for the signed-in account.
4. Sign in with a redirect query pointing at `/learn`. The landing page should fall back to account.
5. In local development, set one release flag true with its required mock domains, restart, and verify that group's routes and links. Restore false afterward.
6. Build production with `NEXT_PUBLIC_MOCK_DOMAINS=true` and confirm mock sign-in is disabled and requests go to the configured backend.

Document the tested SHAs, environment and actual results. Existing integration evidence supports the baseline selection; these instructions do not claim a new full-stack acceptance run.

## Verification of this change

Production build, contract generation check, TypeScript, ESLint, formatting, 102 tooling tests and locale parity passed. Bundle budget completed with zero failures and existing size warnings. Headless Chromium checked disabled direct URLs (including encoded and dotted paths), absent disabled home links and search input for vi/en/zh at 375px, and desktop home rendering. The real backend/AI acceptance flows were not rerun during this visibility change.
