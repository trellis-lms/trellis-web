# TL-3 — Five question types and complete attempt review

Jira owner: [TL-3](https://tama-nguyen.atlassian.net/browse/TL-3).
Related: [TL-27](https://tama-nguyen.atlassian.net/browse/TL-27), [TL-91](https://tama-nguyen.atlassian.net/browse/TL-91), [TL-32](https://tama-nguyen.atlassian.net/browse/TL-32).
2026-12-03. The owner explicitly expanded the initial two-type mock to five question types.

Authoring supports single-choice, multiple-answer, true/false, short exact-answer and free response.
Multiple-answer keys are explicit stable option IDs; true/false has two stable options; free response
requires teaching guidance and is not automatically graded. Existing frozen revision payloads and
completed attempts are preserved. Missing/invalid keys and duplicate options still fail validation.

The assessment catalog creates editable course draft assessments with linked lessons and sample
settings for duration, attempt limit and feedback visibility. Existing assessments expose selected
revisions and the learner rehearsal page. Rehearsal responses stay local to that page; no live
attempt, timer, grade or feedback release is implied. The complete-attempt list/detail uses frozen
course/question references and recorded objective score examples. Pending free responses remain
ungraded and make the total provisional. Manual review links to I4; its latest append-only entry
feeds the displayed total. Delegated single-submission access does not grant complete-attempt access.

Browser walkthrough created an assessment draft, rehearsed the five-type example, selected multiple
answers and a short answer, and confirmed rehearsal created no grade. Complete review showed the
five actual responses with 6 recorded points and one manual response pending; 375px had no horizontal
overflow. A new multiple-answer question saved with two checked keys and showed stored draft state.
Source review covered revision protection, exact edition lookup, permissions and settings validation.

Final FE gate passed: contracts, typecheck, zero-warning lint, Prettier, 76 tooling tests, en/vi/zh
parity (2,438 keys), production build and unchanged bundle thresholds with zero hard failures.
Astryx doctor had no failures. No feature tests, backend changes, real grading service, API changes,
generated edits, paid-course UI or Jira writes. Mock UI readiness does not mark the Jira tickets Done.

Commits: `6db728f` (TL-27 model), `00c74c6` (TL-91 authoring/rehearsal UI), `23121d3` (TL-32 review).
