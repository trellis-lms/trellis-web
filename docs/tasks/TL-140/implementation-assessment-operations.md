# TL-140 — Assessment delivery mock implementation

Jira: [TL-140 — [FE] Instructor assessment delivery and exam operations](https://tama-nguyen.atlassian.net/browse/TL-140).
To Do re-read 2026-12-05. The owner confirmed **mock UI only**, closed Student L0–L1,
and prioritized completion of Instructor configuration before further Student work.
Baseline `955c496`; AO-0 `2e361cf`; AO-1 `e2b841b`; completion on
`codex/TL-140-instructor-completion`. No API, database, backend or AI change.

## Delivered checkpoints

| Checkpoint    | Mock implementation                                                                                                                                                                      | Evidence                                                                                                             |
| ------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| AO-0 / TL-140 | Typed session/participant/release graph; frozen published source; scope and revision checks                                                                                              | `assessmentSession.types.ts`, selectors and local command boundary                                                   |
| AO-1 / TL-142 | Create/save, exam/practice presets, explicit unlimited limits, UTC availability, eligible group/individual assignment, validation and configuration preview                              | `NewSessionPage`, `SessionSettingsForm`, `SessionAudienceField`, `SessionDisclosureFields`, `SessionSettingsPreview` |
| AO-2 / TL-143 | Participant avatars, name/email/alias search, group/status filters, sorting, visible-row selection, restriction/restore, alias history, protected copy/QR                                | `SessionParticipants`, `SessionShareDialog`, `sessionParticipants.preview.ts`                                        |
| AO-3 / TL-144 | Independent score/response/key/explanation rules, hide keys for incomplete-credit responses, explicit release, learner-view preview, invalidation and existing rubric correction history | `SessionResults`, `sessionResults.preview.ts`, `releasedParticipantView`, `sessionGradeActivity.preview.ts`          |
| AO-4 / TL-145 | Approved offline package staging; missing/unsupported/ambiguous/insufficient-evidence/mismatched/duplicate cases; atomic sample mapping, repeat-import receipt, permitted report preview | `SessionOffline`, `sessionOffline.preview.ts`                                                                        |
| AO-5 / TL-146 | Scoped counts, final-score distribution with textual table and insufficient-data state, per-session activity, safe close/cancel/archive                                                  | `SessionInsights`, lifecycle transition and grading/release archive guard                                            |

These are completed **mock capabilities within the selected sample policies**. The source
checklist's advanced options are not all mandatory scope. No runtime story is marked Done.

## Configuration decisions

- One configuration form owns visibility settings, including during creation. Results displays
  the saved rules and links to that form, avoiding two independently editable copies.
- Exam preset: 30 minutes, one attempt; score eligible after final grading; responses, correct
  answers and explanations eligible after close. Practice preset: unlimited duration/attempts,
  all channels eligible after final grading. Changing mode asks before replacing these defaults;
  it keeps the name, schedule, selected audience and authored content.
- Changing the assessment source with unsaved settings asks before starting another form.
  Saving failures retain input. Pending blocks duplicate actions; stale revisions require reload.
- The audience consists of active learners enrolled in the chosen course version and authorized
  teaching groups. Individual/group search and select-all affect visible matches; the included
  learner preview shows the actual roster. Unknown/duplicate audience IDs are rejected locally.
- UTC is explicit. Opening/closing is a confirmed mock command, not a real scheduler. Once an
  attempt exists, mode, timing, attempt count and audience are locked; another delivery is needed.
  No time extension, deadline change or student attempt is silently fabricated.
- Instructions and notices use TL-141's shared rich editor, approved image references, alignment,
  width presets, alt text and validated JSON source. Locale changes translate controls, not content.
- Visibility conditions determine eligibility; release remains an explicit instructor action.
  Unfinished grading never produces a final released score. Exam keys wait until close.
- Hiding answers for responses below full credit omits their key and explanation in the preview;
  it never changes recorded answers, rubric points or history. It applies to the current final grade.
- Only visibility/mode/threshold/incorrect-answer policy changes advance the release-policy revision.
  Editing the title or instructions alone no longer withdraws an otherwise valid released result.
- Existing rubric corrections append history. A changed grade makes its old release unavailable
  until reviewed/released again; session activity points to the affected delivery.
- Close/cancel/archive reject in-progress attempts. Archive also rejects unfinished grading or
  currently eligible results awaiting release. Hidden-by-policy results need no invented release.
  Archived settings/rosters stay fixed, while authorized grade corrections and re-release remain
  available with history. Invalidated results keep history; restore of invalidated grades is outside the chosen preset.
- Sharing is an Instructor reference with copy feedback and a QR; it grants no learner access.
  Offline packages and reports are fixture previews, not uploads, OCR, downloads or external delivery.

## Verification evidence

Earlier browser checks in this completion session covered scoped restriction/restore, protected QR,
Jamie Park's offline mapping/receipt, rejecting a provisional release, a final score-only release,
3-to-4 rubric adjustment invalidating the prior release, in-progress close protection, reader-only
roster, delegated-grader denial and foreign-course unavailable states.

Additional browser checks on 2026-12-05:

- Created a practice session named with Vietnamese and Chinese text. The confirmation preserved
  the title/purpose, checked both unlimited choices, and changed all four visibility defaults.
- Searched for Minh, selected only the one visible result, enabled hidden incorrect answers,
  previewed the configuration and created the session. Reopened settings restored those values.
- Changing to another assessment presented a discard confirmation; cancel retained the form.
- Closed the writing sample, then attempted archival with pending grading. It was rejected with
  a specific next step and retained the typed reason.
- The insufficient-evidence offline package showed its blocked state and disabled apply.
- On a fresh browser load, enabled hidden incorrect answers, recorded 3/4 and released the closed
  session. The answer/solution text was absent while the score and submitted response remained.
  After archival, changed the rubric to 4/4: the prior learner view became withheld. Releasing
  again succeeded in the archived session. Activity included both grade entries and releases;
  insights counted one released participant and two absent, not three scored participants.
  Follow-up rendering keeps original question numbering when filtered keys/explanations are shown.
- Desktop dark and mobile light configuration/preview rendered. At 375px the document width
  remained 375px; the preview dialog remained within the viewport. English and Chinese creation
  controls rendered without translation keys. The main tab recorded no browser console errors.
- Student library and review entry rendered; beginning review showed an unrevealed card and no
  rating controls. This is a smoke check of existing L0–L1, not implementation of L2–L5.

Mechanical gates and their final results are recorded in the parent impact index. No feature tests
were added under T5. Tooling tests do not prove exam behavior; browser evidence is explicitly manual.
Hardware IME/assistive-technology matrix and real Student delivery remain separate verification.

## Deferred scope

Student L2–L5 and a connected Student assessment flow are not started by this change. Browser
proctoring, passwords/access-code enforcement, shared-computer logout, arbitrary QTI/scan files,
leaderboards, scheduled/automatic release, per-learner accommodations, appeal/reopen rules and
server-authoritative timing remain future product/integration decisions. They are not inert toggles
claiming to work in this mock. No new business module, scoring engine or asynchronous pipeline.
