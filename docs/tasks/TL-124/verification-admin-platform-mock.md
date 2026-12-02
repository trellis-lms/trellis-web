# Platform governance mock UI — verification

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124)

Observed 2026-12-01. P2 covers TL-129, TL-130, TL-138 and the foundation dashboard from TL-126.
P2 checkpoint: owner commit `a656dcf`. Parent: P1 `51f49b0`.
The [P3 verification](verification-admin-operations-mock.md) supersedes product wording, diagnostic
disclosure and unavailable operations sources described here. P3–P6 remain planned. These are local fixture transitions;
no enrollment, privacy, configuration, delivery or authorization API is called.

## Routes and setup

Run `NEXT_PUBLIC_MOCK_DOMAINS=true npm run dev -- --port 3100`, then use the ordinary mock login
from `src/mocks/auth.seed.ts`. All paths below have the `/[locale]/admin-preview` prefix.

| Path                                                 | Reviewable content                                                                 |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------- |
| `/`                                                  | Scoped fixture counts, source freshness, unavailable sources, attention links      |
| `/organizations`, `/organizations/[resourceId]`      | Organizations, cohort assignments and enrollments                                  |
| `/cohorts`, `/cohorts/[resourceId]`                  | Membership, instructors, assigned courses and enrollments                          |
| `/courses`, `/courses/[resourceId]`                  | Publication/version summary, enrollment suspend/restore                            |
| `/audit`                                             | Identity/workspace audit, filters, correlation and redacted detail dialog          |
| `/privacy-requests`, `/privacy-requests/[requestId]` | Monitoring, lifecycle and retention exceptions                                     |
| `/settings`                                          | Allowlisted numeric settings, range validation, diff, version history and rollback |
| `/settings/feature-flags`                            | Boolean Switch, safe defaults and versioned updates                                |
| `/announcements`, `/announcements/[announcementId]`  | Draft editor, audience/severity/scope, publish/archive, preview and timeline       |

Unknown or scope-hidden records use the shared not-found state. The shared scenario control exposes
loading, empty, error/retry, not-found and ready states, capability presets and one-shot mutation
outcomes. Reset remounts the workspace to restore its fixture model and local filters.

At the owner's request, preview routes use ordinary static feature imports with **no NODE_ENV
condition**. The layout still requires the auth mock domain; the existing protected parent owns
sign-in. The mock banner and local-only mutation feedback remain visible. This is no claim of
backend authorization or production delivery readiness.

## Design and responsive review

Uses the existing Astryx controls, Trellis semantic tokens, shared PageShell and three locales.
No dependency, palette, theme, generated client or bundle budget was changed.

The header is a single 64px row: brand left, theme and language controls right, icon-only Menu last
on narrow screens. Language uses a compact globe below `sm` and its full name above it; the ordinary
site LocaleSwitcher keeps its default appearance. The Astryx MobileNav opens from the right, closes
on navigation/Escape and disappears when entering the desktop breakpoint. Desktop keeps its sidebar.

Announcement detail now has a tinted preview header, sender/time information, clear title/body,
audience/scope footer, publication metadata, lifecycle timeline and an explicit unavailable delivery
section. Reviewed in light/dark and at 375px/1280px; header additionally checked at 640px. Page scroll
width remained within the viewport (360 at 375, 625 at 640, 1265 at 1280 with the browser scrollbar).
Tables retain their own horizontal overflow. Vietnamese, English and Chinese detail labels rendered.

## Browser behavior verified

- Opened all P2 list/detail route patterns through fixture records and navigation.
- Suspended and restored Minh Anh's enrollment, preserving two attempts and pinned version 2;
  each transition appeared in audit. Restoring an enrollment for a suspended account was rejected.
- Viewed organization/cohort membership and course assignments, audit reason/scope/correlation
  and redacted metadata, and a privacy request blocked by a retention exception.
- Rejected upload limit 999, saved 50 as version 2, then rolled back to 25 as version 3. History
  retained all versions and reasons. Changed a boolean feature flag with its safe default visible.
- Created an announcement draft, published it, then archived it. Archived content cannot be edited;
  delivery remains unavailable. Announcement-only preset cannot manage platform settings.
- Set dashboard source unavailable: counts disappear instead of showing zero. Academy scope produced
  four users and the user drill-down retained that scope and four matching records.
- Opened the right-side mobile menu, selected a destination and dismissed with Escape; compact
  language picker shows all three options with the current selection. Reload restored fixture data.

## Gates and limits

The full FE gate passed: contracts, TypeScript, ESLint, Prettier, 76 existing Vitest tooling tests,
locale parity (1,282 keys), production build and bundle budget. Astryx doctor on `src/features/admin`
reported zero failures; reviewed layout/style advisories follow the repository's semantic HTML and
token-backed layout allowance. No feature tests were added under T5.

Budget check has zero hard failures, with soft warnings and new routes not yet listed in its baseline;
no budget was increased. Locale switching in development can surface the existing root layout's
React warning about `THEME_INIT_SCRIPT` in `src/app/[locale]/layout.tsx:54`; that file is unchanged.
The locale content rendered successfully, and a direct reload clears the development overlay.

Runtime contracts, durable audit, privacy execution, invitations, current-user permissions, realtime
transport and backend policy acceptance remain outside this mock phase. AI/jobs/review dashboard
sources are explicitly unavailable until their later mock phases.
