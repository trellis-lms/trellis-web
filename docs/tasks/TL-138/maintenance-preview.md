# TL-138 — Maintenance Mode mock

2026-12-04. Owner requested an Admin configuration screen with on/off control and editable notice,
a maintenance page, and access retained for Admin. The owner chose **mock UI and flow first**.

## Implementation

- Admin settings has a Maintenance Mode entry and `/admin-preview/settings/maintenance` screen.
- Edit title and plain-text message, preview the visitor experience, review the impact and confirm.
  Empty enabled messages and oversized input cannot be applied. A read-only persona cannot save.
- Browser-local storage owns the mock setting, revision and last 20 audit entries. Changes persist
  through reload and notify other tabs on the same origin. A stale form must load the current revision
  before saving; storage failure preserves the form and reports an error.
- The root mock gate replaces application content for visitors and non-admin sample users while
  maintenance is enabled. It waits for session/current-user resolution before rendering protected
  content. Switching accounts reevaluates the gate.
- Only the explicit sample Admin identity is exempt. The login route remains reachable for Admin
  recovery; entering an Admin URL or having an arbitrary signed-in session does not bypass the gate.
- `/maintenance` provides the standalone notice and check/sign-in actions. Disabling maintenance
  restores the originally requested page; no original path is overwritten by a redirect.
- The gate and routes are available only when the auth domain is explicitly mocked. No NODE_ENV
  security condition, backend request filter, API status change or real permission grant is added.

All fields render as text, with semantic colors and compact Astryx controls. Long text wraps and
keeps the page within a 375px viewport. The setting is deliberately separate from the ephemeral
Admin sample workspace because it must survive navigating to public routes and switching accounts.

## Limits and follow-up

This does **not** block API access, different browsers/devices or other users on a deployed system.
It is not production authorization or a distributed maintenance lock. Browser storage is a review
fixture, not durable platform configuration. Runtime delivery requires an authorized backend setting,
server-side request checks, explicit privileged bypass and authentication/recovery policy, caching,
audit and operational recovery review. No feature tests were added under T5.

## Verification

Browser flow verified: enabling with a required message and confirmation; Admin access retained;
reload persistence; another tab updating the notice triggers a stale-edit warning without clearing
input; anonymous and member sessions receive the dynamic notice, including at an Admin URL;
Admin can sign in again, disable maintenance and restore access. The sample is left disabled.

Owner layout feedback replaced the two-column cards with a single aligned configuration panel.
Desktop uses shared label/input columns; mobile stacks the fields. Visitor preview is an on-demand
dialog and recent changes are collapsed below the form. The final desktop and mobile dark layout
were inspected; the 375px document stays 375px. No backend or device-wide enforcement is claimed.

Mechanical checks: contracts, TypeScript, zero-warning ESLint, Prettier, 76 tooling tests, locale
parity, production build and unchanged bundle budgets. Astryx doctor has no failures (one source
purity warning for native layout/markup).

## Root gate hardening (owner amendment, 2026-12-04)

All localized app children, including chrome and page analytics, sit behind the maintenance gate.
Enabled or unreadable configuration withholds app content until the current authenticated user is
verified as the mock Admin. Fetching/error states do not reuse a cached Admin decision. Exact login
route shows a minimal Admin recovery form without public navigation; authenticating as a member
does not bypass maintenance. Storage clear, cross-tab changes, focus and page restoration refresh
the local state. This remains browser-local mock enforcement, as explicitly chosen by the owner.

TypeScript, lint and locale parity checked for the hardening; full integration/browser evidence will
be recorded with the completion checkpoint on the same branch.

Owner refinement: the public maintenance notice has **no Admin sign-in button**. Direct admin URLs
show the minimal recovery form to an unauthenticated/non-admin visitor; only verified Admin receives
admin children. The form now uses a Switch and direct Save changes action, with pending changes
applied only on save, preserving validation, stale-revision review and local audit.

Observed: enabled mode blocked a guest and a successfully authenticated member, including direct
English Studio navigation, while the verified Admin retained Studio and admin-settings access.
The recovery route rendered no public header/footer. Further toggle/save verification follows.
