# TL-9 — Learner mock verification

## L0 — foundation, 2026-12-04

Implemented the isolated protected `/learner-preview` home, course collection and actual
course/lesson lookup. The existing LearningShell accepts opt-in navigation, including inert
future links and descendant highlighting. Existing learner and Studio navigation remains intact.
Fixtures describe enrollment ownership, pinned versions, prerequisites, source availability and
separate official results. Personalization, voice and Tutor history start off; resetting the
preview discards in-memory edits. The header account remains the authenticated account; the
explicitly labelled scenario selector changes only the sample learner.

Browser: home, collection, Chinese lesson and English reading rendered; one main landmark.
At 375×812 the document stayed 375px wide and lesson headings retained 277–319px columns.
Mobile Menu on the right opened a drawer, exposed inert future links and closed on navigation.
Revoked enrollment and another learner could not see the previously open lesson. Switching to
Taylor showed only Business Chinese. Five screen states rendered, and error retry restored the
collection. vi/en/zh chrome rendered without raw translation keys; dark theme checked. Existing
`/learn`, `/studio` and `/account` rendered after the opt-in shell change. Temporary viewport reset.

Checks: contracts, TypeScript, zero-warning ESLint, Prettier, 76 existing tooling tests, locale
parity (2601 keys), production build and unchanged bundle budgets passed (38 warnings, 0 failures).
Astryx doctor: 12 pass, 1 source-composition warning, 0 failures. It reports native semantic markup
and token utility usage across the existing learner area; no new theme, dependency or budget.

No feature tests added (T5). Auth-mock-off layout returns notFound by source inspection; it was not
run against a real backend. Access checks here are preview behavior, not backend authorization.
No real AI, microphone, upload, privacy fulfillment, enrollment, official grade or completion
mutation. All courses are free. L1–L5 remain planned at this checkpoint.
