# TL-9 — Student L2–L5 mock UI completion

Jira: [TL-9 — [EPIC-08] Practice, Personalization & Analytics](https://tama-nguyen.atlassian.net/browse/TL-9).
Jira owner and TL-46/47, TL-53/54/55, TL-58/59 and TL-62 re-read 2026-12-05: **To Do**.
Owner authorized complete Student mock interactions after Instructor completion, then explicitly
requested continuing on `codex/TL-140-instructor-completion` instead of another branch.
Baseline: source organization `3c2f823`; L0–L1 remains the existing verified checkpoint.

## Delivered behavior

| Phase / stories          | Mock workflow                                                                                                                                                                                                                                                                                                                       | Owning source                                                                               |
| ------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| L2 / TL-53, TL-54, TL-55 | Eligible next lessons, expandable reasons/version/as-of, deterministic consent-off/outage/insufficient-evidence fallback, goal/time preferences, personal study-session add/deduplicate/remove confirmation, skill evidence/detail/uncertainty/stale/insufficient and separate released results                                     | `entities/learning/personalization`, `learner/personal`, `learner/progress/LearnerEvidence` |
| L3 / TL-46, TL-47        | Lesson-scoped cited sample answers, unsupported free-text and assessment-answer refusal, quota/no-corpus/outage, pending/cancel/retry, history consent and course/lesson/status filters, conversation links, citation/excerpt/source lesson/library save, helpful feedback and scoped report with duplicate/error handling          | `entities/learning/tutor`, `learner/tutor`                                                  |
| L4 / TL-58, TL-59        | Permitted text reference, independent voice data choice, simulated capture/stop/discard/preview/process/cancel, unavailable/denied/no-device/no-audio/invalid/insufficient scenarios, suggestions/phrase or whole retry/lineage/history/detail/removal confirmation                                                                 | `entities/learning/pronunciation`, `learner/pronunciation`                                  |
| L5 / TL-62               | Immediate independent data choices, preference save/cancel, locale/device timezone/sample-policy metadata, personal export/delete forms with explicit confirmation, duplicate/open-request recovery, ownership checks and read-only verification/review/processing/retention/failed/rejected/completed/policy-unavailable timelines | `entities/learning/privacy`, `learner/privacy`, `learner/personal`                          |

All data stays in the existing in-memory provider. Capability-owned pure transitions validate the
live actor, access, consent and revisions; the composition provider only delegates and commits a
successful snapshot. Pending actions are serialized per hook and reject stale persona/reset/source
generations. Cancelled requests do not commit. Failures keep drafts; duplicate requests/reruns do not
append another outcome. History-off hides retained history and stops retaining new exchanges; it
does not erase earlier saved conversations or create a privacy request.

The shared scenario panel supplies loading/empty/error/not-found/ready plus capability scenarios;
product controls do not act as developer scenario switches. Existing LearningShell/mobile navigation,
locale/theme controls, auth-mock-only layout and noindex boundary remain in use.

## Instructor consistency

- Course ownership, active enrollment, publication, prerequisites, pinned edition and source access
  use the same existing learner selectors at render and command time. New practice destinations
  additionally require source/course/lesson/version agreement. Revoked sources hide excerpts and
  transcripts, including retained history and citation dialogs.
- Recommendations never grant access or alter Instructor assignments. Personal study dates remain
  distinct from Instructor deadlines. Estimates are not completion, grades or access gates.
- Only the pre-existing released-result fixture is shown as a released result. No draft grade,
  active-assessment key, Instructor question fixture or answer-key module is imported.
- Tutor and pronunciation cannot change official results, completion, enrollment, Instructor manual
  grading, publication or correction/audit history. Privacy examples do not delete those records.
- Instructor and Student remain independent mock providers. This change does not claim a connected
  examination delivery/grading service or cross-provider synchronization.

## Routes and deliberate implementation choices

New preview routes: `study-plan`, `progress`, `progress/[skillId]`, `tutor`,
`tutor/[conversationId]`, `pronunciation`, `pronunciation/[attemptId]`, `settings`,
`settings/privacy`, `settings/privacy/requests/[requestId]`, all below `/[locale]/learner-preview`.
Lesson and pronunciation query context is validated; unknown and other-learner IDs show the same
unavailable presentation. Session-created detail IDs intentionally disappear after a full reload.

Tutor sample buttons return permitted source excerpts; free text demonstrates insufficient evidence
rather than pretending to generate an answer. Enter sends, Shift+Enter inserts a line, IME composition
is respected. No token streaming, network call or answer-key import. Citation text is rendered as
plain text. Reports include answer linkage and only currently permitted source versions.

Pronunciation uses a text reference because this repository has no approved reference audio asset
for these prompts. There is no fake playback control, microphone prompt, personal file chooser,
recording, upload, blob, provider call or invented ability score. Privacy timelines are read-only
examples; no identity documents/passwords are requested and no export/delete/fulfillment runs.
Sample policy/version information is explicitly unapproved for production.

## Verification evidence — 2026-12-05

Manual browser observations, separate from source review and mechanical checks:

- vi desktop: add/save preferences, add/remove planned session with confirmation, consent-off reason;
  Tutor source citation with correct edition/lesson and saved-library entries; report saved locally;
  assessment answer request refused; quota branch; source revocation hid the entire transcript.
- vi desktop: voice opt-in → simulated capture → text preview → illustrative feedback → retry phrase
  created a second linked attempt; denied microphone scenario requested no real permission;
  insufficient evidence showed no score or fabricated voice analysis.
- vi desktop: duplicate export opened the existing request; new deletion with simulated failure kept
  note and confirmation; retry created one verification-needed request with timeline; switching to
  another learner made that detail unavailable. Shared error/retry and empty-state branches rendered.
- en at 375×812: study-plan, Tutor, pronunciation, settings/privacy list/detail and progress/skill detail
  all rendered with document width equal to viewport width, no horizontal overflow.
- zh at 375×812 dark: Tutor sample answer, sources, composer and feedback rendered without overflow.
  Restored the original light theme and removed the temporary viewport override afterwards.
- Invalid Tutor/voice query IDs, another learner's skill and another learner's privacy request were
  unavailable. Console error logs from inspected tabs were empty.

Final follow-up browser checks: retained conversation list → conversation detail kept both turns;
Enter submitted a free-text question into the insufficient-evidence branch; cancelling another
pending request kept the composer draft and appended zero messages. Pronunciation history opened
its own attempt detail. The canonical privacy `/requests/[requestId]` route rendered the completed
example without a download. Settings displayed the current locale and `Asia/Saigon` device timezone.
Personalization enabled → model-unavailable fallback remained navigable and the progress screen
still showed 35%/40% completion and the same released 8/10 result.

Final mechanical gate passed: `npm run contracts:check`, `npm run typecheck`, `npm run lint`,
`npm run format:check`, `npm test` (87 tooling tests), `npm run i18n:check` (3,268 keys in each locale),
`npm run build`, `npm run budget:check`. Bundle result: **2 ok, 38 soft warnings, 0 failing,
82 unbudgeted routes**. Astryx doctor: **12 pass, 1 source-composition warning, 0 failures**;
native semantic markup/token utilities remain, so this is not a zero-warning design audit. No thresholds or generated contract snapshots were changed. Moving the
privacy detail to its canonical route required regenerating Next route types after preserving the
stale generated type cache; production source did not need a compatibility route.

No feature tests were added under T5. Hardware audio, real IME input devices, assistive-technology certification,
backend authorization, AI evaluation/training and privacy fulfillment are not established by a mock.
