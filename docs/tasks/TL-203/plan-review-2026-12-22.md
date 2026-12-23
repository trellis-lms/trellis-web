# Plan review against the web mock, 2026-12-22

Jira: [TL-203](https://tama-nguyen.atlassian.net/browse/TL-203).

Checked: the committed mock at `e8d1b36` on `feat/TL-215-personalized-video`, both repositories'
`docs/tasks/`, and `git log`. Documents only: no code, no commit, no Jira read or write. Screens were
not run; statements about the product come from reading the code. Another change was in progress in
the web working tree (a getting-started card, `startGuideHidden`); it is not counted as built.

## Findings

| File                                             | What was wrong                                                                                                                                                                                                                             | What was done                                                                             |
| ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------- |
| web TL-203 README                                | "later work uncommitted", "P4 next", no commits                                                                                                                                                                                            | Rewritten with status and SHAs                                                            |
| web TL-203 business-flows-plan                   | "P2, P3 uncommitted"; P4 open; no status for P5, P7, P8                                                                                                                                                                                    | Statuses with SHAs; P8 marked not finished                                                |
| same, §4, §6                                     | Store tables and sidebars of the plan, not of the code (`notifications` table, messaging visible, no "Ôn bài" or vocabulary entry); `/learner-preview/` routes                                                                             | "As built" notes added; old text kept as history                                          |
| same, P7                                         | Exam key terms described as built; "Ôn đề đã làm" tab on the flashcard home                                                                                                                                                                | Marked superseded (removed; moved to `/learn/practice`)                                   |
| same, §10                                        | No review cards, exercise attempts, "Ôn bài", home reads, caption sources, teacher activity                                                                                                                                                | Rows added; points to the roadmap                                                         |
| web TL-203 session-hub plan                      | Listed hub items and `/offline` that are not on screen                                                                                                                                                                                     | Marked built and superseded in part                                                       |
| web TL-203 walkthrough                           | Read as current; no second walk                                                                                                                                                                                                            | Note added; second walk still not recorded                                                |
| web TL-205, TL-206, TL-215                       | "uncommitted", a SHA not on the branch (`c3611fa`, now `62c3a70`), stale "draft", caption key only in trellis-ai, streak rule without "Ôn bài"                                                                                             | Corrected                                                                                 |
| web TL-114, TL-127, TL-195                       | "not pushed" / "not committed" for merged work                                                                                                                                                                                             | Merge commit recorded                                                                     |
| web TL-3, TL-9, TL-138, TL-140 to TL-147         | Old mock plans looked current (courses, student extras, offline operations)                                                                                                                                                                | One "historical" note each                                                                |
| web TL-7, TL-115, TL-146 and others on auth      | No business conflict found                                                                                                                                                                                                                 | Left (TL-7 web status about an unmerged branch is dated; the branch was merged by PR #17) |
| web TL-124 and `admin-preview/{courses,cohorts}` | Admin fixtures for courses and cohorts still exist in code, against D1                                                                                                                                                                     | Left: needs an owner decision (question 7)                                                |
| backend roadmap                                  | Classes before exams although the class module is undecided; review waiting behind video lessons                                                                                                                                           | Reordered in both tracks                                                                  |
| same                                             | "Ôn bài" listed as needing a mock and its self-study question as open                                                                                                                                                                      | Scope written (own sets, review games) and question 5 updated                             |
| same                                             | Missing: own-set runs in the streak, sentence card limits, participant restrict/invalidate/alias, "not enforced" delivery settings, teacher home figures, exam bank rule, hidden messaging, later items by owner decision                  | Added                                                                                     |
| same, question 6                                 | Proposed "all my questions" instead of a bank; the mock has named banks and copies only within one                                                                                                                                         | Conflict recorded; owner decides                                                          |
| backend TL-207 README, caption plan, TL-7 README | Step numbers and source commit                                                                                                                                                                                                             | Updated                                                                                   |
| backend TL-209 plan                              | Matches `inbox.selectors.ts` (join, hand-in to grade, opened work, release, reminder; messages behind the flag)                                                                                                                            | Left                                                                                      |
| backend TL-3, TL-9, TL-147 notes                 | Correct                                                                                                                                                                                                                                    | Left                                                                                      |
| backend TL-176 (another writer, not edited)      | Sprint plan says SM-2 flashcards (the mock uses FSRS), classes in sprint 08 after exams, and courses with publish and enrolment in sprints 10 to 12 (the product has no courses, D1); no video lessons, caption sources, inbox or "Ôn bài" | Listed only                                                                               |

## Decisions (2026-12-22)

The owner asked for these to be decided on real use, user experience and business rules rather than
asked back. They apply when backend work starts; the mock comes first.

1. **Classes:** a new `trellis-classroom` module with a short ADR. Exams, video lessons and the inbox
   all need the roster and "member since", so classes inside `trellis-assessment` would make video
   lessons depend on the exam module.
2. **Inbox event first:** yes. It is small and unblocks both tracks.
3. **Jira keys** created on 2026-12-22: teacher home TL-216, "Ôn bài" own sets TL-217, review games
   TL-218, topic-sorting worker TL-219.
4. **PR 21:** continue it as a small foundation, then TL-27 as its own PR. Smaller reviews.
5. **`question-set:*` for learners:** removed. A real student is not an instructor. "Ôn bài" gets its
   own permission, limited to the owner's own sets.
6. **Question bank:** keep the named bank as a folder: a question belongs to one bank, and banks keep
   IELTS apart from HSK. The question picker searches all of the teacher's questions, filtered to the
   exam's bank by default. The "copy only within one bank" limit is dropped. Mock change: TL-201
   phase 3.
7. **Admin-preview courses and cohorts:** removed from the code. The product has neither (D1); dead
   screens cost bundle size and read as spec. Git keeps the history.
8. Other questions:
   - **One ticket at a time** (owner, 2026-12-22): backend tickets go one after another, each tested
     thoroughly before the next starts; no parallel tracks.
   - **FSRS on the server**, with the browser's result kept equal through shared vectors: yes, so
     review works the same on every device.
   - **TL-197 Jira text** becomes the whole teacher video-lesson chain: yes.
   - **TL-176:** marked superseded by the backend roadmap instead of being rewritten.
   - **Caption first policy:** the free YouTube source first, then Dami Studio (owner's choice),
     capped at $0.16 a day. Supadata stays on at 3 calls a day, its free plan. Streamers and deAPI stay
     off until the metrics show captions are missing.
   - **Inbox retention** (changed by the owner on 2026-12-23): inbox items are never removed
     automatically, reminders included; a reminder whose work is closed or done stays as history.
     Nothing is kept for guests.
   - **Backend tests:** tests for authorization, score visibility (released only), attempt limits,
     grading and the shared FSRS and attempt-order vectors, because a regression there is costly and
     silent. No UI feature tests.

Open decisions from the handoff:

- **Which attempt counts:** the highest score, with ties going to the earlier attempt.
  - Teacher figures use the highest graded attempt; the student's own view uses the highest released
    attempt.
  - Every released attempt stays visible to the student, and the counted one is labelled.
  - Why: a teacher who allows several attempts wants practice, and "last counts" would punish trying
    again.
- **Exam timers:** the browser shows the countdown, saves answers as they are written and hands in at
  zero; the server is the authority. Answers saved after the closing time plus a 30-second grace
  period are refused, and the paper is handed in with what was saved before it.
- **Invite and link codes:** the backend draws them from a secure random source (6 characters from
  the invite alphabet), checks they are unique, and rate-limits look-ups so codes cannot be guessed.
  The mock may stay predictable for its fixtures.
- **Guest ids:** the server issues a random opaque id when a guest starts, and the browser keeps it
  for that link. The id is the guest's only key to their result: it is never shown and never sent by
  email. A lost id means a lost view; the teacher still sees the hand-in.
- **Bundle budget:**
  - no `--update`;
  - the two failing routes are shrunk in code;
  - the warnings get one performance pass after the mock is finished, before the backend switch.

## SRS v0.5 open questions (decided 2026-12-22)

Review of `Trellis_LMS_SRS_v0.5.md` and its review note against the decisions above and the mock as it
stands today. The SRS file itself is the owner's; these answers are for its next version.

| Question                              | Decision                                                                                                                                                                | Mock today                                                   |
| ------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| Q-03 expired attempt                  | The server hands the paper in with the answers saved before the deadline plus the 30 s grace; it is graded, not dropped.                                                | Marked expired and not graded: change.                       |
| Q-14 per-question points              | Kept as the teacher set them; only a bare total is split.                                                                                                               | Done.                                                        |
| Q-15 autosave                         | Save each answer shortly after it changes (about 1 s after typing stops), plus the "Lưu" button; warn before leaving with unsaved answers.                              | Button only: change.                                         |
| Q-16 short answer                     | Case and extra spaces ignored, accents kept (they change meaning in Vietnamese and pinyin). Several accepted answers allowed.                                           | Case and spaces ignored.                                     |
| Q-17 regrade after release            | The released result stays visible until the teacher releases again; the teacher sees "điểm đã đổi, chưa công bố lại".                                                   | Hidden at once: change.                                      |
| Q-18 averages                         | One formula everywhere: the mean of score / maximum over counted graded papers. Class and student pages show it out of 10; an exam page shows it in that exam's points. | One shared function, averaged per paper.                     |
| Q-19 daily card limits                | Fixed at 10 new and 100 reviews in Release 1; "Học thêm từ mới" covers the rest.                                                                                        | Matches.                                                     |
| Q-20 deleting a card                  | Keeps its review log, so the streak and today's count do not change.                                                                                                    | Deletes the log: change.                                     |
| Q-21 editing a question in an own set | Progress is keyed by a stable question id; editing the text resets only that question.                                                                                  | Keyed by content: change.                                    |
| Q-22 hand-in notices                  | One notice per hand-in that needs grading, not one per question. Fully auto-graded hand-ins send none; they show as "sẵn sàng công bố".                                 | Check during the walk.                                       |
| Q-24 which attempt counts             | Highest score, ties to the earlier one (see above).                                                                                                                     | Done.                                                        |
| Q-25 "tạm dừng học sinh"              | Removed until it has a real effect.                                                                                                                                     | A button with no effect and a hard-coded actor name: remove. |
| Q-26 late joiners and removed members | A new member gets every open round and video lesson of the class. A removed member cannot continue; work handed in stays.                                               | Check during the walk.                                       |
| Q-11 guest data                       | Guest name, email and network address are kept with the paper while the round exists; deleting the round deletes them.                                                  | Not applicable.                                              |

**Accounts (owner, 2026-12-22):** registration is turned on for Release 1. A student registers, then
enters the teacher's invite code. The registration flag defaults to on in the mock and the release
configuration.

## Second walk questions (decided 2026-12-22)

From the second walk in [walkthrough.md](walkthrough.md):

1. **Teacher landing:** an account that can enter the teaching area lands on the teacher home after
   sign-in, so a teacher sees the teacher welcome first. `landingFor` in the area registry decides it.
2. **First exam on a blank account:** a default bank "Câu hỏi của tôi" is created with the first
   question or exam. A new teacher never has to make a bank first.
3. **Releasing results:** no reason asked. Reasons stay for changing a started round, a score that was
   already graded, and actions on one student.
4. **Practice rounds:** a hand-in with no essay is released at once, with score and answers. Essays
   still wait for grading. Exam and homework rounds keep the teacher's release.
5. **Bank menu in the text editor:** lists the teacher's own banks, not a fixed sample set.
6. **Essay in the text editor:** the text format gets an essay question type (keywords "Tự luận",
   "Essay" and "论述"), so a blank account can reach essay grading without importing.
7. **Fully auto-scored hand-ins:** no notice to the teacher, as Q-22 above says. They show as ready
   to release.

Settled while writing SRS v0.6:

- A change of release policy after release works like a regrade: the released result stays until
  the teacher releases again.
- Guest name, email and network address are removed 12 months after the round closes; the paper
  stays in the figures as an anonymous "Khách" entry.
- A practice hand-in with no essay shows the score, the student's paper, the answers and the
  explanations at once.
- Onboarding (UC-080) is P1 and in the first release; only the role videos come later.

Settled after the last mock pass (2026-12-22):

- **Archiving a class** is refused while the class still has an open round or video lesson; the
  teacher closes them first. An archived class can be restored.
- **Organizations screens** are removed from the admin preview: the product is one teacher's tool
  and has no organization space.
- **Pricing and resources pages** (hidden) are removed: their prices, certificates, SSO and webinars
  are not true. They come back when there is real content.
- **.docx import** stays a backend item: the server converts the file (TL-201); the mock accepts .txt.
