# TL-124 — Account profile and grouped access correction

Jira context: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124).
Owner-requested account-page extension after Admin P5; verified 2026-12-03.
Parent: shell correction `a7a6c95`. Branch: `feat/TL-124-admin-content-mock`.

The account page now uses a horizontal avatar/identity summary, balanced organization and security
sections, and compact access groups. The two original seed accounts have explicit, labeled preview
metadata selected by stable account ID when auth mocking is enabled. Name/email remain owned by
useMe. The Admin sample displays the same full capability catalog used by the Admin persona: 29
actions in 12 feature groups. The member preview and runtime view retain actual API permissions;
a notification-management permission alone never implies system-administrator status.

Groups can expand individually or all together. The first two open initially. Each action uses a
small Astryx read-only checkbox in a compact divided row, without large tinted per-action tiles
or repeated granted labels. All descriptions and labels use product language. Native role/capability
codes are absent from the default view. Unknown runtime permission codes remain available only in
a separate collapsed explanation. No permission update, grant command or token change was added.

The profile includes organization, team, management scope, joined date, email verification and last
sign-in from clearly labeled mock metadata. Current interface language and appearance reflect real
UI settings. Runtime fields not provided by the account contract say so rather than inventing data.
Avatar initials use the account display name; there is no upload or profile-photo API in this change.

The public header places its mobile Menu on the right, uses compact account access on phones,
keeps the administration link reachable in the phone menu, and defers full navigation/search to
breakpoints where they fit. Relevant Vietnamese/Chinese header labels were localized.

Browser evidence: Vietnamese, English and Chinese profile/details/access rendered without raw
translation keys. Expanding all groups exposed 29 checked, read-only checkboxes; collapsing hid the
rows. Space on a read-only checkbox retained its checked state. At 375×812 the document scroll width
matched its 360px client area (15px vertical scrollbar), with no horizontal overflow. Desktop client
and scroll widths matched. Light/dark appearance updates were checked, including the live preference
label. Account display changes do not alter the current user's API permissions.

Checks: contracts, strict typecheck, zero-warning lint, format, existing 76 tooling tests, locale
parity (1,878 keys), production build and unchanged bundle budgets. Bundle check reported zero failures and unchanged thresholds. Astryx doctor reported zero failures
with the known generic source-purity warning. No feature tests were added under T5. The
known root-layout script warning during locale client navigation is outside this correction.
No backend schema/contract, real security setting, permission grant or Jira status changed.

Admin P6 remains deferred. Instructor I0–I6 follows this owner-requested correction.

## Visual refinement — 2026-12-04

Owner requested more hierarchy, then narrowed the direction to restrained Design System styling.
The final profile uses the existing info-subtle surface and a surfaced avatar frame/contact panel.
Organization and security use neutral canvas headers and standard IconTile accents. Access groups
use the same blue icon treatment, a subtle section header and a quiet open-state border. No large
brand fill or multicolored panels remain. Read-only checkboxes and group behavior are unchanged.

Browser checked the final light desktop and dark 375×812 layouts. Document/client widths both
375px on mobile; all four sections remained 343px wide, with readable identity and full email.
No theme token, copy, permission, fixture or dependency changed. Temporary viewport reset.
This owner follow-up is a separate TL-124 commit on the current Learner branch to avoid another
branch; Learner L0 is already committed and pushed as `21d3ee2`.

Final checks: contracts, TypeScript, ESLint, Prettier, 76 tooling tests, 2601-key locale parity,
production build and unchanged bundle budgets all passed (38 warnings, 0 failures).
