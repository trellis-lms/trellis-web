# Plan review against the web mock, 2026-12-22

Jira: [TL-203](https://tama-nguyen.atlassian.net/browse/TL-203).

Checked: the committed mock at `e8d1b36` on `feat/TL-215-personalized-video`, both repositories'
`docs/tasks/`, and `git log`. Documents only: no code, no commit, no Jira read or write. Screens were
not run; statements about the product come from reading the code. Another change was in progress in
the web working tree (a getting-started card, `startGuideHidden`); it is not counted as built.

## Findings

| File | What was wrong | What was done |
| --- | --- | --- |
| web TL-203 README | "later work uncommitted", "P4 next", no commits | Rewritten with status and SHAs |
| web TL-203 business-flows-plan | "P2, P3 uncommitted"; P4 open; no status for P5, P7, P8 | Statuses with SHAs; P8 marked not finished |
| same, §4, §6 | Store tables and sidebars of the plan, not of the code (`notifications` table, messaging visible, no "Ôn bài" or vocabulary entry); `/learner-preview/` routes | "As built" notes added; old text kept as history |
| same, P7 | Exam key terms described as built; "Ôn đề đã làm" tab on the flashcard home | Marked superseded (removed; moved to `/learn/practice`) |
| same, §10 | No review cards, exercise attempts, "Ôn bài", home reads, caption sources, teacher activity | Rows added; points to the roadmap |
| web TL-203 session-hub plan | Listed hub items and `/offline` that are not on screen | Marked built and superseded in part |
| web TL-203 walkthrough | Read as current; no second walk | Note added; second walk still not recorded |
| web TL-205, TL-206, TL-215 | "uncommitted", a SHA not on the branch (`c3611fa`, now `62c3a70`), stale "draft", caption key only in trellis-ai, streak rule without "Ôn bài" | Corrected |
| web TL-114, TL-127, TL-195 | "not pushed" / "not committed" for merged work | Merge commit recorded |
| web TL-3, TL-9, TL-138, TL-140 to TL-147 | Old mock plans looked current (courses, student extras, offline operations) | One "historical" note each |
| web TL-7, TL-115, TL-146 and others on auth | No business conflict found | Left (TL-7 web status about an unmerged branch is dated; the branch was merged by PR #17) |
| web TL-124 and `admin-preview/{courses,cohorts}` | Admin fixtures for courses and cohorts still exist in code, against D1 | Left: needs an owner decision (question 7) |
| backend roadmap | Classes before exams although the class module is undecided; review waiting behind video lessons | Reordered in both tracks |
| same | "Ôn bài" listed as needing a mock and its self-study question as open | Scope written (own sets, review games) and question 5 updated |
| same | Missing: own-set runs in the streak, sentence card limits, participant restrict/invalidate/alias, "not enforced" delivery settings, teacher home figures, exam bank rule, hidden messaging, later items by owner decision | Added |
| same, question 6 | Proposed "all my questions" instead of a bank; the mock has named banks and copies only within one | Conflict recorded; owner decides |
| backend TL-207 README, caption plan, TL-7 README | Step numbers and source commit | Updated |
| backend TL-209 plan | Matches `inbox.selectors.ts` (join, hand-in to grade, opened work, release, reminder; messages behind the flag) | Left |
| backend TL-3, TL-9, TL-147 notes | Correct | Left |
| backend TL-176 (another writer, not edited) | Sprint plan says SM-2 flashcards (the mock uses FSRS), classes in sprint 08 after exams, and courses with publish and enrolment in sprints 10 to 12 (the product has no courses, D1); no video lessons, caption sources, inbox or "Ôn bài" | Listed only |

## Open owner questions (not decided here)

1. A separate `trellis-classroom` module with an ADR, or classes inside `trellis-assessment`?
2. Merge the inbox event (TL-209 commit 1) on its own first?
3. Jira keys for: teacher home, review games, topic-sorting worker, "Ôn bài".
4. Continue on PR 21 as a small foundation, then TL-27 as its own PR?
5. Does a student still need the `question-set:*` grant now that "Ôn bài" is separate?
6. Question bank: a named object as on the mock, or a search over all the teacher's questions?
7. Remove the admin-preview course and cohort fixtures, or keep them as historical screens?
8. The other roadmap and ticket-plan questions (two tracks, FSRS on the server, TL-197 Jira text,
   TL-176 update, caption first policy, inbox retention, tests).
