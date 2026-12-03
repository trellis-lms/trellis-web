# TL-3 — Instructor teaching groups checkpoint

Jira owner: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related: [TL-37](https://tama-nguyen.atlassian.net/browse/TL-37) (Instructor read-only surface) and
[TL-38](https://tama-nguyen.atlassian.net/browse/TL-38) (course-to-cohort assignment).
2026-12-03; branch `feat/TL-3-instructor-mock`, parent `f456cc7`.

I3 adds assigned-group list/detail, read-only teaching responsibility and permitted membership,
member/teacher avatars, and a dedicated Instructor course-assignment page. Group snapshots reuse
Admin P2 cohort, organization, teacher and member IDs. They do not rewrite the Admin course catalog
or its governance. Instructor course selections use I1's own published version graph. Preview grants
are explicit, time-bounded and checked against the fixed scenario time. Instructor assignment,
cohort creation and membership mutation remain administrator responsibilities. The signed-in account
is not replaced by a scenario teacher identity.

The assignment form saves editable drafts or explicitly confirms a course/version/group/deadline
and permitted-member deadline overrides. Overrides require individual reasons and remain review
proposals; they do not exclude members or define final product exception policy. Validation checks
capability, exact course/group scope, published edition, future valid date, expected assignment and
membership revisions, permitted exception targets and duplicate group/course/edition combinations.
Timezone input is explicit UTC+07:00; display uses that zone independently of the browser timezone.
Confirmed assignments are view-only. Duplicate input offers the existing assignment rather than
silently replacing it. Assignment does not enroll learners or move pinned learning records.

Notification failure is independent from core assignment: confirmed assignment data remains while
notification status shows failed or pending simulation. No notification is actually sent. A separate
collapsed scenario control changes membership so stale drafts can be reviewed. Removed-member
exceptions require explicit removal; they are not silently dropped. Form drafts survive closing and
reopening and page-state retries through the existing session provider. Reset/persona transitions
clear form drafts and generation checks reject stale commands.

New cohort routes are mock-only and look up their actual IDs. Unknown/unauthorized/expired groups
use the unavailable view. Existing Instructor assignment routing keeps its prior composition when
mocking is off; the Learner assignment page is unchanged. Shared navigation adds teaching groups
and renames Instructor course assignments only when the Studio layout enables the mock surface.
No runtime API, token, generated contract, backend persistence, real message or Jira status changes.

Browser checks: assigned group/detail rendered three members and the Admin P2 teacher; an English
published edition was assigned with an individual deadline override; an invalid calendar date was
rejected; simulated notification failure retained the assignment. Repeating a group/course/edition
was rejected and opened the existing view-only record without Save. The reader had no assign action;
an out-of-scope group deep link disclosed no member data. The 375px dialog stayed within the viewport,
and light/dark styling was inspected. Other mutation failure, stale membership, expiry and locale
branches were reviewed in source; en/vi/zh key and placeholder parity is checked mechanically.
Loading/empty/error/not-found continue to use the existing Instructor preview frame.

Validation uses the repository pre-push gate and existing 76 tooling tests; no new feature tests
under T5. Budget thresholds are unchanged. I4 (delegated submissions and grading) is next; Admin P6
remains deferred.

Final checkpoint: contract checks, typecheck, zero-warning lint, formatting, 76 tooling tests,
i18n parity (2,228 keys), production build and bundle budget passed. Bundle budget had zero hard
failures; no budget thresholds were changed.
