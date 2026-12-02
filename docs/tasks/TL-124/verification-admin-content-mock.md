# TL-124 — Admin content and teaching material mock checkpoint

Jira: [TL-124](https://tama-nguyen.atlassian.net/browse/TL-124), covering
[TL-134](https://tama-nguyen.atlassian.net/browse/TL-134) and
[TL-135](https://tama-nguyen.atlassian.net/browse/TL-135). Both story descriptions and acceptance
were read on 2026-12-02; observed status was To Do. Verification: 2026-12-03.

Parent: Chat `9b038d1`, following Admin P4 `d1f5c1c`.
Branch: `feat/TL-124-admin-content-mock`. This is P5 mock UI, not runtime Jira completion.
The owner deferred Admin P6 and requested Instructor phases next.

## Delivered behavior

Five localized protected routes: question list, question detail, related-question comparison,
teaching material list and teaching material detail. Shared navigation, dashboard and activity
history compose the same session-local content model. Reload/reset restores the fixtures.

The review queue leads with recognizable content titles, review status, plain-language problems
and a next action. Learning goals, scores and versions are secondary evidence; internal identifiers
and document hashes require diagnostics permission and remain collapsed. At phone widths the two
lists use stacked rows rather than a wide table. All controls use Astryx and Trellis tokens.
The owner's screenshot exposed stale development namespace registration; restarting the dev server
loaded the registered adminContent namespace. Fresh locale renders display messages, not keys.

Review supports individual and atomic bulk approval/rejection with expected revisions, a reason,
confirmation and separate answer verification. Duplicate wording, ambiguous prompts, unsuitable
choices, invalid answers and unavailable sources block approval. Rejection preserves history.
An approved question already used in an attempt is read-only; its source version and attempt
reference stay pinned. Related-question comparison accepts two or three items.

Teaching materials show ownership, permission, reviewed evidence, document versions, quality evidence
and related questions/AI work/teaching artifacts. Unknown or withdrawn permission hides source text
and blocks use immediately, independently of older search data. Approving permission for the
unprocessed handout still leaves document processing pending. Search updates reuse the existing
Operations recovery workflow; this phase adds no second indexing engine or real upload workflow.

AI retry/start/completion now checks exact source version and organization against the shared
content model before reserving more resources or producing output. Withdrawal hides existing
AI output and tool evidence. Cancellation and usage reconciliation remain available so existing
work can still be accounted for. Question outputs additionally require answer-review capability.

Content reviewers are limited to Academy, can review questions and see answer keys, and cannot
change source permission. Data stewards manage source permission and request authorized search
updates without answer keys or question approval. Auditors can read permitted material without
answer keys or decision controls. Scoped or unavailable record lookups do not reveal titles.
These are fixture capability checks, not claims of backend authorization.

## Verification evidence

Browser walkthroughs on localhost included:

- All five routes through visible navigation, including a two-question comparison and pinned original.
- Individual approval blocked without answer verification, then succeeded after verification; input
  survived the blocked submit. The status changed in the shared model.
- Bulk selection containing a valid draft and a duplicate was blocked as a whole; neither was
  approved. The mobile dialog retained reason/confirmation after failure.
- Withdrawing the English guide permission immediately removed its completed AI draft and evidence.
- Recording known permission with evidence for the imported handout still showed processing pending.
- Read-only auditor viewed permitted question wording and options, but no answer key, technical
  diagnostics or approval controls.
- English, Vietnamese and Chinese review screens contained localized labels and actionable guidance.
  The sample English learning content intentionally retains its own language.
- Phone viewport 375×812: document scroll width 360 with a 15px browser scrollbar, no page overflow;
  question lists use stacked items; detail/dialog text and right-side Menu remain contained.
  Desktop, light and dark rendering were inspected.

A fresh Vietnamese load had no browser console errors. The existing shared screen wrapper was
checked in loading, empty, error/retry, not-found and ready states;
new details use actual scoped fixture lookups. The existing tooling suite remains unchanged under T5.
Historical browser console entries from the stale namespace preceded the dev restart; locale client
navigation also retains the pre-existing root theme-script warning.

Checks: contracts, typecheck, zero-warning lint, format, 76 existing tooling tests, three-locale
parity, production build and bundle budget. No budget threshold, generated contract, dependency,
backend implementation, real delivery or Jira status was changed. Result: all gates passed; 76 tooling tests, 1,811 locale keys, zero failing bundle budgets
(38 existing budget warnings, thresholds unchanged). Astryx doctor on the source project reported
12 passes, one generic source-purity warning and zero failures; native semantic layout follows
the repository override.

## Runtime boundaries

Dataset/version/rights, question review, optimistic concurrency and audit transport still require
backend contracts. Quality scores and checks are illustrative; no assessment validity, automatic
semantic detection, license verification, ingestion, search synchronization, actual learner attempt
or legal review is performed. Publishing a lesson, changing grades and approving AI output remain
separate actions. Admin P6 evaluation/analytics and specialist extension plans remain unimplemented.
