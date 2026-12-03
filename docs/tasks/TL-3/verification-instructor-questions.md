# TL-3 — Instructor question authoring checkpoint

Jira: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related stories: [TL-27](https://tama-nguyen.atlassian.net/browse/TL-27) and
[TL-91](https://tama-nguyen.atlassian.net/browse/TL-91).
Date: 2026-12-03. Branch: `feat/TL-3-instructor-mock`; parent `fbe4dbf`.
The owner requested the next Instructor phase after the I1 checkpoint. Admin P6 remains deferred.

## Implemented behavior

The protected Studio question bank now filters assigned teaching courses, question format and
usage state, with distinct empty/no-match guidance. New question and ID-based detail routes add
single-choice and explicit exact-answer sample authoring. Existing question IDs and revision IDs,
including the assessment's `rev-2` and `rev-3` selections, are retained. The root question owns its
course and concurrency revision; each question edition owns its own wording, options, answer key,
points, language, difficulty, skill and teaching explanation. Legacy metadata is not treated as the
answer payload for every historical revision.

Published course editions, current assessment drafts and completed sample attempts resolve their
selected question edition from this graph. Used editions are read-only. Creating a revision copies
its payload into a separate draft and records a change explanation; it does not move references.
History and side-by-side comparison expose the saved content, including keys only when the current
preview responsibility permits them. One editable edition per question is explicitly a preview
preset. Unsupported formats remain view-only instead of acquiring new scoring behavior.

Single choice preserves option identity when reordered with keyboard-accessible buttons. Validation
rejects missing wording, invalid metadata/points, empty or duplicate options/IDs and a missing key.
Exact-answer samples require a distinct, nonempty answer set. The one-to-one-hundred points range
and two-to-six options range are review presets, not approved runtime grading policy. Case, accent,
normalization and actual exact-match scoring remain open and are explained in the UI. This change
performs no learner grading.

The existing assessment route now looks up its actual ID and shows the selected revision payload
and points. Adding, replacing or removing a question requires its own assessment-edit capability,
exact course/draft scope, expected course revision and confirmation. Confirmation explains the
current-draft impact and provides the saved content/key for review. Replacement shows old/new
points. Unsubmitted question edits block adding or selecting that edition. A sticky seal prevents
removing a draft reference from reopening formerly used wording for editing. Earlier published
course snapshots and completed-attempt references retain their original question selections.
I1 preflight now resolves actual selected question payloads instead of trusting readiness metadata.

All transitions run in the session-local model; no API, mock HTTP handler, real permission catalog,
auth token, generated contract, backend data or Admin review workflow is added. Question read,
question edit, answer-key read and assessment edit are separate preview capabilities. The read-only
instructor preset has no answer keys; the course-view assistant does not gain question access.
Unknown and unassigned IDs show the same unavailable state. Reset/persona generations reject stale
submits; reset clears local drafts. New-question retries have a stable local creation key, and a busy
guard blocks repeat submissions. Form drafts survive Studio navigation and page errors. Locale
navigation or reload resets the session model, as in I1.

The previous question bank and assessment author components are preserved behind the existing
mock-off composition. New-only routes return not found when auth mocking is off. That composition
was reviewed in source; no real backend session was used for integration verification. UI uses
Astryx controls, semantic Trellis tokens, mobile Menu and vi/en/zh copy. Dialogs and preview page
bodies load on demand; no budget is raised to accommodate the feature.

## Browser evidence

- Created r3 from frozen r2, reordered the correct choice and verified that its content stayed
  selected. A zero-points save was rejected. Simulated failed/conflicting saves retained the draft;
  conflict required comparison acknowledgment. Saving r3 changed its wording and points while r2
  kept its old wording/key/two points and had no editable form.
- The assessment initially kept r2 and four total points. Explicitly replacing r2 with r3 changed the
  current draft to five points; its published v1 still showed r2. The referenced r3 became read-only.
- Created an exact-answer question after checking the empty-answer error. Its text and answer set
  survived leaving/reopening the new form. A double-click submission produced one new question.
- An unsaved exact-answer edit blocked assessment addition. Saving it allowed explicit addition;
  the draft total changed from two to three points while published v1 stayed unchanged. Removing
  the added question changed only the draft, and the removed question edition stayed read-only.
- Loading/empty/error states hid the form; retry restored an unsaved question draft. Search with no
  matches gave filter guidance. The view-only filter isolated the unsupported essay fixture, which
  exposed no form or revise action.
- The reader preset had no form/key disclosure. Assistant and Research presets could not open an
  Academy question. Research's bank showed only its own sample. Fresh unassigned/unknown question
  and unknown assessment links shared an unavailable view and had no console errors.
- Question bank, editor, comparison and removal confirmation stayed within 375px. Mobile Menu
  opened and navigated correctly. English/Vietnamese/Chinese forms rendered without raw instructor
  message keys; Chinese dark-mode styling was visually inspected. The existing root theme-script
  warning during client locale changes remains a known baseline limitation.

## Validation

Contracts, typecheck, zero-warning lint, formatting, all 76 existing tooling tests and locale parity
(2,174 keys) passed. Production build and bundle budget passed with zero hard failures. A production
client-manifest audit identified the Instructor answer-payload chunk and found it in none of twelve
Learner/assessment/search route entry sets. Source imports also keep the new answer fixtures inside
Instructor code. This verifies the shipped preview dependency boundary, not real API authorization.
Astryx doctor reported 12 passes, one general source-purity warning and zero failures.
No feature tests were added under T5.

Next: I3 — teaching groups and course assignments. QTI/LTI, delegated grading, document review and
access withdrawal remain in their planned later phases; no Jira status was changed.
