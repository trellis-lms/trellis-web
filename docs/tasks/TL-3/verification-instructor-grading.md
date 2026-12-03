# TL-3 — Instructor delegated grading checkpoint

Jira owner: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related: [TL-15](https://tama-nguyen.atlassian.net/browse/TL-15) and
[TL-32](https://tama-nguyen.atlassian.net/browse/TL-32).
2026-12-03; branch `feat/TL-3-instructor-mock`, parent `ee71906`.

I4 adds a scoped review queue and actual-ID submission detail with learner avatars, the submitted
response, attachment metadata, and pinned course, assessment, question and rubric editions. Ungraded
work has an explicit ungraded state rather than a zero score. Course/cohort assignment and explicit
time-bounded submission delegation are separate access paths. Read, grading-guide access and grade
write are independent capabilities. Expired, revoked, cross-course and unknown submissions use the
same unavailable view; delegates do not gain the course-wide learner list or question bank.

The grading form derives its total from every pinned criterion. Whole-score ranges and rubric
criteria are review presets, not approved product grading policy. Saving private feedback does not
record a grade or release feedback to learners. Recording or adjusting a score requires a reason,
an impact review and explicit confirmation. Every permitted write appends actor, time, scores,
feedback and reason; the first score and preceding adjustments remain intact. Pending writes are
guarded against repeated submission. Every command rechecks current scope, permission, rubric
consistency, expected submission revision and the preview generation.

Failure preserves input. A concurrent-review scenario adds an actual newer history entry; stale
confirmation is rejected, shows that history and requires explicit acknowledgement before retrying
with the preserved proposal. Reset/persona transitions clear drafts and invalidate pending commands.
Newer sample rubrics do not replace the rubric pinned to an earlier submission. Existing course and
question transitions preserve the added submission state. Manual assessment publication stays
blocked pending review of grading policy. There is no feedback-release, appeal or student-message
workflow implied by this preview.

The existing queue keeps its prior composition when the mock auth domain is disabled. New detail
routes are unavailable outside the mock composition. No API, backend persistence, generated client,
auth token, real file transfer, notification or Jira status changes were made. Browser fixture
capability checks demonstrate UX behavior; real authorization belongs to future backend contracts.

Browser verification covered:

- Academy queue: two submissions, one ungraded; Research queue: only its own learner and 5/6 score.
- Private feedback saved without creating a grade; an out-of-range criterion rejected; first grade
  recorded only after confirmation, then concurrent changes preserved a 3 → 1 → 4 history.
- An adjustment save failure retained the previous 3-point grade and 4-point proposal; retry
  appended the adjustment successfully.
- Read-only delegation showed the response without grading inputs or guide; explicit grading
  delegation exposed both. Expired delegation and revocation displayed no learner response/name.
- Search with no matches gave filter guidance; the page error state recovered through Retry.
- Detail and confirmation at 375×812 in dark mode; the dialog stayed within the viewport without
  horizontal overflow. Light mode and vi/en/zh interface copy were inspected. Fixture question and
  rubric content intentionally retain their authored language.

Loading/empty/not-found presets, unknown IDs, reader-only capability and remaining boundary paths
were reviewed in source. A development-only React script-tag warning appeared during locale
navigation; the localized screen rendered. Console cleanliness is not claimed by this checkpoint.

Final gate passed: contract drift checks, typecheck, zero-warning ESLint, Prettier, all 76 existing
tooling tests, i18n parity (2,303 keys), production build and bundle budget. Budget had zero hard
failures; existing growth/new-route warnings remain and thresholds were not raised. Astryx doctor
reported 12 passes, one source-purity warning and zero failures; native semantic markup and
token-based utilities remain consistent with the existing Studio frame. Production-manifest audit
found no Instructor answer-bearing chunk among the 12 Learner/search initial route bundles it
examined. No feature tests were added under T5.

I5 (document review and safe unpublish/access lifecycle) is next. Admin P6 remains deferred.
