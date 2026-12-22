# TL-203: exam session hub — results roster and a sectioned settings page (mock)

Jira: [TL-203](https://tama-nguyen.atlassian.net/browse/TL-203). Mock only: fixtures, no handlers, no
backend calls (`.agent-skills/mock-ui/`).

> **Built and superseded in part (checked 2026-12-22).** The hub is in `a016853` and later commits.
> The rail has Overview, Settings, Results and Insights, Share, the lifecycle actions, the classes and
> the content link; there is no activity log, leaderboard, offline package, duplicate, export or delete
> entry, and no `/offline` route. Settings gained "require full screen" and "hand in after N leaves"
> (`6c633e1`), the link switch (`3dc0fe5`) and reminders (`545ba0a`). The "Feature → backend" table is
> replaced by the backend integration roadmap (TL-207, trellis-backend).

## What the owner wants

Opening an exam session shows a hub. "Settings" in its left rail opens a settings page whose
features match a familiar exam-config screen the owner reviewed, but designed in our own Astryx
look. Same features, our layout, copy and visuals; no copied branding.

## Where it lives

It builds on the existing session mock, not a new feature:

- Routes exist: `STUDIO_ROUTES` `/studio/assessment-sessions/[sessionId]` (overview) and `/settings`,
  `/results`, `/insights`, `/offline`.
- Feature: `features/learning/studio/sessions/` (`SessionWorkspace`, `SessionSettingsForm` 333 lines,
  `SessionAudienceField`, `SessionDisclosureFields`, `SessionInsights`).
- Model: `entities/instructor/sessions/` (`SessionSettings`, fixtures, `sessionResults.preview.ts`,
  `sessionActivity.preview.ts`, `sessionParticipants.preview.ts`).

## Screen 1 — hub (overview and results)

Two columns at desktop, stacked at 375px.

**Left rail** (one `Card`, sticky):

- Exam title, code, copy-link and QR actions; created date and author; grade, subject, attempt count.
- Share button.
- Nav: Settings, Statistics (`insights`), Activity log, Leaderboard, More (offline package, duplicate,
  export), Delete (danger, confirm dialog).
- "Assigned to": cohort → classes chips, with Edit (opens settings at the audience section).
- "Content": open the question set preview, with Edit.

**Right: results roster**

- Header: "Submitted (1/7)", search by name/phone/email, filter, list/grid toggle, more menu.
- "Card fields" strip: choose what a learner card shows (submit/duration, screen-exit monitoring,
  activity log), saved per instructor (local storage, through a constant key).
- Filters: cohort, class (with submitted/total), select all, "Grade scanned paper" (links to offline).
- Learner cards in a grid: avatar or initial, name, then either score (coloured by band), attempt
  number, duration, submitted at, comment with an edit pencil; or a "Not started" state. Selection
  checkboxes for bulk actions (release results, invalidate, restrict), reusing `SessionCommandDialog`.
- Five screen states through `PageShell` (empty: "nobody has submitted; share the link").

## Screen 2 — settings

Header: "Exam settings", exam name and code. Right: sticky table of contents (scroll spy) and the
primary "Publish" button; at 375px the table of contents becomes a horizontal chip bar on top.
Unsaved changes show a sticky save bar. Each section is a `Card` with its title as an anchor.

| Section            | Fields                                                                                                                                                                                                                                                                                                                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Mode               | Test / Practice segmented control, with a one-line explanation of each                                                                                                                                                                                                                                                   |
| General            | name; grade; subject; purpose; duration in minutes (0 = no limit); open and close window with reset, and the warning that only extending is safe after learners started; who may take it: everyone, by class, by learner (class picker with search, cohort filter and counts); computer-lab mode (sign out after submit) |
| Security           | max attempts (0 = unlimited); password; automatic proctoring: off / screen-exit monitoring, with the "best on desktop" note; learner identity fields to collect before starting; app-only (marked New)                                                                                                                   |
| Shuffling          | shuffle questions and options (within a group when grouped); group order: none / all groups / by group set; hide group titles; restart numbering in each part                                                                                                                                                            |
| Answer input       | keyboards for written and fill-in answers, multi-select: basic, math (formula), rich text (not for fill-in)                                                                                                                                                                                                              |
| Scores and answers | show score: no / after submit / after everyone finishes; show paper and answers: no / after submit / after everyone / at a score threshold (number field appears); hide correct answers for wrong responses                                                                                                              |
| Other              | hide attempt count; hide leaderboard; extra header line; notice before starting (rich text)                                                                                                                                                                                                                              |

Live summary: `SessionSettingsPreview` stays, as a side card under the table of contents on wide
screens, showing what the learner will experience.

## Feature → backend

On `main` the backend has no assessment module yet (TL-177 / TL-27 unmerged), and the planned
question set (TL-201) deliberately leaves duration and attempts to a future Exam aggregate.

| Feature                                                    | Backend has                                 | Missing                                             |
| ---------------------------------------------------------- | ------------------------------------------- | --------------------------------------------------- |
| Exam name, grade, subject                                  | question set name/subject (TL-27, unmerged) | grade, purpose                                      |
| Duration, open/close window, max attempts                  | —                                           | Exam/session aggregate (future ticket after TL-201) |
| Audience by class / learner                                | grants and cohorts in identity              | session audience model                              |
| Password, proctoring, identity fields, app-only, lab mode  | —                                           | all                                                 |
| Shuffle questions/options/groups, hide titles, renumber    | sections in TL-201 plan                     | shuffle policy on the session                       |
| Answer keyboards                                           | —                                           | per-session input policy                            |
| Score and answer disclosure, threshold, hide wrong answers | —                                           | disclosure policy, attempts, grading                |
| Results roster, comments, leaderboard, activity log        | —                                           | attempts, results, activity events                  |
| Mode test / practice                                       | —                                           | session mode                                        |

Everything is mock. Each missing row becomes part of the future Exam/session backend ticket; the
mock's `SessionSettings` shape is the proposal for that contract.

## Model changes (entities, mock only)

Extend `SessionSettings` with: `grade`, `computerLab`, `password`, `proctoring`
(`OFF | SCREEN_EXIT`), `identityFields: string[]`, `appOnly`, `shuffle` (`questions`, `options`,
`groups: NONE | ALL | BY_SET`, `hideGroupTitles`, `restartNumbering`), `inputKeyboards`
(`BASIC | MATH | RICH_TEXT`[]), `hideAttemptCount`, `hideLeaderboard`, `headerNote`. Every value set
is a constant object in `assessmentSession.constants.ts`; defaults in `.defaults.ts`; fixtures
updated. Results roster reads `sessionResults.preview.ts` (add comment, duration, submittedAt if
missing).

## Structure

- Split `SessionSettingsForm` into one component per section under
  `features/learning/studio/sessions/settings/` (`ModeSection`, `GeneralSection`, `SecuritySection`,
  `ShuffleSection`, `InputSection`, `DisclosureSection`, `OtherSection`), plus `SettingsToc`. Reuse
  `SessionAudienceField` and `SessionDisclosureFields`.
- Hub: `features/learning/studio/sessions/hub/` (`SessionRail`, `ResultsRoster`, `LearnerResultCard`,
  `CardFieldsPicker`). `SessionWorkspace` composes them.
- No new routes. Copy in the `studio` namespace, all three locales.

## Rules

Astryx components first (read `astryx component <Name>` before using), tokens only, no shadows or
gradients, 375px first, five screen states, `useCan` for edit/delete gating, i18n for every string,
no feature tests (T5). Before building: `astryx build`, and `astryx doctor --built` before delivery.

## Done when

The gate in AGENTS.md passes (contracts, typecheck, lint, format, test, i18n, build, budget). In the
browser at 375px and desktop: hub with rail and roster, select/bulk actions, settings with every
section, scroll-spy, conditional fields (threshold, class picker, password), save bar, and the
preview updating. No AI attribution.

## Revision after owner review (2026-12-19)

The hub is reached from an exam (the exam builder, with its games). The session settings do not add a third
copy of what the exam already owns:

- Dropped: `grade` (no model owns it) and "hide leaderboard" (the only leaderboard is the ClassArena game;
  if needed it belongs in that game's settings).
- "Hide attempt count" moved into **Scores and answers**, next to the existing disclosure settings.
- General section states that the session's duration and attempts override the paper's `ExamInfo`.
- Password, proctoring, learner details, app only, shuffle, group order/display, keyboards and computer lab
  carry a "Not enforced yet" badge: no learner runtime and no backend reads them.
